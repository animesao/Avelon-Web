import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdminAuth } from '@/lib/auth-admin'

export async function POST(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    // 1. Проверяем наличие WEB
    const webStatus = await prisma.serviceStatus.findFirst({ where: { type: 'WEB', isSystem: true } })
    if (!webStatus) {
      await prisma.serviceStatus.create({
        data: {
          name: 'WEB',
          type: 'WEB',
          isSystem: true,
          url: process.env.NEXT_PUBLIC_APP_URL || null,
          sortOrder: 0,
        },
      })
    }

    // 2. Проверяем наличие Pterodactyl Panel
    const panelStatus = await prisma.serviceStatus.findFirst({ where: { type: 'GAME', isSystem: true } })
    if (!panelStatus) {
      await prisma.serviceStatus.create({
        data: {
          name: 'Pterodactyl Panel',
          type: 'GAME',
          isSystem: true,
          sortOrder: 1,
        },
      })
    }

    // 3. Синхронизируем активные ноды без удаления истории
    const nodes = await prisma.pterodactylNode.findMany({
      where: { isActive: true },
    })

    const existingNodeStatuses = await prisma.serviceStatus.findMany({
      where: { type: 'NODE' },
    })

    const existingByNodeId = new Map(existingNodeStatuses.filter(s => s.nodeId).map(s => [s.nodeId!, s]))

    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i]
      const existing = existingByNodeId.get(node.id)
      if (existing) {
        if (existing.name !== node.name) {
          await prisma.serviceStatus.update({
            where: { id: existing.id },
            data: { name: node.name },
          })
        }
      } else {
        await prisma.serviceStatus.create({
          data: {
            name: node.name,
            type: 'NODE',
            isSystem: false,
            nodeId: node.id,
            sortOrder: 10 + i,
          },
        })
      }
    }

    const statuses = await prisma.serviceStatus.findMany({
      include: { node: true },
      orderBy: { sortOrder: 'asc' },
    })

    return NextResponse.json({ 
      success: true, 
      count: statuses.length,
      statuses 
    })
  } catch (error) {
    console.error('Sync status error:', error)
    return NextResponse.json({ error: 'Failed to sync statuses' }, { status: 500 })
  }
}
