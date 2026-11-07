import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { verifyTOTP, generateBackupCodes, formatBackupCodesForStorage } from '@/lib/totp'

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request)
    if (!authUser) {
      return NextResponse.json({ error: 'Не авторизованы' }, { status: 401 })
    }

    const body = await request.json()
    const { code } = body

    if (!code || typeof code !== 'string') {
      return NextResponse.json({ error: 'Введите 6-значный код подтверждения' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, twoFactorSecret: true, twoFactorEnabled: true },
    })

    if (!user || !user.twoFactorSecret) {
      return NextResponse.json({ error: 'Сначала начните настройку 2FA' }, { status: 400 })
    }

    // Проверяем введённый код
    const isValid = verifyTOTP(user.twoFactorSecret, code)
    if (!isValid) {
      return NextResponse.json({ error: 'Неверный код. Проверьте время на устройстве и попробуйте снова.' }, { status: 400 })
    }

    // Генерируем 8 резервных кодов
    const backupCodes = generateBackupCodes(8)
    const backupCodesJson = formatBackupCodesForStorage(backupCodes)

    // Включаем 2FA и сохраняем резервные коды
    await prisma.user.update({
      where: { id: user.id },
      data: {
        twoFactorEnabled: true,
        twoFactorBackupCodes: backupCodesJson,
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Двухфакторная аутентификация успешно подключена',
      backupCodes,
    })
  } catch (error) {
    console.error('[2FA Enable Error]:', error)
    return NextResponse.json({ error: 'Ошибка активации 2FA' }, { status: 500 })
  }
}
