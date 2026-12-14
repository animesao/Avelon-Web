import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { 
  suspendServer, 
  unsuspendServer, 
  deleteServer as deletePterodactylServer,
  getPterodactylServerStatus,
  getPterodactylServer,
  transferServer,
  getFreeAllocations
} from '@/lib/pterodactyl'
import { requireAdminAuth, verifyAdminAuth } from '@/lib/auth-admin'
import { adminLogger } from '@/lib/admin-logger'

export async function GET(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const servers = await prisma.server.findMany({
      include: {
        user: { select: { id: true, email: true, name: true } },
        plan: { select: { id: true, name: true, price: true } },
        egg: { select: { id: true, name: true } },
        node: { select: { id: true, name: true, locationName: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Быстро отдаём список серверов из БД, НЕ блокируя ответ опросом Pterodactyl.
    // Раньше здесь последовательно опрашивались все ноды (батчами по 5, до 5с на сервер),
    // из-за чего ответ занимал десятки секунд и админ-панель не успевала показать серверы.
    // Живой статус можно синхронизировать отдельно (?sync=1) или через sync_pterodactyl.
    const wantSync = request.nextUrl.searchParams.get('sync') === '1'

    if (wantSync) {
      void syncStatuses(servers).catch((e) => console.error('[Admin Servers] background sync error:', e))
    }

    return NextResponse.json(servers)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch servers' }, { status: 500 })
  }
}

// Фоновая синхронизация живого статуса серверов с Pterodactyl (не блокирует ответ админки).
async function syncStatuses(servers: any[]): Promise<void> {
  const BATCH_SIZE = 5

  for (let i = 0; i < servers.length; i += BATCH_SIZE) {
    const batch = servers.slice(i, i + BATCH_SIZE)
    await Promise.all(
      batch.map(async (server: any) => {
        if ((server.status as string) === 'DELETED') return
        if (!(server.pterodactylId && server.pterodactylUuid)) return

        try {
          let newStatus: typeof server.status = server.status

          const statusData = await getPterodactylServerStatus(server.pterodactylUuid).catch(() => null)

          if (statusData && statusData.state !== 'unknown') {
            if (statusData.is_suspended) {
              newStatus = 'SUSPENDED'
            } else if (statusData.state === 'installing' || statusData.state === 'reinstalling') {
              newStatus = 'INSTALLING'
            } else if (statusData.state === 'running') {
              newStatus = 'ACTIVE'
            } else if (statusData.state === 'starting' || statusData.state === 'stopping' || statusData.state === 'restarting') {
              newStatus = 'RESTARTING'
            } else if (statusData.state === 'offline' || statusData.state === 'stopped') {
              newStatus = 'OFF'
            } else if (server.status === 'INSTALLING') {
              newStatus = 'OFF'
            }
          } else if (server.status === 'INSTALLING' && server.pterodactylId) {
            try {
              const appServer = await getPterodactylServer(server.pterodactylId)
              if (appServer && appServer.container?.installed === 1 && appServer.status !== 'installing') {
                newStatus = appServer.suspended ? 'SUSPENDED' : 'OFF'
              }
            } catch (appErr) {
              console.error(`[Admin Servers] App API fallback error for server ${server.id}:`, appErr)
            }
          }

          if (newStatus !== server.status) {
            await prisma.server.update({
              where: { id: server.id },
              data: { status: newStatus }
            }).catch((e) => console.error(`Failed to persist status for server ${server.id}:`, e))
          }
        } catch (error) {
          console.error(`Failed to sync status for server ${server.id}:`, error)
        }

        // Синхронизируем ФАКТИЧЕСКУЮ ноду из Pterodactyl: если сервер перенесли на другую ноду,
        // а биллинг (nodeId) не обновился — исправляем, чтобы сайт не показывал старую ноду.
        try {
          const appServer = await getPterodactylServer(server.pterodactylId).catch(() => null)
          if (appServer && typeof appServer.node === 'number') {
            const matchingNode = await prisma.pterodactylNode.findFirst({
              where: { pterodactylId: appServer.node }
            })
            if (matchingNode && matchingNode.id !== server.nodeId) {
              await prisma.server.update({
                where: { id: server.id },
                data: { node: { connect: { id: matchingNode.id } } }
              }).catch((e) => console.error(`Failed to persist node for server ${server.id}:`, e))
            }
          }
        } catch (nodeErr) {
          console.error(`Failed to sync node for server ${server.id}:`, nodeErr)
        }
      })
    )
  }
}

export async function POST(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const { action, serverId, force } = body

    // Массовая очистка всех удалённых серверов из БД биллинга
    if (action === 'purge_deleted') {
      const deletedServers = await prisma.server.findMany({
        where: { status: 'DELETED' },
        select: { id: true, pterodactylId: true }
      })

      for (const s of deletedServers) {
        if (s.pterodactylId) {
          try {
            await deletePterodactylServer(s.pterodactylId, true)
          } catch (e) {
            console.warn(`Pterodactyl delete warning for server ${s.id}:`, e)
          }
        }
      }

      const res = await prisma.server.deleteMany({
        where: { status: 'DELETED' }
      })

      return NextResponse.json({ 
        success: true, 
        count: res.count, 
        message: `Удалено ${res.count} архивных серверов из БД биллинга` 
      })
    }

    // Массовый перенос серверов между нодами
    if (action === 'bulk_transfer') {
      const { targetNodeId, serverIds, fromNodeId, statusFilter } = body
      if (!targetNodeId) {
        return NextResponse.json({ error: 'Не указана целевая нода для переноса' }, { status: 400 })
      }

      const targetNode = await prisma.pterodactylNode.findFirst({
        where: {
          OR: [
            { id: targetNodeId },
            { pterodactylId: typeof targetNodeId === 'number' ? targetNodeId : parseInt(targetNodeId) || -1 }
          ]
        }
      })

      if (!targetNode) {
        return NextResponse.json({ error: 'Целевая нода не найдена' }, { status: 404 })
      }

      let serversToMigrate: any[] = []
      if (Array.isArray(serverIds) && serverIds.length > 0) {
        serversToMigrate = await prisma.server.findMany({
          where: {
            id: { in: serverIds },
            status: { not: 'DELETED' },
            pterodactylId: { not: null },
          },
          include: { node: true }
        })
      } else if (fromNodeId) {
        const whereClause: any = {
          status: { not: 'DELETED' },
          pterodactylId: { not: null },
        }
        if (fromNodeId !== 'all') {
          whereClause.nodeId = fromNodeId
        }
        if (statusFilter === 'active') {
          whereClause.status = 'ACTIVE'
        } else if (statusFilter === 'inactive') {
          whereClause.status = { notIn: ['ACTIVE', 'DELETED'] }
        }
        serversToMigrate = await prisma.server.findMany({
          where: whereClause,
          include: { node: true }
        })
      }

      if (serversToMigrate.length === 0) {
        return NextResponse.json({ error: 'Не выбрано ни одного сервера для переноса' }, { status: 400 })
      }

      const results = []
      const admin = verifyAdminAuth(request)

      const matchingLocation = targetNode.countryCode 
        ? await prisma.serverLocation.findFirst({ where: { countryCode: targetNode.countryCode } })
        : null

      // Предварительно получаем все свободные порты (аллокации) целевой ноды
      const freeAllocations = await getFreeAllocations(targetNode.pterodactylId)
      let allocIndex = 0

      for (const s of serversToMigrate) {
        if (s.nodeId === targetNode.id) continue
        try {
          if (allocIndex >= freeAllocations.length) {
            throw new Error(`На целевой ноде (ID: ${targetNode.pterodactylId}) закончились свободные порты. Свободно было: ${freeAllocations.length}. Добавьте еще портов в панели Pterodactyl.`)
          }
          const chosenAlloc = freeAllocations[allocIndex++]
          await transferServer(s.pterodactylId!, targetNode.pterodactylId, chosenAlloc.id)
          await prisma.server.update({
            where: { id: s.id },
            data: {
              node: { connect: { id: targetNode.id } },
              ...(matchingLocation ? { location: { connect: { id: matchingLocation.id } } } : {}),
              status: 'INSTALLING'
            }
          })
          if (admin) {
            await adminLogger.serverTransfer(
              admin.userId,
              s.id,
              s.name,
              s.node?.name || 'Не указана',
              targetNode.name,
              s.userId
            )
          }
          results.push({ id: s.id, name: s.name, success: true })
        } catch (e: any) {
          console.error(`Error migrating server ${s.id} (${s.name}):`, e)
          results.push({ id: s.id, name: s.name, success: false, error: e?.message || String(e) })
        }
      }

      const successCount = results.filter(r => r.success).length

      // Фоновый опрос завершения миграции для каждого переносимого сервера
      for (const res of results) {
        if (res.success) {
          const sObj = serversToMigrate.find(x => x.id === res.id)
          if (sObj?.pterodactylId) {
            ;(async () => {
              for (let i = 0; i < 36; i++) {
                await new Promise(r => setTimeout(r, 5000))
                try {
                  const appS = await getPterodactylServer(sObj.pterodactylId!)
                  if (appS && appS.container?.installed === 1 && appS.status !== 'installing') {
                    const clientStatus = sObj.pterodactylUuid ? await getPterodactylServerStatus(sObj.pterodactylUuid).catch(() => null) : null
                    const finalStatus = appS.suspended ? 'SUSPENDED' : (clientStatus?.state === 'running' ? 'ACTIVE' : 'OFF')
                    await prisma.server.update({ where: { id: sObj.id }, data: { status: finalStatus } })
                    console.log(`[Bulk Transfer Poller] Server ${sObj.id} (${sObj.name}) finished transfer -> ${finalStatus}`)
                    break
                  }
                } catch {}
              }
            })().catch(() => {})
          }
        }
      }

      return NextResponse.json({
        success: true,
        migrated: successCount,
        total: results.length,
        results,
        message: `Успешно запущено перемещение ${successCount} из ${results.length} серверов на ноду "${targetNode.name}"`
      })
    }
    
    const server = await prisma.server.findUnique({ where: { id: serverId } })
    if (!server) {
      return NextResponse.json({ error: 'Server not found' }, { status: 404 })
    }
    
    switch (action) {
      case 'suspend':
        if (!server.pterodactylId) {
          return NextResponse.json({ error: 'Server not linked to Pterodactyl' }, { status: 400 })
        }
        await suspendServer(server.pterodactylId)
        await prisma.server.update({
          where: { id: serverId },
          data: { status: 'SUSPENDED' },
        })
        {
          const admin = verifyAdminAuth(request)
          if (admin) {
            await adminLogger.serverSuspend(admin.userId, server.id, server.name, server.userId)
          }
        }
        break
        
      case 'unsuspend':
        if (!server.pterodactylId) {
          return NextResponse.json({ error: 'Server not linked to Pterodactyl' }, { status: 400 })
        }
        await unsuspendServer(server.pterodactylId)
        await prisma.server.update({
          where: { id: serverId },
          data: { status: 'ACTIVE' },
        })
        {
          const admin = verifyAdminAuth(request)
          if (admin) {
            await adminLogger.serverUnsuspend(admin.userId, server.id, server.name, server.userId)
          }
        }
        break
        
      case 'delete':
        // Мягкое удаление: удаляем из Pterodactyl и помечаем как DELETED в БД
        if (server.pterodactylId) {
          try {
            await deletePterodactylServer(server.pterodactylId, true)
          } catch (pterodactylError) {
            console.error('Pterodactyl delete error:', pterodactylError)
            // Если force=true - игнорируем ошибку Pterodactyl и удаляем из БД
            if (!force) {
              return NextResponse.json({ 
                error: 'Не удалось удалить сервер из Pterodactyl. Используйте принудительное удаление.',
                pterodactylError: String(pterodactylError)
              }, { status: 500 })
            }
          }
        }
        await prisma.server.update({
          where: { id: serverId },
          data: { status: 'DELETED' },
        })
        {
          const admin = verifyAdminAuth(request)
          if (admin) {
            await adminLogger.serverDelete(server.userId, admin.userId, server.id, server.name)
          }
        }
        break
        
      case 'force_delete':
      case 'hard_delete':
      case 'delete_permanent':
        // Полное удаление сервера из базы данных биллинга
        if (server.pterodactylId) {
          try {
            await deletePterodactylServer(server.pterodactylId, true)
          } catch (pterodactylError) {
            console.warn('Pterodactyl delete error ignored during hard delete:', pterodactylError)
          }
        }
        await prisma.server.delete({
          where: { id: serverId },
        })
        {
          const admin = verifyAdminAuth(request)
          if (admin) {
            await adminLogger.serverDelete(server.userId, admin.userId, server.id, server.name)
          }
        }
        break
        
      case 'transfer': {
        const { targetNodeId } = body
        if (!targetNodeId) {
          return NextResponse.json({ error: 'Не указана целевая нода для переноса' }, { status: 400 })
        }

        if (!server.pterodactylId) {
          return NextResponse.json({ error: 'Сервер не привязан к Pterodactyl' }, { status: 400 })
        }

        const targetNode = await prisma.pterodactylNode.findFirst({
          where: {
            OR: [
              { id: targetNodeId },
              { pterodactylId: typeof targetNodeId === 'number' ? targetNodeId : parseInt(targetNodeId) || -1 }
            ]
          }
        })

        if (!targetNode) {
          return NextResponse.json({ error: 'Целевая нода не найдена' }, { status: 404 })
        }

        if (server.nodeId === targetNode.id) {
          return NextResponse.json({ error: 'Сервер уже находится на этой ноде' }, { status: 400 })
        }

        const previousNode = server.nodeId 
          ? await prisma.pterodactylNode.findUnique({ where: { id: server.nodeId } })
          : null

        const matchingLocation = targetNode.countryCode 
          ? await prisma.serverLocation.findFirst({ where: { countryCode: targetNode.countryCode } })
          : null

        // Запуск переноса через Pterodactyl API
        await transferServer(server.pterodactylId, targetNode.pterodactylId)

        // Обновляем ноду и статус в базе данных
        await prisma.server.update({
          where: { id: serverId },
          data: {
            node: { connect: { id: targetNode.id } },
            ...(matchingLocation ? { location: { connect: { id: matchingLocation.id } } } : {}),
            status: 'INSTALLING',
          }
        })

        const admin = verifyAdminAuth(request)
        if (admin) {
          await adminLogger.serverTransfer(
            admin.userId,
            server.id,
            server.name,
            previousNode?.name || 'Не указана',
            targetNode.name,
            server.userId
          )
        }

        // Фоновый опрос завершения миграции в Pterodactyl (каждые 5 сек до 3 мин)
        if (server.pterodactylId) {
          ;(async () => {
            for (let i = 0; i < 36; i++) {
              await new Promise(r => setTimeout(r, 5000))
              try {
                const appS = await getPterodactylServer(server.pterodactylId!)
                if (appS && appS.container?.installed === 1 && appS.status !== 'installing') {
                  const clientStatus = server.pterodactylUuid ? await getPterodactylServerStatus(server.pterodactylUuid).catch(() => null) : null
                  const finalStatus = appS.suspended ? 'SUSPENDED' : (clientStatus?.state === 'running' ? 'ACTIVE' : 'OFF')
                  await prisma.server.update({ where: { id: serverId }, data: { status: finalStatus } })
                  console.log(`[Transfer Poller] Server ${serverId} (${server.name}) finished transfer -> ${finalStatus}`)
                  break
                }
              } catch {}
            }
          })().catch(() => {})
        }

        return NextResponse.json({
          success: true,
          message: `Перенос сервера "${server.name}" на ноду "${targetNode.name}" успешно запущен`
        })
      }

      case 'sync_pterodactyl': {
        if (!server.pterodactylId) {
          return NextResponse.json({ error: 'Сервер не привязан к Pterodactyl' }, { status: 400 })
        }
        const pteroServer = await getPterodactylServer(server.pterodactylId)
        const matchingNode = await prisma.pterodactylNode.findFirst({
          where: { pterodactylId: pteroServer.node }
        })
        const matchingLocation = matchingNode?.countryCode
          ? await prisma.serverLocation.findFirst({ where: { countryCode: matchingNode.countryCode } })
          : null

        let pteroStatus: 'ACTIVE' | 'OFF' | 'SUSPENDED' | 'INSTALLING' = pteroServer.suspended ? 'SUSPENDED' : 'OFF'
        if (!pteroServer.suspended && pteroServer.container?.installed === 1 && pteroServer.status !== 'installing') {
          if (server.pterodactylUuid) {
            try {
              const statusData = await getPterodactylServerStatus(server.pterodactylUuid)
              if (statusData.state === 'running') {
                pteroStatus = 'ACTIVE'
              } else if (statusData.state === 'installing' || statusData.state === 'reinstalling') {
                pteroStatus = 'INSTALLING'
              }
            } catch {}
          }
        } else if (pteroServer.container?.installed === 0 || pteroServer.status === 'installing') {
          pteroStatus = 'INSTALLING'
        }

        await prisma.server.update({
          where: { id: serverId },
          data: {
            ...(matchingNode ? { node: { connect: { id: matchingNode.id } } } : {}),
            ...(matchingLocation ? { location: { connect: { id: matchingLocation.id } } } : {}),
            status: pteroStatus,
          }
        })
        return NextResponse.json({
          success: true,
          message: `Сервер успешно синхронизирован с Pterodactyl. Нода: ${matchingNode?.name || pteroServer.node}, статус: ${pteroStatus}`
        })
      }

      default:
        return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Server action error:', error)
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const { searchParams } = new URL(request.url)
    const serverId = searchParams.get('id') || searchParams.get('serverId')
    const purgeDeleted = searchParams.get('purgeDeleted') === 'true'

    if (purgeDeleted) {
      const deletedServers = await prisma.server.findMany({
        where: { status: 'DELETED' },
        select: { id: true, pterodactylId: true }
      })
      for (const s of deletedServers) {
        if (s.pterodactylId) {
          try {
            await deletePterodactylServer(s.pterodactylId, true)
          } catch {}
        }
      }
      const res = await prisma.server.deleteMany({
        where: { status: 'DELETED' }
      })
      return NextResponse.json({ success: true, count: res.count, message: `Очищено ${res.count} удалённых серверов из БД` })
    }

    if (!serverId) {
      return NextResponse.json({ error: 'Server ID required' }, { status: 400 })
    }

    const server = await prisma.server.findUnique({ where: { id: serverId } })
    if (!server) {
      return NextResponse.json({ error: 'Server not found' }, { status: 404 })
    }

    if (server.pterodactylId) {
      try {
        await deletePterodactylServer(server.pterodactylId, true)
      } catch (err) {
        console.warn('Pterodactyl delete warning:', err)
      }
    }

    await prisma.server.delete({
      where: { id: serverId }
    })

    return NextResponse.json({ success: true, message: 'Сервер полностью удалён из базы данных' })
  } catch (error) {
    console.error('Admin DELETE server error:', error)
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const { id, ...data } = body
    
    if (!id) {
      return NextResponse.json({ error: 'Server ID required' }, { status: 400 })
    }
    
    const server = await prisma.server.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.expiresAt !== undefined && { expiresAt: new Date(data.expiresAt) }),
        ...(data.status !== undefined && { status: data.status }),
      },
    })
    
    return NextResponse.json(server)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update server' }, { status: 500 })
  }
}
