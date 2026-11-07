import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { verifyTOTP } from '@/lib/totp'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request)
    if (!authUser) {
      return NextResponse.json({ error: 'Не авторизованы' }, { status: 401 })
    }

    const body = await request.json()
    const { password, code } = body

    if (!password && !code) {
      return NextResponse.json({ error: 'Для отключения укажите пароль или текущий код 2FA' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, password: true, twoFactorSecret: true, twoFactorEnabled: true },
    })

    if (!user) {
      return NextResponse.json({ error: 'Пользователь не найден' }, { status: 404 })
    }

    let isAuthorized = false

    // Проверка по коду 2FA
    if (code && user.twoFactorSecret) {
      isAuthorized = verifyTOTP(user.twoFactorSecret, code)
    }

    // Либо проверка по паролю
    if (!isAuthorized && password) {
      isAuthorized = await bcrypt.compare(password, user.password)
    }

    if (!isAuthorized) {
      return NextResponse.json({ error: 'Неверный пароль или код подтверждения' }, { status: 400 })
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        twoFactorEnabled: false,
        twoFactorSecret: null,
        twoFactorBackupCodes: null,
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Двухфакторная аутентификация успешно отключена',
    })
  } catch (error) {
    console.error('[2FA Disable Error]:', error)
    return NextResponse.json({ error: 'Ошибка отключения 2FA' }, { status: 500 })
  }
}
