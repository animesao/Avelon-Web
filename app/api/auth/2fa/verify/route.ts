import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import jwt from 'jsonwebtoken'
import { verifyTOTP, verifyAndConsumeBackupCode } from '@/lib/totp'
import { getClientIp, createAuditLog } from '@/lib/security'
import { adminLogger } from '@/lib/admin-logger'
import { getJwtSecret } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const JWT_SECRET = getJwtSecret()
    const body = await request.json()
    const { tempToken, code } = body

    if (!tempToken || !code || typeof code !== 'string') {
      return NextResponse.json({ error: 'Код подтверждения обязателен' }, { status: 400 })
    }

    let decoded: { userId: string; purpose: string }
    try {
      decoded = jwt.verify(tempToken, JWT_SECRET) as { userId: string; purpose: string }
      if (decoded.purpose !== '2fa_login' || !decoded.userId) {
        return NextResponse.json({ error: 'Недействительная сессия входа. Войдите заново.' }, { status: 401 })
      }
    } catch {
      return NextResponse.json({ error: 'Время сессии истекло. Войдите заново.' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    })

    if (!user || !user.twoFactorEnabled) {
      return NextResponse.json({ error: 'Пользователь не найден или 2FA не включен' }, { status: 400 })
    }

    if (user.isBanned) {
      const banReason = user.banReason?.trim()
      return NextResponse.json({
        error: banReason ? `Аккаунт заблокирован. Причина: ${banReason}` : 'Аккаунт заблокирован',
        banned: true,
        reason: banReason || null,
      }, { status: 403 })
    }

    const trimmedCode = code.trim()
    let isValid = false
    let usedBackupCode = false

    // 1. Сначала пробуем верификацию как 6-значный TOTP код
    if (/^\d{6}$/.test(trimmedCode) && user.twoFactorSecret) {
      isValid = verifyTOTP(user.twoFactorSecret, trimmedCode)
    }

    // 2. Если не подошёл или формат резервного кода (например XXXX-XXXX) — проверяем резервные коды
    if (!isValid && user.twoFactorBackupCodes) {
      const backupResult = verifyAndConsumeBackupCode(trimmedCode, user.twoFactorBackupCodes)
      if (backupResult.valid) {
        isValid = true
        usedBackupCode = true
        await prisma.user.update({
          where: { id: user.id },
          data: {
            twoFactorBackupCodes: backupResult.updatedJson,
          },
        })
      }
    }

    if (!isValid) {
      createAuditLog(request, 'LOGIN_2FA_FAILED', {
        userId: user.id,
        details: { reason: 'invalid_code' },
        success: false,
      })
      return NextResponse.json({ error: 'Неверный код 2FA или резервный код' }, { status: 400 })
    }

    // Создаем постоянный JWT токен авторизации
    const authToken = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    )

    createAuditLog(request, 'LOGIN_SUCCESS', {
      userId: user.id,
      details: { twoFactor: true, usedBackupCode },
      success: true,
    })

    const clientIp = getClientIp(request)
    const userAgent = request.headers.get('user-agent') || 'unknown'
    if (user.role === 'ADMIN') {
      await adminLogger.adminLogin(user.id, clientIp, userAgent)
    } else {
      await adminLogger.userLogin(user.id, clientIp, userAgent)
    }

    const response = NextResponse.json({
      success: true,
      usedBackupCode,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        balance: user.balance,
        role: user.role,
        pterodactylId: user.pterodactylId,
        emailVerified: user.emailVerified,
        twoFactorEnabled: user.twoFactorEnabled,
      },
    })

    response.cookies.set('auth-token', authToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    })

    return response
  } catch (error) {
    console.error('[2FA Verify Error]:', error)
    return NextResponse.json({ error: 'Ошибка верификации 2FA' }, { status: 500 })
  }
}
