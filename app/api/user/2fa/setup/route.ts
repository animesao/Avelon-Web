import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { generate2FASecret, getOtpAuthUrl, generateQRCodeDataUrl } from '@/lib/totp'

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request)
    if (!authUser) {
      return NextResponse.json({ error: 'Не авторизованы' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, email: true, twoFactorEnabled: true },
    })

    if (!user) {
      return NextResponse.json({ error: 'Пользователь не найден' }, { status: 404 })
    }

    // Генерируем новый секрет
    const secret = generate2FASecret()
    const otpAuthUrl = getOtpAuthUrl(user.email, secret, 'AyeroNode')
    const qrCode = await generateQRCodeDataUrl(otpAuthUrl)

    // Сохраняем временный секрет до подтверждения
    await prisma.user.update({
      where: { id: user.id },
      data: {
        twoFactorSecret: secret,
      },
    })

    return NextResponse.json({
      success: true,
      secret,
      qrCode,
      otpAuthUrl,
    })
  } catch (error) {
    console.error('[2FA Setup Error]:', error)
    return NextResponse.json({ error: 'Не удалось инициализировать 2FA' }, { status: 500 })
  }
}
