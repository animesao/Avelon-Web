import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdminAuth } from '@/lib/auth-admin'
import { encryptPassword } from '@/lib/pterodactyl-password'
import { durationToMs } from '@/lib/duration'

export const dynamic = 'force-dynamic'

function splitLine(line: string): string[] {
  if (line.includes('|')) return line.split('|')
  if (line.includes(';')) return line.split(';')
  if (line.includes('\t')) return line.split('\t')
  return line.trim().split(/\s+/)
}

function parseCpu(value: unknown): number | null {
  const n = parseFloat(String(value ?? '').replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? n : null
}

export async function GET(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const stock = await prisma.vdsStock.findMany({
      include: { plan: { select: { id: true, name: true, price: true } } },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      take: 1000,
    })

    const userIds = Array.from(new Set(stock.map(s => s.assignedUserId).filter(Boolean) as string[]))
    const users = userIds.length
      ? await prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, email: true, name: true },
        })
      : []
    const userById = new Map(users.map(u => [u.id, u]))

    const serverIds = stock.map(s => s.assignedServerId).filter(Boolean) as string[]
    const servers = serverIds.length
      ? await prisma.vdsServer.findMany({
          where: { id: { in: serverIds } },
          select: { id: true, name: true, status: true, expiresAt: true, paidAmount: true },
        })
      : []
    const serverById = new Map(servers.map(s => [s.id, s]))

    return NextResponse.json({
      stock: stock.map(s => {
        const server = s.assignedServerId ? serverById.get(s.assignedServerId) : null
        return {
          id: s.id,
          planId: s.planId,
          planName: s.plan?.name || '—',
          name: s.name,
          ipAddress: s.ipAddress,
          rootLogin: s.rootLogin,
          osName: s.osName,
          location: s.location,
          cpuModel: s.cpuModel,
          cpuCores: s.cpuCores,
          notes: s.notes,
          status: s.status,
          assignedUserId: s.assignedUserId,
          assignedUserEmail: s.assignedUserId ? userById.get(s.assignedUserId)?.email || null : null,
          assignedAt: s.assignedAt,
          createdAt: s.createdAt,
          serverId: server?.id || null,
          serverName: server?.name || null,
          serverStatus: server?.status || null,
          expiresAt: server?.expiresAt || null,
          paidAmount: server?.paidAmount ?? null,
        }
      }),
      stats: {
        total: stock.length,
        available: stock.filter(s => s.status === 'AVAILABLE').length,
        assigned: stock.filter(s => s.status === 'ASSIGNED').length,
        retired: stock.filter(s => s.status === 'RETIRED').length,
      },
    })
  } catch (error) {
    console.error('[Admin VDS Stock] GET error:', error)
    return NextResponse.json({ error: 'Failed to load VDS stock' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const planId = String(body.planId || '')
    const text = String(body.text || '')
    const defaultOs = String(body.osName || '').trim()
    const defaultLocation = String(body.location || '').trim()
    const defaultCpuModel = String(body.cpuModel || '').trim()
    const defaultCpuCores = parseCpu(body.cpuCores)

    if (!planId) return NextResponse.json({ error: 'Выберите тариф VDS' }, { status: 400 })
    if (!text.trim()) return NextResponse.json({ error: 'Вставьте данные VDS' }, { status: 400 })

    const plan = await prisma.plan.findUnique({ where: { id: planId } })
    if (!plan || plan.category !== 'VDS') {
      return NextResponse.json({ error: 'Тариф VDS не найден' }, { status: 404 })
    }

    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'))
    let created = 0
    let skipped = 0
    const errors: string[] = []

    for (const line of lines) {
      const parts = splitLine(line).map(p => p.trim())
      const ipAddress = parts[0]
      // Поддерживаем как "IP | логин | пароль", так и короткий "IP | пароль"
      let rootLogin = 'root'
      let rootPassword = ''
      let rest: string[] = []
      if (parts.length >= 3) {
        rootLogin = (parts[1] || 'root').trim() || 'root'
        rootPassword = (parts[2] || '').trim()
        rest = parts.slice(3)
      } else if (parts.length === 2) {
        rootPassword = (parts[1] || '').trim()
      }

      if (!ipAddress || !/^[a-zA-Z0-9.:\-_]+$/.test(ipAddress)) {
        skipped++
        errors.push(`Пропущено (неверный IP/хост): ${line.slice(0, 80)}`)
        continue
      }
      if (!rootPassword) {
        skipped++
        errors.push(`Пропущено (нет пароля): ${line.slice(0, 80)}`)
        continue
      }

      // Процессор обязателен: модель и/или количество vCPU
      const cpuModel = (rest[3] || '').trim() || defaultCpuModel || null
      const cpuCores = parseCpu(rest[4]) ?? defaultCpuCores
      if (!cpuModel && !cpuCores) {
        skipped++
        errors.push(`Пропущено (не указан процессор): ${ipAddress}`)
        continue
      }

      const exists = await prisma.vdsStock.findFirst({ where: { ipAddress } })
      if (exists) {
        skipped++
        errors.push(`Пропущено (IP уже на складе): ${ipAddress}`)
        continue
      }

      await prisma.vdsStock.create({
        data: {
          planId,
          name: (rest[0] || '').trim() || null,
          ipAddress,
          rootLogin,
          rootPassword: encryptPassword(rootPassword),
          osName: (rest[1] || '').trim() || defaultOs || null,
          location: (rest[2] || '').trim() || defaultLocation || null,
          cpuModel,
          cpuCores,
          notes: (rest[5] || '').trim() || null,
        },
      })
      created++
    }

    return NextResponse.json({
      success: true,
      created,
      skipped,
      errors: errors.slice(0, 20),
    })
  } catch (error) {
    console.error('[Admin VDS Stock] POST error:', error)
    return NextResponse.json({ error: 'Не удалось добавить VDS на склад' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const id = String(body.id || '')
    const action = String(body.action || '')
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

    const stock = await prisma.vdsStock.findUnique({ where: { id } })
    if (!stock) return NextResponse.json({ error: 'Запись не найдена' }, { status: 404 })

    if (action === 'update_cpu') {
      const cpuModel = body.cpuModel !== undefined
        ? (String(body.cpuModel || '').trim() || null)
        : stock.cpuModel
      const cpuCores = body.cpuCores !== undefined
        ? parseCpu(body.cpuCores)
        : stock.cpuCores
      if (!cpuModel && !cpuCores) {
        return NextResponse.json({ error: 'Укажите процессор (модель или vCPU)' }, { status: 400 })
      }
      await prisma.vdsStock.update({
        where: { id },
        data: { cpuModel, cpuCores },
      })
      return NextResponse.json({ success: true, cpuModel, cpuCores })
    }

    if (!stock.assignedServerId) {
      return NextResponse.json({ error: 'VDS ещё не выдан клиенту' }, { status: 400 })
    }

    const server = await prisma.vdsServer.findUnique({ where: { id: stock.assignedServerId } })
    if (!server) return NextResponse.json({ error: 'Сервер не найден' }, { status: 404 })

    if (action === 'extend') {
      if (server.status === 'DELETED') {
        return NextResponse.json({ error: 'Сервер удалён. Сначала восстановите его.' }, { status: 400 })
      }
      const plan = await prisma.plan.findUnique({ where: { id: stock.planId } })
      const requested = parseInt(String(body.days ?? ''), 10)
      const days = Math.min(3650, Math.max(1, Number.isFinite(requested) ? requested : (plan?.durationValue || 30)))
      const now = new Date()
      const base = server.expiresAt && server.expiresAt > now ? server.expiresAt : now
      const expiresAt = new Date(base.getTime() + durationToMs(days, 'DAYS'))
      await prisma.vdsServer.update({ where: { id: server.id }, data: { expiresAt } })
      return NextResponse.json({ success: true, expiresAt, days })
    }

    if (action === 'suspend') {
      if (server.status === 'DELETED') {
        return NextResponse.json({ error: 'Сервер уже удалён' }, { status: 400 })
      }
      await prisma.vdsServer.update({ where: { id: server.id }, data: { status: 'SUSPENDED' } })
      return NextResponse.json({ success: true, status: 'SUSPENDED' })
    }

    if (action === 'unsuspend') {
      if (server.status === 'DELETED') {
        return NextResponse.json({ error: 'Сервер удалён' }, { status: 400 })
      }
      await prisma.vdsServer.update({ where: { id: server.id }, data: { status: 'ACTIVE' } })
      return NextResponse.json({ success: true, status: 'ACTIVE' })
    }

    if (action === 'delete') {
      await prisma.$transaction([
        prisma.vdsServer.update({ where: { id: server.id }, data: { status: 'DELETED' } }),
        prisma.vdsStock.update({ where: { id: stock.id }, data: { status: 'RETIRED' } }),
      ])
      return NextResponse.json({ success: true, status: 'DELETED' })
    }

    if (action === 'restore') {
      await prisma.$transaction([
        prisma.vdsServer.update({ where: { id: server.id }, data: { status: 'ACTIVE' } }),
        prisma.vdsStock.update({ where: { id: stock.id }, data: { status: 'ASSIGNED' } }),
      ])
      return NextResponse.json({ success: true, status: 'ACTIVE' })
    }

    return NextResponse.json({ error: 'Неизвестное действие' }, { status: 400 })
  } catch (error) {
    console.error('[Admin VDS Stock] PATCH error:', error)
    return NextResponse.json({ error: 'Не удалось выполнить действие' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const id = String(body.id || '')
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

    const item = await prisma.vdsStock.findUnique({ where: { id } })
    if (!item) return NextResponse.json({ error: 'Запись не найдена' }, { status: 404 })
    if (item.status !== 'AVAILABLE') {
      return NextResponse.json({ error: 'Нельзя удалить выданный VDS' }, { status: 400 })
    }

    await prisma.vdsStock.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[Admin VDS Stock] DELETE error:', error)
    return NextResponse.json({ error: 'Не удалось удалить запись' }, { status: 500 })
  }
}
