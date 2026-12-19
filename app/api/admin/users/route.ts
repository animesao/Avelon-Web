import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdminAuth, verifyAdminAuth } from '@/lib/auth-admin'
import { adminLogger } from '@/lib/admin-logger'
import { getJwtSecret } from '@/lib/auth'
import jwt from 'jsonwebtoken'

export async function GET(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        balance: true,
        role: true,
        pterodactylId: true,
        emailVerified: true,
        isBanned: true,
        banReason: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { servers: true, transactions: true } },
      },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(users)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError
  
  try {
    // Получаем ID админа из токена
    const token = request.cookies.get('auth-token')?.value
    let adminId = 'unknown'
    if (token) {
      try {
        const decoded = jwt.verify(token, getJwtSecret()) as { userId: string }
        adminId = decoded.userId
      } catch {}
    }

    const body = await request.json()
    const { userId, balance, role, name, email, password, emailVerified, isBanned, banReason } = body
    const actor = verifyAdminAuth(request)
    
    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 })
    }
    
    // Получаем старые данные пользователя для сравнения
    const oldUser = await prisma.user.findUnique({ where: { id: userId } })
    if (!oldUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Куратор не может менять роли и редактировать сотрудников
    if (actor?.role !== 'ADMIN' && (role !== undefined || oldUser.role !== 'USER')) {
      return NextResponse.json({ error: 'Только администратор может менять роли и редактировать сотрудников' }, { status: 403 })
    }

    if (role !== undefined && !['USER', 'SUPPORT', 'CURATOR', 'ADMIN'].includes(role)) {
      return NextResponse.json({ error: 'Неизвестная роль' }, { status: 400 })
    }
    if (isBanned && oldUser.role !== 'USER' && actor?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Только администратор может блокировать сотрудников' }, { status: 403 })
    }
    
    const updateData: any = {}
    
    if (balance !== undefined) {
      updateData.balance = balance
    }
    if (role !== undefined) {
      updateData.role = role
    }
    if (name !== undefined) {
      updateData.name = name
    }
    if (email !== undefined) {
      updateData.email = email
    }
    if (password !== undefined) {
      const bcrypt = require('bcryptjs')
      updateData.password = await bcrypt.hash(password, 10)
    }
    if (emailVerified !== undefined) {
      updateData.emailVerified = emailVerified
    }
    if (isBanned !== undefined) {
      if (isBanned && oldUser.role === 'ADMIN') {
        return NextResponse.json({ error: 'Нельзя заблокировать администратора' }, { status: 400 })
      }
      updateData.isBanned = Boolean(isBanned)
      updateData.banReason = isBanned
        ? (typeof banReason === 'string' && banReason.trim() ? banReason.trim().slice(0, 500) : null)
        : null
    }
    
    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      include: {
        _count: { select: { servers: true } },
      },
    })
    
    // Логирование изменения баланса
    if (balance !== undefined && balance !== oldUser.balance) {
      const diff = balance - oldUser.balance
      
      await prisma.transaction.create({
        data: {
          userId,
          type: diff > 0 ? 'DEPOSIT' : 'PAYMENT',
          amount: diff,
          description: 'Изменение баланса администратором',
        },
      })

      // Логирование для админки
      if (diff > 0) {
        await adminLogger.balanceAdd(userId, adminId, diff, 'Изменение администратором')
      } else {
        await adminLogger.balanceSubtract(userId, adminId, Math.abs(diff), 'Изменение администратором')
      }
    }

    if (role !== undefined || name !== undefined || email !== undefined || password !== undefined || emailVerified !== undefined || isBanned !== undefined) {
      await adminLogger.userUpdate(adminId, userId, {
        ...(role !== undefined && { role }),
        ...(name !== undefined && { name }),
        ...(email !== undefined && { email }),
        ...(emailVerified !== undefined && { emailVerified }),
        ...(isBanned !== undefined && { isBanned, banReason: isBanned ? banReason || null : null }),
        ...(password !== undefined && { passwordChanged: true })
      })
    }
    
    return NextResponse.json(user)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const { userId } = body
    
    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 })
    }
    
    const serversCount = await prisma.server.count({
      where: { userId, status: { notIn: ['DELETED'] } },
    })
    
    if (serversCount > 0) {
      return NextResponse.json({ 
        error: `Cannot delete user with ${serversCount} active servers` 
      }, { status: 400 })
    }
    
    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true }
    })

    const actor = verifyAdminAuth(request)
    if (targetUser?.role === 'ADMIN' && actor?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Только администратор может удалить администратора' }, { status: 403 })
    }
    
    await prisma.user.delete({ where: { id: userId } })

    if (actor && targetUser) {
      await adminLogger.userDelete(actor.userId, targetUser.id, targetUser.email)
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 })
  }
}
