import { prisma } from '@/lib/db'
import { durationToMs } from '@/lib/duration'

/**
 * Ручной VDS-тариф: у плана нет пресета VMManager6,
 * поэтому конкретный сервер выдаётся со склада (VdsStock).
 */
export function isManualVdsPlan(plan: { category?: string | null; vmPresetId?: number | null }): boolean {
  return plan.category === 'VDS' && !plan.vmPresetId
}

export async function countAvailableVdsStock(planId: string): Promise<number> {
  return prisma.vdsStock.count({ where: { planId, status: 'AVAILABLE' } })
}

interface AssignVdsStockParams {
  planId: string
  userId: string
  name: string
  days: number
  paidAmount?: number
  locationId?: string | null
}

/**
 * Атомарно забирает один VDS со склада и создаёт запись VdsServer.
 * Если запись сервера не создалась — возвращает позицию склада обратно.
 */
export async function assignVdsStock(params: AssignVdsStockParams) {
  const plan = await prisma.plan.findUnique({ where: { id: params.planId } })
  if (!plan) throw new Error('Тариф не найден')
  if (!isManualVdsPlan(plan)) throw new Error('Этот тариф не использует ручную выдачу со склада')

  const days = Math.max(1, Math.floor(params.days || plan.durationValue || 30))
  const expiresAt = new Date(Date.now() + durationToMs(days, 'DAYS'))

  for (let attempt = 0; attempt < 5; attempt++) {
    const stock = await prisma.vdsStock.findFirst({
      where: { planId: params.planId, status: 'AVAILABLE' },
      orderBy: { createdAt: 'asc' },
    })
    if (!stock) {
      throw new Error('Нет свободных VDS на складе. Попробуйте позже или обратитесь в поддержку.')
    }

    const claimed = await prisma.vdsStock.updateMany({
      where: { id: stock.id, status: 'AVAILABLE' },
      data: {
        status: 'ASSIGNED',
        assignedUserId: params.userId,
        assignedAt: new Date(),
      },
    })
    if (claimed.count === 0) continue

    try {
      const vds = await prisma.vdsServer.create({
        data: {
          name: params.name,
          userId: params.userId,
          planId: params.planId,
          status: 'ACTIVE',
          ipAddress: stock.ipAddress,
          rootPassword: stock.rootPassword,
          expiresAt,
          paidAmount: params.paidAmount ?? 0,
          locationId: params.locationId || null,
        },
      })

      await prisma.vdsStock.update({
        where: { id: stock.id },
        data: { assignedServerId: vds.id },
      })

      return { vds, stock, plan, days }
    } catch (error) {
      await prisma.vdsStock.updateMany({
        where: { id: stock.id, assignedServerId: null },
        data: {
          status: 'AVAILABLE',
          assignedUserId: null,
          assignedAt: null,
        },
      })
      throw error
    }
  }

  throw new Error('Не удалось зарезервировать VDS на складе. Попробуйте ещё раз.')
}
