/**
 * VDS Renew API
 * Продление аренды VDS сервера
 */

import { NextRequest, NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'
import { prisma } from '@/lib/db'
import { 
  getVMManager6Rentals, 
  renewVMManager6Rental 
} from '@/vm6/vmmanager6-rentals'
import { getJwtSecret, isUserBanned } from '@/lib/auth'

interface AuthPayload {
  userId: string
  email: string
  role: string
}

async function getAuthFromRequest(request: NextRequest): Promise<AuthPayload | null> {
  try {
    const token = request.cookies.get('auth-token')?.value
    if (!token) return null
    const payload = jwt.verify(token, getJwtSecret()) as AuthPayload
    if (await isUserBanned(payload.userId)) return null
    return payload
  } catch {
    return null
  }
}

// POST - продлить VDS на 30 дней
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthFromRequest(request)
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const hostId = parseInt(id)
  
  if (isNaN(hostId)) {
    return NextResponse.json({ error: 'Invalid host ID' }, { status: 400 })
  }

  try {
    const rentals = getVMManager6Rentals(auth.userId)
    const rental = rentals.find(r => r.vmmanager6_host_id === hostId)
    
    if (!rental) {
      return NextResponse.json({ error: 'VDS not found' }, { status: 404 })
    }

    const plan = await prisma.plan.findFirst({
      where: { name: rental.plan_name, category: 'VDS' }
    })

    const price = plan?.price || rental.rental_price

    const user = await prisma.user.findUnique({
      where: { id: auth.userId }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    if (user.balance < price) {
      return NextResponse.json({ 
        error: 'Недостаточно средств',
        required: price,
        balance: user.balance
      }, { status: 400 })
    }

    // Атомарно списываем баланс
    const deduct = await prisma.user.updateMany({
      where: { id: auth.userId, balance: { gte: price } },
      data: { balance: { decrement: price } }
    })

    if (deduct.count === 0) {
      return NextResponse.json({ 
        error: 'Недостаточно средств',
        required: price,
      }, { status: 400 })
    }

    const updatedRental = renewVMManager6Rental(rental.id, 30)
    
    if (!updatedRental) {
      // Возвращаем средства при ошибке
      await prisma.user.update({
        where: { id: auth.userId },
        data: { balance: { increment: price } }
      })
      return NextResponse.json({ error: 'Failed to renew rental' }, { status: 500 })
    }

    await prisma.transaction.create({
      data: {
        userId: auth.userId,
        amount: -price,
        type: 'PAYMENT',
        description: `Продление VDS: ${rental.plan_name}`,
        status: 'COMPLETED'
      }
    })

    console.log(`[VDS Renew] User ${auth.userId} renewed VDS ${hostId} for ${price} RUB`)

    return NextResponse.json({
      success: true,
      message: 'VDS продлён на 30 дней',
      expiresAt: updatedRental.expires_at,
      price
    })
  } catch (error) {
    console.error('[VDS Renew] Error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to renew VDS' },
      { status: 500 }
    )
  }
}
