import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdminAuth, verifyAdminAuth } from '@/lib/auth-admin'
import { adminLogger } from '@/lib/admin-logger'

export async function GET(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const [plans, locations, nodes, eggs] = await Promise.all([
      prisma.plan.findMany({
        include: {
          egg: true,
          eggOptions: {
            include: {
              egg: true,
            },
          },
          _count: { select: { servers: true, vdsServers: true } },
        },
        orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }],
      }),
      prisma.serverLocation.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      }),
      prisma.pterodactylNode.findMany({
        where: { isActive: true },
        select: { id: true, name: true, countryCode: true, locationName: true, nodeType: true, isFree: true },
        orderBy: { name: 'asc' }
      }),
      prisma.pterodactylEgg.findMany({
        where: { isActive: true },
        select: { id: true, name: true, nestName: true },
        orderBy: { name: 'asc' }
      })
    ])

    // Обогащаем планы данными о связанных локациях
    const enrichedPlans = plans.map((plan) => {
      const linkedLocations = locations.filter((loc) => {
        // Проверка категории
        if (loc.categories) {
          try {
            const cats: string[] = JSON.parse(loc.categories)
            if (Array.isArray(cats) && cats.length > 0 && !cats.includes(plan.category)) {
              return false
            }
          } catch {}
        }

        // Проверка белого списка планов
        if (loc.planIds) {
          try {
            const pIds: string[] = JSON.parse(loc.planIds)
            if (Array.isArray(pIds) && pIds.length > 0 && !pIds.includes(plan.id)) {
              return false
            }
          } catch {}
        }

        return true
      })

      return {
        ...plan,
        linkedLocations: linkedLocations.map((l) => ({
          id: l.id,
          name: l.name,
          slug: l.slug,
          countryCode: l.countryCode,
          flag: l.flag,
          city: l.city,
          pteroStrategy: l.pteroStrategy,
          priceModifier: l.priceModifier,
        })),
        isAvailableInAllLocations: linkedLocations.length === locations.length,
      }
    })

    return NextResponse.json({
      plans: enrichedPlans,
      availableLocations: locations,
      availableNodes: nodes,
      availableEggs: eggs
    })
  } catch (error: any) {
    console.error('Failed to fetch plans:', error)
    return NextResponse.json({ error: 'Failed to fetch plans' }, { status: 500 })
  }
}


async function syncPlanLocationBindings(planId: string, planCategory: string, locationIds?: string[] | null, allLocations?: boolean) {
  if (allLocations === true) {
    // Тариф доступен во всех локациях: удаляем planId из любых ограничивающих списков planIds
    const locations = await prisma.serverLocation.findMany()
    for (const loc of locations) {
      if (loc.planIds) {
        try {
          const ids: string[] = JSON.parse(loc.planIds)
          if (Array.isArray(ids) && ids.includes(planId)) {
            const updated = ids.filter((id) => id !== planId)
            await prisma.serverLocation.update({
              where: { id: loc.id },
              data: { planIds: updated.length > 0 ? JSON.stringify(updated) : null },
            })
          }
        } catch {}
      }
    }
    return
  }

  if (Array.isArray(locationIds)) {
    const locations = await prisma.serverLocation.findMany()
    for (const loc of locations) {
      let ids: string[] = []
      try {
        if (loc.planIds) ids = JSON.parse(loc.planIds)
      } catch {}

      const shouldInclude = locationIds.includes(loc.id)

      if (shouldInclude) {
        if (loc.planIds !== null && !ids.includes(planId)) {
          ids.push(planId)
          await prisma.serverLocation.update({
            where: { id: loc.id },
            data: { planIds: JSON.stringify(ids) },
          })
        }
      } else {
        if (loc.planIds === null) {
          // Если у локации было null (все планы), но для этого плана локация не выбрана,
          // создаем белый список из всех остальных планов этой категории
          const allOtherPlans = await prisma.plan.findMany({
            where: { id: { not: planId } },
            select: { id: true },
          })
          await prisma.serverLocation.update({
            where: { id: loc.id },
            data: { planIds: JSON.stringify(allOtherPlans.map((p) => p.id)) },
          })
        } else if (ids.includes(planId)) {
          const updated = ids.filter((id) => id !== planId)
          await prisma.serverLocation.update({
            where: { id: loc.id },
            data: { planIds: JSON.stringify(updated) },
          })
        }
      }
    }
  }
}

export async function POST(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const allowedEggIds: string[] = Array.isArray(body.allowedEggIds)
      ? body.allowedEggIds.filter((id: unknown): id is string => typeof id === 'string')
      : []
    
    const plan = await prisma.plan.create({
      data: {
        name: body.name,
        slug: body.slug,
        description: body.description,
        category: body.category || 'MINECRAFT',
        ram: body.ram,
        cpu: body.cpu,
        disk: body.disk,
        databases: body.databases || 1,
        backups: body.backups || 3,
        allocations: body.allocations || 1,
        price: body.price,
        discount: body.discount !== undefined ? (parseInt(body.discount) || 0) : 0,
        isFree: body.isFree ?? false,
        eggId: allowedEggIds[0] ?? body.eggId ?? null,
        mobIcon: body.mobIcon,
        customIcon: body.customIcon,
        isActive: body.isActive ?? true,
        sortOrder: body.sortOrder || 0,
        // VDS-specific fields
        vmPresetId: body.vmPresetId ?? null,
        vmClusterId: body.vmClusterId ?? null,
        vmIpPoolId: body.vmIpPoolId ?? null,
        vdsCustomSpecs: body.vdsCustomSpecs ?? null,
        // Node selection fields
        vmNodeId: body.vmNodeId ?? null,
        vmNodeStrategy: body.vmNodeStrategy ?? null,
        supportedLanguages: body.supportedLanguages ?? null,
        billingPeriods: body.billingPeriods ?? null,
        durationValue: body.durationValue !== undefined ? (parseInt(body.durationValue) || 30) : 30,
        durationUnit: body.durationUnit || 'DAYS',
        renewalValue: body.renewalValue !== undefined ? (parseInt(body.renewalValue) || 30) : 30,
        renewalUnit: body.renewalUnit || 'DAYS',
      },
    })

    if (allowedEggIds.length > 0) {
      await prisma.planEggOption.createMany({
        data: allowedEggIds.map((eggId) => ({ planId: plan.id, eggId })),
        skipDuplicates: true,
      })
    }

    // Синхронизация привязки локаций
    await syncPlanLocationBindings(plan.id, plan.category, body.locationIds, body.allLocations)

    const fullPlan = await prisma.plan.findUnique({
      where: { id: plan.id },
      include: {
        egg: true,
        eggOptions: { include: { egg: true } },
        _count: { select: { servers: true, vdsServers: true } },
      },
    })

    const admin = verifyAdminAuth(request)
    if (admin) {
      await adminLogger.planCreate(admin.userId, plan.name, plan.price)
    }
    
    return NextResponse.json(fullPlan)
  } catch (error) {
    console.error('Create plan error:', error)
    return NextResponse.json({ error: 'Failed to create plan' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const { id, allowedEggIds, ...data } = body
    
    if (!id) {
      return NextResponse.json({ error: 'Plan ID required' }, { status: 400 })
    }

    const normalizedEggIds: string[] = Array.isArray(allowedEggIds)
      ? allowedEggIds.filter((v: unknown): v is string => typeof v === 'string')
      : []
    
    const plan = await prisma.plan.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.slug !== undefined && { slug: data.slug }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.category !== undefined && { category: data.category }),
        ...(data.ram !== undefined && { ram: data.ram }),
        ...(data.cpu !== undefined && { cpu: data.cpu }),
        ...(data.disk !== undefined && { disk: data.disk }),
        ...(data.databases !== undefined && { databases: data.databases }),
        ...(data.backups !== undefined && { backups: data.backups }),
        ...(data.allocations !== undefined && { allocations: data.allocations }),
        ...(data.price !== undefined && { price: data.price }),
        ...(data.discount !== undefined && { discount: parseInt(data.discount) || 0 }),
        ...(data.isFree !== undefined && { isFree: data.isFree }),
        ...(normalizedEggIds.length > 0 && { eggId: normalizedEggIds[0] }),
        ...(data.eggId !== undefined && normalizedEggIds.length === 0 && { eggId: data.eggId }),
        ...(data.mobIcon !== undefined && { mobIcon: data.mobIcon }),
        ...(data.customIcon !== undefined && { customIcon: data.customIcon }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
        // VDS-specific fields
        ...(data.vmPresetId !== undefined && { vmPresetId: data.vmPresetId }),
        ...(data.vmClusterId !== undefined && { vmClusterId: data.vmClusterId }),
        ...(data.vmIpPoolId !== undefined && { vmIpPoolId: data.vmIpPoolId }),
        ...(data.vdsCustomSpecs !== undefined && { vdsCustomSpecs: data.vdsCustomSpecs }),
        // Node selection fields
        ...(data.vmNodeId !== undefined && { vmNodeId: data.vmNodeId }),
        ...(data.vmNodeStrategy !== undefined && { vmNodeStrategy: data.vmNodeStrategy }),
        ...(data.supportedLanguages !== undefined && { supportedLanguages: data.supportedLanguages }),
        ...(data.billingPeriods !== undefined && { billingPeriods: data.billingPeriods }),
        ...(data.durationValue !== undefined && { durationValue: parseInt(data.durationValue) || 30 }),
        ...(data.durationUnit !== undefined && { durationUnit: data.durationUnit || 'DAYS' }),
        ...(data.renewalValue !== undefined && { renewalValue: parseInt(data.renewalValue) || 30 }),
        ...(data.renewalUnit !== undefined && { renewalUnit: data.renewalUnit || 'DAYS' }),
      },
    })

    if (Array.isArray(allowedEggIds)) {
      await prisma.planEggOption.deleteMany({ where: { planId: id } })

      if (normalizedEggIds.length > 0) {
        await prisma.planEggOption.createMany({
          data: normalizedEggIds.map((eggId) => ({ planId: id, eggId })),
          skipDuplicates: true,
        })
      }
    }

    // Синхронизация привязки локаций если переданы
    if (body.locationIds !== undefined || body.allLocations !== undefined) {
      await syncPlanLocationBindings(plan.id, plan.category, body.locationIds, body.allLocations)
    }

    const fullPlan = await prisma.plan.findUnique({
      where: { id: plan.id },
      include: {
        egg: true,
        eggOptions: { include: { egg: true } },
        _count: { select: { servers: true, vdsServers: true } },
      },
    })

    const admin = verifyAdminAuth(request)
    if (admin) {
      await adminLogger.planUpdate(admin.userId, plan.name, { price: plan.price, ram: plan.ram, cpu: plan.cpu })
    }
    
    return NextResponse.json(fullPlan)
  } catch (error) {
    console.error('Update plan error:', error)
    return NextResponse.json({ error: 'Failed to update plan' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Plan ID required' }, { status: 400 })
    }

    const activeServersCount = await prisma.server.count({
      where: { planId: id, status: { not: 'DELETED' } },
    })

    if (activeServersCount > 0) {
      return NextResponse.json(
        {
          error: `Нельзя удалить тариф: к нему привязано ${activeServersCount} активных серверов`,
        },
        { status: 400 },
      )
    }

    const plan = await prisma.plan.findUnique({ where: { id }, select: { name: true } })

    await prisma.server.deleteMany({
      where: { planId: id, status: 'DELETED' },
    })

    await prisma.plan.delete({ where: { id } })

    const admin = verifyAdminAuth(request)
    if (admin && plan) {
      await adminLogger.planDelete(admin.userId, plan.name)
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete plan error:', error)
    return NextResponse.json({ error: 'Failed to delete plan' }, { status: 500 })
  }
}
