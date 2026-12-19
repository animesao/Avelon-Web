import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { cookies } from 'next/headers'
import jwt from 'jsonwebtoken'
import { sendDiscordLog } from '@/lib/discord'
import { getJwtSecret } from '@/lib/auth'
import { durationToMs } from '@/lib/duration'

async function getUser(request: NextRequest) {
  const cookieStore = await cookies()
  const token = cookieStore.get('auth-token')?.value
  
  if (!token) return null
  
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as { userId: string }
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } })
    if (!user || user.isBanned) return null
    return user
  } catch {
    return null
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const server = await prisma.server.findUnique({
      where: { id },
      include: { plan: true, node: true },
    })

    if (!server) {
      return NextResponse.json({ error: 'Сервер не найден' }, { status: 404 })
    }

    if (server.userId !== user.id && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Нет доступа' }, { status: 403 })
    }

    let refundAmount = 0
    if (!server.plan.isFree && server.expiresAt) {
      const now = new Date()
      const expires = new Date(server.expiresAt)
      const msRemaining = expires.getTime() - now.getTime()
      
      if (msRemaining > 0) {
        const totalDurationMs = durationToMs(server.plan.durationValue || 30, server.plan.durationUnit || 'DAYS')
        const actualPaidPrice = typeof server.paidAmount === 'number'
          ? server.paidAmount
          : (server.plan.price + (server.node?.priceModifier ?? 0))

        if (actualPaidPrice > 0 && totalDurationMs > 0) {
          const ratio = Math.min(1, Math.max(0, msRemaining / totalDurationMs))
          refundAmount = Math.min(actualPaidPrice, Math.max(0, Math.floor(actualPaidPrice * ratio)))
        }
      }
    }

    // Атомарно удаляем сервер первым (защита от race condition и повторного возврата средств)
    const deleteResult = await prisma.server.deleteMany({
      where: user.role === 'ADMIN' ? { id } : { id, userId: user.id }
    })

    if (deleteResult.count === 0) {
      return NextResponse.json({ error: 'Сервер уже удалён или не найден' }, { status: 404 })
    }

    if (server.pterodactylId) {
      try {
        const pteroUrl = process.env.PTERODACTYL_URL
        const pteroKey = process.env.PTERODACTYL_API_KEY
        
        if (pteroUrl && pteroKey) {
          await fetch(`${pteroUrl}/api/application/servers/${server.pterodactylId}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${pteroKey}`,
              'Accept': 'application/json',
            },
          })
        }
      } catch (err) {
        console.error('Failed to delete server from Pterodactyl:', err)
      }
    }

    if (refundAmount > 0) {
      await prisma.$transaction([
        prisma.user.update({
          where: { id: server.userId },
          data: { balance: { increment: refundAmount } },
        }),
        prisma.transaction.create({
          data: {
            userId: server.userId,
            type: 'REFUND',
            amount: refundAmount,
            description: `Возврат за сервер "${server.name}"`,
          },
        }),
      ])
    }

    // Отправляем лог в Discord
    await sendDiscordLog({
      type: 'SERVER_DELETE',
      userId: server.userId,
      serverName: server.name,
      planName: server.plan.name,
      amount: refundAmount > 0 ? refundAmount : undefined,
      description: refundAmount > 0 ? `Возврат: ${refundAmount} ₽` : undefined,
    })

    return NextResponse.json({ 
      success: true, 
      refundAmount,
      message: refundAmount > 0 ? `Возвращено ${refundAmount} ₽` : 'Сервер удалён'
    })
  } catch (error) {
    console.error('Delete server error:', error)
    return NextResponse.json({ error: 'Ошибка удаления сервера' }, { status: 500 })
  }
}
