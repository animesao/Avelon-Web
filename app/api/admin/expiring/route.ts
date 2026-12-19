import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdminAuth } from '@/lib/auth-admin'

type ServiceType = 'GAME' | 'VDS' | 'DEDICATED' | 'DOMAIN' | 'STORAGEBOX'

const DAY_MS = 24 * 60 * 60 * 1000

function normalizeType(value: string): ServiceType | null {
  const v = value.toUpperCase()
  if (v === 'GAME' || v === 'SERVER') return 'GAME'
  if (v === 'VDS') return 'VDS'
  if (v === 'DEDICATED') return 'DEDICATED'
  if (v === 'DOMAIN') return 'DOMAIN'
  if (v === 'STORAGEBOX') return 'STORAGEBOX'
  return null
}

function nextExpiry(current: Date | null, days: number) {
  const base = current && current.getTime() > Date.now() ? new Date(current) : new Date()
  base.setDate(base.getDate() + days)
  return base
}

/**
 * Единый список услуг со сроками действия.
 * GET /api/admin/expiring
 */
export async function GET(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const [servers, vdsServers, dedicatedServers, domains, storageBoxes] = await Promise.all([
      prisma.server.findMany({
        where: { status: { not: 'DELETED' } },
        select: {
          id: true,
          name: true,
          status: true,
          expiresAt: true,
          createdAt: true,
          user: { select: { id: true, email: true, name: true } },
          plan: { select: { name: true, price: true, category: true } },
        },
      }),
      prisma.vdsServer.findMany({
        where: { status: { not: 'DELETED' } },
        select: {
          id: true,
          name: true,
          status: true,
          expiresAt: true,
          createdAt: true,
          user: { select: { id: true, email: true, name: true } },
          plan: { select: { name: true, price: true, category: true } },
        },
      }),
      prisma.dedicatedServer.findMany({
        where: { status: { not: 'DELETED' } },
        select: {
          id: true,
          name: true,
          status: true,
          expiresAt: true,
          createdAt: true,
          user: { select: { id: true, email: true, name: true } },
          plan: { select: { name: true, price: true, category: true } },
        },
      }),
      prisma.domain.findMany({
        where: { status: { not: 'DELETED' } },
        select: {
          id: true,
          name: true,
          status: true,
          expiresAt: true,
          createdAt: true,
          user: { select: { id: true, email: true, name: true } },
          plan: { select: { name: true, price: true, category: true } },
        },
      }),
      prisma.storageBox.findMany({
        where: { status: { not: 'DELETED' } },
        select: {
          id: true,
          name: true,
          status: true,
          expiresAt: true,
          createdAt: true,
          user: { select: { id: true, email: true, name: true } },
          plan: { select: { name: true, price: true, category: true } },
        },
      }),
    ])

    const map = (items: any[], type: ServiceType) =>
      items.map((item) => ({
        id: item.id,
        type,
        name: item.name,
        status: item.status,
        expiresAt: item.expiresAt ? item.expiresAt.toISOString() : null,
        price: item.plan?.price ?? 0,
        planName: item.plan?.name ?? null,
        userId: item.user?.id ?? null,
        userEmail: item.user?.email ?? '',
        userName: item.user?.name ?? null,
      }))

    const items = [
      ...map(servers, 'GAME'),
      ...map(vdsServers, 'VDS'),
      ...map(dedicatedServers, 'DEDICATED'),
      ...map(domains, 'DOMAIN'),
      ...map(storageBoxes, 'STORAGEBOX'),
    ].sort((a, b) => {
      if (!a.expiresAt && !b.expiresAt) return 0
      if (!a.expiresAt) return 1
      if (!b.expiresAt) return -1
      return new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime()
    })

    return NextResponse.json({ items })
  } catch (error) {
    console.error('[admin/expiring] GET error:', error)
    return NextResponse.json({ error: 'Не удалось загрузить сроки услуг' }, { status: 500 })
  }
}

/**
 * Массовые действия по срокам.
 * POST { action: 'extend' | 'suspend' | 'delete', days?: number, items: [{type,id}] }
 */
export async function POST(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const action = body?.action as 'extend' | 'suspend' | 'delete'
    const days = Math.max(1, Math.min(3650, parseInt(String(body?.days ?? 30), 10) || 30))
    const rawItems = Array.isArray(body?.items) ? body.items : []

    if (!['extend', 'suspend', 'delete'].includes(action)) {
      return NextResponse.json({ error: 'Неизвестное действие' }, { status: 400 })
    }
    if (rawItems.length === 0) {
      return NextResponse.json({ error: 'Не выбраны услуги' }, { status: 400 })
    }
    if (rawItems.length > 500) {
      return NextResponse.json({ error: 'Слишком много услуг за один раз (максимум 500)' }, { status: 400 })
    }

    let updated = 0
    const failed: { type: string; id: string; error: string }[] = []

    for (const raw of rawItems) {
      const type = normalizeType(String(raw?.type ?? ''))
      const id = String(raw?.id ?? '')
      if (!type || !id) {
        failed.push({ type: String(raw?.type ?? ''), id, error: 'Некорректная услуга' })
        continue
      }

      try {
        if (type === 'GAME') {
          const current = await prisma.server.findUnique({ where: { id }, select: { expiresAt: true } })
          if (!current) throw new Error('Сервер не найден')
          await prisma.server.update({
            where: { id },
            data:
              action === 'delete'
                ? { status: 'DELETED' }
                : action === 'suspend'
                  ? { status: 'SUSPENDED' }
                  : { expiresAt: nextExpiry(current.expiresAt, days) },
          })
        } else if (type === 'VDS') {
          const current = await prisma.vdsServer.findUnique({ where: { id }, select: { expiresAt: true } })
          if (!current) throw new Error('VDS не найден')
          await prisma.vdsServer.update({
            where: { id },
            data:
              action === 'delete'
                ? { status: 'DELETED' }
                : action === 'suspend'
                  ? { status: 'SUSPENDED' }
                  : { expiresAt: nextExpiry(current.expiresAt, days) },
          })
          if (action === 'delete') {
            await prisma.vdsStock.updateMany({
              where: { assignedServerId: id, status: 'ASSIGNED' },
              data: { status: 'RETIRED' },
            })
          }
        } else if (type === 'DEDICATED') {
          const current = await prisma.dedicatedServer.findUnique({ where: { id }, select: { expiresAt: true } })
          if (!current) throw new Error('Дедик не найден')
          await prisma.dedicatedServer.update({
            where: { id },
            data:
              action === 'delete'
                ? { status: 'DELETED' }
                : action === 'suspend'
                  ? { status: 'SUSPENDED' }
                  : { expiresAt: nextExpiry(current.expiresAt, days) },
          })
        } else if (type === 'DOMAIN') {
          const current = await prisma.domain.findUnique({ where: { id }, select: { expiresAt: true } })
          if (!current) throw new Error('Домен не найден')
          await prisma.domain.update({
            where: { id },
            data:
              action === 'delete'
                ? { status: 'DELETED' }
                : action === 'suspend'
                  ? { status: 'SUSPENDED' }
                  : { expiresAt: nextExpiry(current.expiresAt, days) },
          })
        } else if (type === 'STORAGEBOX') {
          const current = await prisma.storageBox.findUnique({ where: { id }, select: { expiresAt: true } })
          if (!current) throw new Error('StorageBox не найден')
          await prisma.storageBox.update({
            where: { id },
            data:
              action === 'delete'
                ? { status: 'DELETED' }
                : action === 'suspend'
                  ? { status: 'SUSPENDED' }
                  : { expiresAt: nextExpiry(current.expiresAt, days) },
          })
        }
        updated += 1
      } catch (error) {
        failed.push({ type, id, error: error instanceof Error ? error.message : 'Ошибка' })
      }
    }

    return NextResponse.json({ success: true, updated, failed })
  } catch (error) {
    console.error('[admin/expiring] POST error:', error)
    return NextResponse.json({ error: 'Не удалось выполнить действие' }, { status: 500 })
  }
}
