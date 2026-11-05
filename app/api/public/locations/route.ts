import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const categoryParam = searchParams.get('category')?.toUpperCase() || null
    const planIdParam = searchParams.get('planId') || null

    const locations = await prisma.serverLocation.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    })

    // Получаем все активные ноды Pterodactyl для сопоставления
    const activeNodes = await prisma.pterodactylNode.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        countryCode: true,
        locationName: true,
        nodeType: true,
        priceModifier: true,
        isFree: true,
      },
    })

    // Фильтруем по категории и плану
    const filteredLocations = locations.filter((loc) => {
      // Проверка категории
      if (categoryParam) {
        if (loc.categories) {
          try {
            const cats: string[] = JSON.parse(loc.categories)
            if (Array.isArray(cats) && cats.length > 0 && !cats.includes(categoryParam)) {
              return false
            }
          } catch {}
        }
      }

      // Проверка плана
      if (planIdParam) {
        if (loc.planIds) {
          try {
            const pIds: string[] = JSON.parse(loc.planIds)
            if (Array.isArray(pIds) && pIds.length > 0 && !pIds.includes(planIdParam)) {
              return false
            }
          } catch {}
        }
      }

      return true
    })

    const result = filteredLocations.map((loc) => {
      let pNodeIds: string[] = []
      try {
        if (loc.pteroNodeIds) pNodeIds = JSON.parse(loc.pteroNodeIds)
      } catch {}

      // Находим ноды этой локации
      let matchingNodes = activeNodes.filter((n) => {
        if (pNodeIds.length > 0) {
          return pNodeIds.includes(n.id)
        }
        // Если ноды не выбраны вручную, сопоставляем по коду страны
        return n.countryCode?.toLowerCase() === loc.countryCode?.toLowerCase()
      })

      // Фильтрация нод по типу категории
      if (categoryParam === 'MINECRAFT') {
        matchingNodes = matchingNodes.filter((n) => n.nodeType === 'ALL' || n.nodeType === 'MINECRAFT')
      } else if (categoryParam === 'CODING') {
        matchingNodes = matchingNodes.filter((n) => n.nodeType === 'ALL' || n.nodeType === 'CODING')
      }

      const hasAvailableNodes = categoryParam === 'VDS' ? true : matchingNodes.length > 0

      return {
        id: loc.id,
        name: loc.name,
        slug: loc.slug,
        countryCode: loc.countryCode,
        city: loc.city,
        datacenter: loc.datacenter,
        flag: loc.flag || `/flags/${loc.countryCode}.svg`,
        description: loc.description,
        pingHost: loc.pingHost,
        priceModifier: loc.priceModifier,
        sortOrder: loc.sortOrder,
        isFeatured: loc.isFeatured,
        pteroStrategy: loc.pteroStrategy,
        hasAvailableNodes,
        availableNodesCount: matchingNodes.length,
        nodes: matchingNodes.map((n) => ({
          id: n.id,
          name: n.name,
          countryCode: n.countryCode,
        })),
      }
    })

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('[Public Locations API] Error:', error)
    return NextResponse.json({ error: 'Failed to fetch locations' }, { status: 500 })
  }
}
