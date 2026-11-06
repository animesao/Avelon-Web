import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { validatePassword } from '@/lib/security'
import { encryptPassword } from '@/lib/pterodactyl-password'
import { updatePterodactylUserPassword } from '@/lib/pterodactyl'
import bcrypt from 'bcryptjs'

export async function PATCH(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request)
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { currentPassword, newPassword } = body

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: 'Текущий и новый пароль обязательны' }, { status: 400 })
    }

    const passwordValidation = validatePassword(newPassword)
    if (!passwordValidation.valid) {
      return NextResponse.json({ error: passwordValidation.errors.join(', ') }, { status: 400 })
    }

    const user = await prisma.user.findUnique({ 
      where: { id: authUser.id },
      select: { id: true, password: true, pterodactylId: true }
    })

    if (!user) {
      return NextResponse.json({ error: 'Пользователь не найден' }, { status: 404 })
    }

    const isValid = await bcrypt.compare(currentPassword, user.password)
    if (!isValid) {
      return NextResponse.json({ error: 'Неверный текущий пароль' }, { status: 400 })
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12)

    await prisma.user.update({
      where: { id: user.id },
      data: { 
        password: hashedPassword,
        pterodactylPassword: encryptPassword(newPassword),
      },
    })

    // Синхронизируем пароль с Pterodactyl
    if (user.pterodactylId) {
      try {
        await updatePterodactylUserPassword(user.pterodactylId, newPassword)
      } catch (pteroErr) {
        console.error('[User Password] Failed to sync password to Pterodactyl:', pteroErr)
      }
    }

    return NextResponse.json({ success: true, message: 'Пароль успешно изменён' })
  } catch (error) {
    console.error('Change password error:', error)
    return NextResponse.json({ error: 'Ошибка смены пароля' }, { status: 500 })
  }
}
