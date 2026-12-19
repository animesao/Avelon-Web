import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdminAuth } from '@/lib/auth-admin'

/**
 * Подробная карточка клиента для админки.
 * GET /api/admin/users/[id]/details
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const { id } = await params

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        balance: true,
        isBanned: true,
        banReason: true,
        emailVerified: true,
        pterodactylId: true,
        createdAt: true,
        _count: {
          select: {
            servers: true,
            vdsServers: true,
            dedicatedServers: true,
            domains: true,
            storageBoxes: true,
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'Пользователь не найден' }, { status: 404 })
    }

    const [servers, vdsServers, dedicatedServers, domains, storageBoxes, transactions, logs] =
      await Promise.all([
        prisma.server.findMany({
          where: { userId: id, status: { not: 'DELETED' } },
          select: {
            id: true,
            name: true,
            status: true,
            expiresAt: true,
            createdAt: true,
            plan: { select: { name: true, price: true } },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.vdsServer.findMany({
          where: { userId: id, status: { not: 'DELETED' } },
          select: {
            id: true,
            name: true,
            status: true,
            expiresAt: true,
            createdAt: true,
            ipAddress: true,
            plan: { select: { name: true, price: true } },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.dedicatedServer.findMany({
          where: { userId: id, status: { not: 'DELETED' } },
          select: {
            id: true,
            name: true,
            status: true,
            expiresAt: true,
            createdAt: true,
            plan: { select: { name: true, price: true } },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.domain.findMany({
          where: { userId: id, status: { not: 'DELETED' } },
          select: {
            id: true,
            name: true,
            status: true,
            expiresAt: true,
            createdAt: true,
            plan: { select: { name: true, price: true } },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.storageBox.findMany({
          where: { userId: id, status: { not: 'DELETED' } },
          select: {
            id: true,
            name: true,
            status: true,
            expiresAt: true,
            createdAt: true,
            plan: { select: { name: true, price: true } },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.transaction.findMany({
          where: { userId: id },
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: {
            id: true,
            type: true,
            amount: true,
            description: true,
            status: true,
            method: true,
            createdAt: true,
          },
        }),
        prisma.adminLog.findMany({
          where: { userId: id },
          orderBy: { createdAt: 'desc' },
          take: 15,
          select: {
            id: true,
            action: true,
            description: true,
            createdAt: true,
          },
        }),
      ])

    return NextResponse.json({
      user,
      services: {
        servers: servers.map((s) => ({ ...s, type: 'GAME' })),
        vdsServers: vdsServers.map((s) => ({ ...s, type: 'VDS' })),
        dedicatedServers: dedicatedServers.map((s) => ({ ...s, type: 'DEDICATED' })),
        domains: domains.map((s) => ({ ...s, type: 'DOMAIN' })),
        storageBoxes: storageBoxes.map((s) => ({ ...s, type: 'STORAGEBOX' })),
      },
      transactions,
      logs,
    })
  } catch (error) {
    console.error('[admin/users/details] error:', error)
    return NextResponse.json({ error: 'Не удалось загрузить карточку клиента' }, { status: 500 })
  }
}
