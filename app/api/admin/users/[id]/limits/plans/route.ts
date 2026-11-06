import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdminAuth } from '@/lib/auth-admin'
import { getUserLimitsSummary } from '@/lib/limits'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const { id: userId } = await params
    const body = await request.json()
    const { planId, maxCount } = body

    if (!planId) {
      return NextResponse.json({ error: 'planId обязателен' }, { status: 400 })
    }

    const count = parseInt(maxCount, 10)
    if (isNaN(count) || count < 0) {
      return NextResponse.json({ error: 'Укажите корректный лимит (0 или больше)' }, { status: 400 })
    }

    const plan = await prisma.plan.findUnique({
      where: { id: planId },
      select: { id: true, name: true },
    })

    if (!plan) {
      return NextResponse.json({ error: 'Тариф не найден' }, { status: 404 })
    }

    const limit = await prisma.userPlanLimit.upsert({
      where: {
        userId_planId: {
          userId,
          planId,
        },
      },
      create: {
        userId,
        planId,
        maxCount: count,
      },
      update: {
        maxCount: count,
      },
    })

    const summary = await getUserLimitsSummary(userId)
    return NextResponse.json({ success: true, limit, ...summary })
  } catch (error) {
    console.error('Error setting plan limit:', error)
    return NextResponse.json({ error: 'Не удалось установить лимит тарифа' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const { id: userId } = await params
    const { searchParams } = new URL(request.url)
    const planId = searchParams.get('planId')

    if (!planId) {
      return NextResponse.json({ error: 'planId обязателен' }, { status: 400 })
    }

    await prisma.userPlanLimit.deleteMany({
      where: {
        userId,
        planId,
      },
    })

    const summary = await getUserLimitsSummary(userId)
    return NextResponse.json({ success: true, ...summary })
  } catch (error) {
    console.error('Error deleting plan limit:', error)
    return NextResponse.json({ error: 'Не удалось удалить лимит тарифа' }, { status: 500 })
  }
}
