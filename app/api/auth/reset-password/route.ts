import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import bcrypt from 'bcryptjs'
import { checkRateLimit, rateLimitResponse, getClientIp, validatePassword } from '@/lib/security'

// GET - проверка токена
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token')

  if (!token) {
    return NextResponse.json({ valid: false })
  }

  try {
    const reset = await prisma.passwordReset.findUnique({
      where: { token }
    })

    if (!reset || reset.expiresAt < new Date()) {
      return NextResponse.json({ valid: false })
    }

    return NextResponse.json({ valid: true })
  } catch {
    return NextResponse.json({ valid: false })
  }
}

// POST - сброс пароля
export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request)
  const rateLimit = checkRateLimit(`reset-pass:${clientIp}`, {
    maxRequests: 5,
    windowMs: 15 * 60 * 1000
  })

  if (!rateLimit.allowed) {
    return rateLimitResponse(rateLimit.resetAt)
  }

  try {
    const body = await request.json()
    const { token, password } = body

    if (!token || !password) {
      return NextResponse.json({ error: 'Токен и пароль обязательны' }, { status: 400 })
    }

    const passwordValidation = validatePassword(password)
    if (!passwordValidation.valid) {
      return NextResponse.json({ error: passwordValidation.errors[0] || 'Ненадежный пароль' }, { status: 400 })
    }

    const reset = await prisma.passwordReset.findUnique({
      where: { token },
      include: { user: true }
    })

    if (!reset || reset.expiresAt < new Date()) {
      return NextResponse.json({ error: 'Ссылка истекла или недействительна' }, { status: 400 })
    }

    // Хешируем новый пароль с надежными 12 раундами
    const hashedPassword = await bcrypt.hash(password, 12)

    // Атомарно обновляем пароль и удаляем токен в одной транзакции
    await prisma.$transaction([
      prisma.user.update({
        where: { id: reset.userId },
        data: { password: hashedPassword }
      }),
      prisma.passwordReset.delete({
        where: { id: reset.id }
      })
    ])

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Reset password error:', error)
    return NextResponse.json({ error: 'Ошибка сброса пароля' }, { status: 500 })
  }
}
