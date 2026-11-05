import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import crypto from 'crypto'
import { sendPasswordResetEmail } from '@/lib/email'
import { checkRateLimit, rateLimitResponse, getClientIp, validateEmail } from '@/lib/security'

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request)
  const rateLimit = checkRateLimit(`forgot-pass:${clientIp}`, {
    maxRequests: 5,
    windowMs: 15 * 60 * 1000
  })

  if (!rateLimit.allowed) {
    return rateLimitResponse(rateLimit.resetAt)
  }

  try {
    const body = await request.json()
    const { email } = body

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Email обязателен' }, { status: 400 })
    }

    const normalizedEmail = email.toLowerCase().trim()
    if (!validateEmail(normalizedEmail)) {
      return NextResponse.json({ error: 'Некорректный email' }, { status: 400 })
    }

    // Проверяем существует ли пользователь
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail }
    })

    // Всегда возвращаем успех для безопасности
    if (!user) {
      return NextResponse.json({ success: true })
    }

    // Генерируем токен
    const token = crypto.randomBytes(32).toString('hex')
    const expires = new Date(Date.now() + 3600000) // 1 час

    // Сохраняем токен
    await prisma.passwordReset.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        token,
        expiresAt: expires,
      },
      update: {
        token,
        expiresAt: expires,
      },
    })

    // Отправляем письмо с токеном сброса через единый почтовый сервис
    await sendPasswordResetEmail(user.email, token)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Forgot password error:', error)
    return NextResponse.json({ success: true }) // Всегда успех для безопасности
  }
}
