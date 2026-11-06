import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdminAuth } from '@/lib/auth-admin'
import { getUserLimitsSummary } from '@/lib/limits'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const { id: userId } = await params
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true },
    })

    if (!user) {
      return NextResponse.json({ error: 'Пользователь не найден' }, { status: 404 })
    }

    const summary = await getUserLimitsSummary(userId)
    return NextResponse.json({ user, ...summary })
  } catch (error) {
    console.error('Error fetching user limits:', error)
    return NextResponse.json({ error: 'Не удалось получить лимиты' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const { id: userId } = await params
    const body = await request.json()

    const maxServers = body.maxServers === '' || body.maxServers === null ? null : parseInt(body.maxServers, 10)
    const maxFreeServers = body.maxFreeServers === '' || body.maxFreeServers === null ? null : parseInt(body.maxFreeServers, 10)
    const maxVds = body.maxVds === '' || body.maxVds === null ? null : parseInt(body.maxVds, 10)

    const updated = await prisma.userLimit.upsert({
      where: { userId },
      create: {
        userId,
        maxServers: isNaN(Number(maxServers)) ? null : maxServers,
        maxFreeServers: isNaN(Number(maxFreeServers)) ? null : maxFreeServers,
        maxVds: isNaN(Number(maxVds)) ? null : maxVds,
      },
      update: {
        maxServers: isNaN(Number(maxServers)) ? null : maxServers,
        maxFreeServers: isNaN(Number(maxFreeServers)) ? null : maxFreeServers,
        maxVds: isNaN(Number(maxVds)) ? null : maxVds,
      },
    })

    const summary = await getUserLimitsSummary(userId)
    return NextResponse.json({ success: true, updated, ...summary })
  } catch (error) {
    console.error('Error updating user limits:', error)
    return NextResponse.json({ error: 'Не удалось обновить лимиты' }, { status: 500 })
  }
}
