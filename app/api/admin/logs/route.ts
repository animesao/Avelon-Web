import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdminAuth } from '@/lib/auth-admin'

export async function GET(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const { searchParams } = new URL(request.url)
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const limit = Math.min(100, Math.max(10, parseInt(searchParams.get('limit') || '50')))
    const action = searchParams.get('action')
    const userId = searchParams.get('userId')
    const adminId = searchParams.get('adminId')
    const search = searchParams.get('search')?.trim()

    const where: any = {}
    if (action) where.action = action
    if (userId) where.userId = userId
    if (adminId) where.adminId = adminId
    if (search) {
      where.OR = [
        { description: { contains: search, mode: 'insensitive' } },
        { ipAddress: { contains: search, mode: 'insensitive' } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
        { admin: { email: { contains: search, mode: 'insensitive' } } },
      ]
    }

    const [logs, total] = await Promise.all([
      prisma.adminLog.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
            }
          },
          admin: {
            select: {
              id: true,
              email: true,
              name: true,
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.adminLog.count({ where })
    ])

    return NextResponse.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching admin logs:', error)
    return NextResponse.json({ error: 'Ошибка загрузки логов' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const { searchParams } = new URL(request.url)
    const purgeOlderDays = parseInt(searchParams.get('days') || '0')

    if (purgeOlderDays > 0) {
      const cutoff = new Date()
      cutoff.setDate(cutoff.getDate() - purgeOlderDays)

      const result = await prisma.adminLog.deleteMany({
        where: { createdAt: { lt: cutoff } }
      })

      return NextResponse.json({ success: true, count: result.count })
    }

    return NextResponse.json({ error: 'Параметр days обязателен для очистки' }, { status: 400 })
  } catch (error) {
    console.error('Error purging logs:', error)
    return NextResponse.json({ error: 'Ошибка очистки логов' }, { status: 500 })
  }
}