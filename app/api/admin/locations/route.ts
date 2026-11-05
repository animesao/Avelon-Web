import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdminAuth, verifyAdminAuth } from '@/lib/auth-admin'
import { adminLogger } from '@/lib/admin-logger'

function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '') || `loc-${Date.now()}`
}

// GET: Список всех локаций для админ-панели с метаданными и доступными нодами/кластерами/планами
export async function GET(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const [locations, nodes, clusters, plans, catSetting] = await Promise.all([
      prisma.serverLocation.findMany({
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
        include: {
          _count: {
            select: {
              servers: true,
              vdsServers: true,
            },
          },
        },
      }),
      prisma.pterodactylNode.findMany({
        select: {
          id: true,
          pterodactylId: true,
          name: true,
          locationName: true,
          countryCode: true,
          isActive: true,
          nodeType: true,
          _count: { select: { servers: true } },
        },
        orderBy: { name: 'asc' },
      }),
      prisma.vdsCluster.findMany({
        select: {
          id: true,
          vmManagerId: true,
          name: true,
          countryCode: true,
          isActive: true,
        },
        orderBy: { sortOrder: 'asc' },
      }),
      prisma.plan.findMany({
        select: {
          id: true,
          name: true,
          category: true,
          price: true,
          isActive: true,
        },
        orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }, { price: 'asc' }],
      }),
      prisma.adminSettings.findUnique({
        where: { key: 'planCategories' },
      }),
    ])

    // Формируем список категорий из базы данных
    const categoryMap = new Map<string, { key: string; name: string; visible?: boolean; order?: number }>()
    const defaultCategories = [
      { key: 'MINECRAFT', name: 'Minecraft хостинг', visible: true, order: 1 },
      { key: 'CODING', name: 'Coding (Node/Python)', visible: true, order: 2 },
      { key: 'VDS', name: 'VDS / VPS', visible: true, order: 3 },
      { key: 'DEDICATED', name: 'Выделенные серверы', visible: true, order: 4 },
      { key: 'DOMAIN', name: 'Домены', visible: true, order: 5 },
      { key: 'STORAGEBOX', name: 'StorageBox', visible: true, order: 6 },
    ]

    for (const def of defaultCategories) {
      categoryMap.set(def.key, def)
    }

    if (catSetting?.value) {
      try {
        const parsed = JSON.parse(catSetting.value)
        if (Array.isArray(parsed) && parsed.length > 0) {
          for (const item of parsed) {
            const key = item.key || item.id
            if (key) {
              categoryMap.set(key, {
                key,
                name: item.name || key,
                visible: item.visible !== false,
                order: typeof item.order === 'number' ? item.order : 99,
              })
            }
          }
        }
      } catch {}
    }

    // Добавляем категории, которые уже назначены существующим тарифам в БД
    for (const plan of plans) {
      if (plan.category && !categoryMap.has(plan.category)) {
        categoryMap.set(plan.category, {
          key: plan.category,
          name: plan.category,
          visible: true,
          order: 99,
        })
      }
    }

    const availableCategories = Array.from(categoryMap.values()).sort(
      (a, b) => (a.order ?? 99) - (b.order ?? 99)
    )

    // Обогащаем локации расшифрованными данными
    const enrichedLocations = locations.map((loc) => {
      let parsedCategories: string[] = []
      let parsedPlanIds: string[] = []
      let parsedPteroNodeIds: string[] = []

      try {
        if (loc.categories) parsedCategories = JSON.parse(loc.categories)
      } catch {}

      try {
        if (loc.planIds) parsedPlanIds = JSON.parse(loc.planIds)
      } catch {}

      try {
        if (loc.pteroNodeIds) parsedPteroNodeIds = JSON.parse(loc.pteroNodeIds)
      } catch {}

      const linkedNodes = nodes.filter((n) => parsedPteroNodeIds.includes(n.id))
      const linkedPlans = plans.filter((p) => parsedPlanIds.includes(p.id))
      const linkedCluster = clusters.find((c) => c.vmManagerId === loc.vmClusterId)

      return {
        ...loc,
        parsedCategories,
        parsedPlanIds,
        parsedPteroNodeIds,
        linkedNodes,
        linkedPlans,
        linkedCluster,
      }
    })

    return NextResponse.json({
      locations: enrichedLocations,
      availableNodes: nodes,
      availableClusters: clusters,
      availablePlans: plans,
      availableCategories,
    })
  } catch (error: any) {
    console.error('[Admin Locations API] Error fetching locations:', error)
    return NextResponse.json(
      { error: error?.message || 'Ошибка загрузки каталога локаций' },
      { status: 500 }
    )
  }
}

// POST: Создание новой локации
export async function POST(request: NextRequest) {
  const admin = verifyAdminAuth(request)
  if (!admin) {
    return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 })
  }

  try {
    const body = await request.json()
    const {
      name,
      slug: customSlug,
      countryCode = 'de',
      city,
      datacenter,
      flag = '/de.png',
      description,
      pingHost,
      priceModifier = 0,
      isActive = true,
      isFeatured = false,
      sortOrder = 0,
      categories,
      planIds,
      pteroStrategy = 'AUTO',
      pteroNodeIds,
      pteroLocationId,
      vmClusterId,
      vmIpPoolId,
      vmNodeId,
      vmStrategy = 'auto',
    } = body

    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json({ error: 'Укажите название локации' }, { status: 400 })
    }

    const trimmedName = name.trim()
    let slug = (customSlug?.trim() || slugify(trimmedName)).toLowerCase()

    // Проверяем уникальность slug
    let existing = await prisma.serverLocation.findUnique({ where: { slug } })
    if (existing) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`
    }

    // Сериализация категорий
    let categoriesStr: string | null = null
    if (Array.isArray(categories) && categories.length > 0) {
      categoriesStr = JSON.stringify(categories)
    }

    // Сериализация планов
    let planIdsStr: string | null = null
    if (Array.isArray(planIds) && planIds.length > 0) {
      planIdsStr = JSON.stringify(planIds)
    }

    // Сериализация нод
    let pteroNodeIdsStr: string | null = null
    if (Array.isArray(pteroNodeIds) && pteroNodeIds.length > 0) {
      pteroNodeIdsStr = JSON.stringify(pteroNodeIds)
    }

    const location = await prisma.serverLocation.create({
      data: {
        name: trimmedName,
        slug,
        countryCode: countryCode.toLowerCase().trim(),
        city: city?.trim() || null,
        datacenter: datacenter?.trim() || null,
        flag: flag?.trim() || `/flags/${countryCode.toLowerCase()}.svg`,
        description: description?.trim() || null,
        pingHost: pingHost?.trim() || null,
        priceModifier: typeof priceModifier === 'number' ? priceModifier : parseFloat(priceModifier) || 0,
        isActive: Boolean(isActive),
        isFeatured: Boolean(isFeatured),
        sortOrder: typeof sortOrder === 'number' ? sortOrder : parseInt(sortOrder) || 0,
        categories: categoriesStr,
        planIds: planIdsStr,
        pteroStrategy: pteroStrategy === 'SPECIFIC' ? 'SPECIFIC' : 'AUTO',
        pteroNodeIds: pteroNodeIdsStr,
        pteroLocationId: pteroLocationId ? parseInt(pteroLocationId) : null,
        vmClusterId: vmClusterId ? parseInt(vmClusterId) : null,
        vmIpPoolId: vmIpPoolId ? parseInt(vmIpPoolId) : null,
        vmNodeId: vmNodeId ? parseInt(vmNodeId) : null,
        vmStrategy: vmStrategy || 'auto',
      },
    })

    await adminLogger.locationCreate(admin.userId, location.name, location.countryCode)

    return NextResponse.json({ success: true, location })
  } catch (error: any) {
    console.error('[Admin Locations API] Error creating location:', error)
    return NextResponse.json(
      { error: error?.message || 'Ошибка при создании локации' },
      { status: 500 }
    )
  }
}
