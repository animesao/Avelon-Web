import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { getPterodactylServer, getPterodactylServerStatus, suspendServer } from '@/lib/pterodactyl'

export const dynamic = 'force-dynamic'
export const revalidate = 0
export const fetchCache = 'force-no-store'

// Таймаут для запросов к Pterodactyl (3 секунды)
const PTERODACTYL_TIMEOUT = 5000

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  const timeout = new Promise<never>((_, reject) => 
    setTimeout(() => reject(new Error('Timeout')), ms)
  )
  return Promise.race([promise, timeout])
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser(request)
    
    if (!user) {
      return NextResponse.json({ error: 'Не авторизованы' }, { status: 401 })
    }

    const servers = await prisma.server.findMany({
      where: { 
        userId: user.id,
      },
      include: {
        plan: { select: { id: true, name: true, ram: true, cpu: true, disk: true, price: true, category: true } },
        egg: { select: { id: true, name: true } },
        node: { select: { id: true, name: true, locationName: true, countryCode: true, priceModifier: true } },
        location: { select: { id: true, name: true, slug: true, countryCode: true, flag: true, city: true, datacenter: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    const updatedServers = await Promise.all(
      servers.map(async (server: typeof servers[0]) => {
        if (server.status === 'DELETED') {
          return server
        }

        // Проверка истечения срока аренды - автоматический suspend
        if (server.expiresAt && server.status !== 'SUSPENDED') {
          const expiresAt = new Date(server.expiresAt)
          const now = new Date()
          
          if (expiresAt <= now && server.pterodactylId) {
            try {
              await withTimeout(suspendServer(server.pterodactylId), PTERODACTYL_TIMEOUT)
              await prisma.server.update({
                where: { id: server.id },
                data: { status: 'SUSPENDED' }
              })
              console.log(`[Server ${server.id}] Auto-suspended due to expired rental`)
              return { ...server, status: 'SUSPENDED' as const }
            } catch (suspendError) {
              console.error(`[Server ${server.id}] Failed to auto-suspend:`, suspendError)
            }
          }
        }
        
        if (server.pterodactylId && server.pterodactylUuid) {
          try {
            const statusData = await withTimeout(
              getPterodactylServerStatus(server.pterodactylUuid),
              PTERODACTYL_TIMEOUT
            )
            
            let newStatus = server.status
            
            if (server.status === 'DELETED' as any) {
              newStatus = 'DELETED' as any
            } else if (server.status === 'SUSPENDED' || statusData.is_suspended) {
              newStatus = 'SUSPENDED'
            } else if (statusData.state === 'installing' || statusData.state === 'reinstalling') {
              newStatus = 'INSTALLING'
            } else if (statusData.state === 'running') {
              newStatus = 'ACTIVE'
            } else if (statusData.state === 'offline' || statusData.state === 'stopped') {
              newStatus = 'OFF'
            } else if (statusData.state === 'starting' || statusData.state === 'stopping' || statusData.state === 'restarting') {
              newStatus = 'RESTARTING'
            } else if (server.status === 'INSTALLING') {
              // Если в панели Pterodactyl статус не installing (например null или offline), значит установка завершена
              newStatus = 'OFF'
            } else {
              newStatus = 'ACTIVE'
            }

            // Обновляем статус в БД если он изменился
            if (newStatus !== server.status) {
              await prisma.server.update({
                where: { id: server.id },
                data: { status: newStatus }
              }).catch(() => {})
            }
            
            return { 
              ...server, 
              status: newStatus,
              currentResources: statusData.resources || null,
            }
          } catch (error: any) {
            // При таймауте или ошибке - возвращаем сервер с текущим статусом из БД
            if (error.message !== 'Timeout') {
              console.error(`[Server ${server.id}] Pterodactyl error:`, error.message)
            }

            // Fallback: если сервер висит в INSTALLING, проверяем Application API
            if (server.status === 'INSTALLING' && server.pterodactylId) {
              try {
                const appServer = await getPterodactylServer(server.pterodactylId)
                if (appServer && appServer.container?.installed === 1 && appServer.status !== 'installing') {
                  const fallbackStatus = appServer.suspended ? 'SUSPENDED' : 'OFF'
                  await prisma.server.update({
                    where: { id: server.id },
                    data: { status: fallbackStatus }
                  }).catch(() => {})
                  return { ...server, status: fallbackStatus, currentResources: null }
                }
              } catch (fallbackErr) {
                console.error(`[Server ${server.id}] Fallback sync error:`, fallbackErr)
              }
            }

            return { ...server, currentResources: null }
          }
        }
        return { ...server, currentResources: null }
      })
    )

    return NextResponse.json(updatedServers, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    })
  } catch (error) {
    return NextResponse.json({ error: 'Ошибка при загрузке серверов' }, { status: 500 })
  }
}
