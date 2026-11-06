import { prisma } from '@/lib/db'

export interface LimitsModuleSettings {
  enabled: boolean
  defaultFreeLimit: number
  defaultTotalLimit: number // 0 = unlimited
}

/**
 * Получить общие настройки модуля лимитов
 */
export async function getLimitsModuleSettings(): Promise<LimitsModuleSettings> {
  try {
    const settings = await prisma.adminSettings.findMany({
      where: {
        key: {
          in: ['limitsModuleEnabled', 'defaultFreeServersLimit', 'defaultTotalServersLimit'],
        },
      },
    })

    const map = new Map(settings.map((s) => [s.key, s.value]))

    const enabled = map.get('limitsModuleEnabled') !== 'false'
    const defaultFreeLimit = parseInt(map.get('defaultFreeServersLimit') || '1', 10)
    const defaultTotalLimit = parseInt(map.get('defaultTotalServersLimit') || '0', 10)

    return {
      enabled,
      defaultFreeLimit: isNaN(defaultFreeLimit) ? 1 : Math.max(0, defaultFreeLimit),
      defaultTotalLimit: isNaN(defaultTotalLimit) ? 0 : Math.max(0, defaultTotalLimit),
    }
  } catch (error) {
    console.error('Failed to get limits settings:', error)
    return {
      enabled: true,
      defaultFreeLimit: 1,
      defaultTotalLimit: 0,
    }
  }
}

/**
 * Проверка: может ли пользователь заказать указанный тариф
 */
export async function canUserOrderPlan(
  userId: string,
  planId: string
): Promise<{
  allowed: boolean
  reason?: string
  current?: number
  max?: number
  planName?: string
}> {
  try {
    const settings = await getLimitsModuleSettings()
    if (!settings.enabled) {
      return { allowed: true }
    }

    const plan = await prisma.plan.findUnique({
      where: { id: planId },
      select: { id: true, name: true, isFree: true, category: true, vmPresetId: true },
    })

    if (!plan) {
      return { allowed: false, reason: 'Тариф не найден' }
    }

    const isVdsPlan = plan.category === 'VDS' || plan.vmPresetId !== null

    // 1. Проверяем персональный лимит на конкретный тариф
    const userPlanLimit = await prisma.userPlanLimit.findUnique({
      where: {
        userId_planId: {
          userId,
          planId,
        },
      },
    })

    const currentPlanCount = isVdsPlan
      ? await prisma.vdsServer.count({
          where: {
            userId,
            planId,
            status: { not: 'DELETED' },
          },
        })
      : await prisma.server.count({
          where: {
            userId,
            planId,
            status: { not: 'DELETED' },
          },
        })

    if (userPlanLimit) {
      if (currentPlanCount >= userPlanLimit.maxCount) {
        return {
          allowed: false,
          reason: `Достигнут персональный лимит на тариф "${plan.name}": у вас уже ${currentPlanCount} из ${userPlanLimit.maxCount} серв.`,
          current: currentPlanCount,
          max: userPlanLimit.maxCount,
          planName: plan.name,
        }
      }
    }

    // 2. Получаем глобальные лимиты пользователя
    const userLimit = await prisma.userLimit.findUnique({
      where: { userId },
    })

    // 2.1 Проверяем персональный лимит на количество VDS
    if (isVdsPlan && userLimit?.maxVds !== null && userLimit?.maxVds !== undefined && userLimit.maxVds >= 0) {
      const currentVdsCount = await prisma.vdsServer.count({
        where: {
          userId,
          status: { not: 'DELETED' },
        },
      })

      if (currentVdsCount >= userLimit.maxVds) {
        return {
          allowed: false,
          reason: `Превышен персональный лимит на количество VDS (${currentVdsCount} из ${userLimit.maxVds}).`,
          current: currentVdsCount,
          max: userLimit.maxVds,
          planName: plan.name,
        }
      }
    }

    // 3. Проверяем лимит бесплатных серверов
    if (plan.isFree) {
      // Если у пользователя задан персональный лимит на этот конкретный бесплатный тариф, он приоритетнее
      // Иначе действует лимит бесплатных серверов (userLimit.maxFreeServers ?? settings.defaultFreeLimit)
      const allowedFree =
        userPlanLimit?.maxCount !== undefined
          ? userPlanLimit.maxCount
          : userLimit?.maxFreeServers !== null && userLimit?.maxFreeServers !== undefined
          ? userLimit.maxFreeServers
          : settings.defaultFreeLimit

      const currentFreeCount = await prisma.server.count({
        where: {
          userId,
          plan: { isFree: true },
          status: { not: 'DELETED' },
        },
      })

      if (currentFreeCount >= allowedFree) {
        return {
          allowed: false,
          reason: `Вы достигли лимита на бесплатные серверы (${currentFreeCount} из ${allowedFree}).`,
          current: currentFreeCount,
          max: allowedFree,
          planName: plan.name,
        }
      }
    }

    // 4. Проверяем общий лимит активных игровых серверов на аккаунт
    if (!isVdsPlan) {
      const maxTotal =
        userLimit?.maxServers !== null && userLimit?.maxServers !== undefined && userLimit.maxServers > 0
          ? userLimit.maxServers
          : settings.defaultTotalLimit

      if (maxTotal > 0) {
        const currentTotalCount = await prisma.server.count({
          where: {
            userId,
            status: { not: 'DELETED' },
          },
        })

        if (currentTotalCount >= maxTotal) {
          return {
            allowed: false,
            reason: `Превышен общий лимит игровых серверов на аккаунт (${currentTotalCount} из ${maxTotal}).`,
            current: currentTotalCount,
            max: maxTotal,
            planName: plan.name,
          }
        }
      }
    }

    return { allowed: true, planName: plan.name }
  } catch (error) {
    console.error('Error checking user limits:', error)
    // В случае ошибки не блокируем заказ, если это непредвиденная ошибка БД
    return { allowed: true }
  }
}

/**
 * Получить полную сводку лимитов пользователя (для админки и клиента)
 */
export async function getUserLimitsSummary(userId: string) {
  const [settings, userLimit, planLimits, totalServers, totalVds, freeServers, serversByPlan, vdsByPlan] =
    await Promise.all([
      getLimitsModuleSettings(),
      prisma.userLimit.findUnique({ where: { userId } }),
      prisma.userPlanLimit.findMany({
        where: { userId },
        include: {
          plan: {
            select: { id: true, name: true, isFree: true, price: true, category: true },
          },
        },
      }),
      prisma.server.count({
        where: { userId, status: { not: 'DELETED' } },
      }),
      prisma.vdsServer.count({
        where: { userId, status: { not: 'DELETED' } },
      }),
      prisma.server.count({
        where: { userId, plan: { isFree: true }, status: { not: 'DELETED' } },
      }),
      prisma.server.groupBy({
        by: ['planId'],
        where: { userId, status: { not: 'DELETED' } },
        _count: { _all: true },
      }),
      prisma.vdsServer.groupBy({
        by: ['planId'],
        where: { userId, status: { not: 'DELETED' } },
        _count: { _all: true },
      }),
    ])

  const planCountsMap = new Map(serversByPlan.map((p) => [p.planId, p._count._all]))
  vdsByPlan.forEach((p) => {
    planCountsMap.set(p.planId, (planCountsMap.get(p.planId) || 0) + p._count._all)
  })

  const enrichedPlanLimits = planLimits.map((pl) => ({
    id: pl.id,
    planId: pl.planId,
    planName: pl.plan.name,
    isFree: pl.plan.isFree,
    category: pl.plan.category,
    price: pl.plan.price,
    maxCount: pl.maxCount,
    currentCount: planCountsMap.get(pl.planId) || 0,
    updatedAt: pl.updatedAt,
  }))

  const effectiveFreeLimit =
    userLimit?.maxFreeServers !== null && userLimit?.maxFreeServers !== undefined
      ? userLimit.maxFreeServers
      : settings.defaultFreeLimit

  const effectiveTotalLimit =
    userLimit?.maxServers !== null && userLimit?.maxServers !== undefined && userLimit.maxServers > 0
      ? userLimit.maxServers
      : settings.defaultTotalLimit

  return {
    moduleEnabled: settings.enabled,
    accountLimits: {
      maxServers: userLimit?.maxServers ?? null,
      effectiveMaxServers: effectiveTotalLimit,
      currentTotalServers: totalServers,
      maxFreeServers: userLimit?.maxFreeServers ?? null,
      effectiveMaxFreeServers: effectiveFreeLimit,
      currentFreeServers: freeServers,
      maxVds: userLimit?.maxVds ?? null,
      currentVds: totalVds,
    },
    planLimits: enrichedPlanLimits,
  }
}
