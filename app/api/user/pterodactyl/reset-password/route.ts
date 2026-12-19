import { NextRequest, NextResponse } from "next/server"
import { getAuthUser } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { generatePterodactylPassword, encryptPassword } from "@/lib/pterodactyl-password"
import { findPterodactylUserByEmail, createPterodactylUser } from "@/lib/pterodactyl"
import { adminLogger } from "@/lib/admin-logger"

const PTERODACTYL_URL = process.env.PTERODACTYL_URL || "https://panel.ayeronode.pw"
const PTERODACTYL_API_KEY = process.env.PTERODACTYL_API_KEY

export async function POST(request: NextRequest) {
  let logUserId: string | undefined
  let logEmail = "unknown"
  let logPteroId: number | undefined

  try {
    const user = await getAuthUser(request)
    if (!user) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 })
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, pterodactylId: true, email: true, name: true }
    })

    if (!dbUser) {
      return NextResponse.json({ error: "Пользователь не найден" }, { status: 404 })
    }

    logUserId = dbUser.id
    logEmail = dbUser.email

    let pteroId = dbUser.pterodactylId

    // Если pterodactylId ещё не привязан в БД, попробуем найти или создать в панели
    if (!pteroId) {
      const existing = await findPterodactylUserByEmail(dbUser.email)
      if (existing) {
        pteroId = existing.id
        await prisma.user.update({
          where: { id: user.id },
          data: { pterodactylId: pteroId }
        })
      } else {
        const username = dbUser.email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '').slice(0, 16) || 'user'
        const initialPassword = generatePterodactylPassword()
        const created = await createPterodactylUser({
          email: dbUser.email,
          username: `${username}_${Date.now().toString().slice(-4)}`,
          firstName: dbUser.name || 'User',
          lastName: dbUser.id.slice(-4),
          password: initialPassword,
        })
        pteroId = created.id
        await prisma.user.update({
          where: { id: user.id },
          data: { 
            pterodactylId: pteroId,
            pterodactylPassword: encryptPassword(initialPassword)
          }
        })
      }
    }

    const newPassword = generatePterodactylPassword()
    logPteroId = pteroId

    // Обновляем пароль в Pterodactyl Panel через Application API
    const res = await fetch(`${PTERODACTYL_URL}/api/application/users/${pteroId}`, {
      method: "PATCH",
      headers: {
        "Authorization": `Bearer ${PTERODACTYL_API_KEY}`,
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        email: dbUser.email,
        username: dbUser.email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '').slice(0, 20) || 'user',
        first_name: dbUser.name || dbUser.email.split('@')[0],
        last_name: "User",
        password: newPassword
      })
    })

    if (!res.ok) {
      const errorText = await res.text()
      console.error("[Pterodactyl Reset Password] API Error:", errorText)
      await adminLogger.pterodactylActionFailed(logUserId, logEmail, "reset_password", `Pterodactyl API вернул ошибку ${res.status}`, {
        pterodactylId: pteroId,
        status: res.status,
      })
      return NextResponse.json({ error: "Ошибка смены пароля в панели" }, { status: 500 })
    }

    // Сохраняем новый пароль в базе данных биллинга
    await prisma.user.update({
      where: { id: user.id },
      data: { pterodactylPassword: encryptPassword(newPassword) }
    })

    await adminLogger.pterodactylPasswordReset(dbUser.id, dbUser.email, pteroId)

    // Отправляем пароль на email пользователя (если настроен SMTP)
    try {
      const { sendEmail } = await import("@/lib/email")
      await sendEmail({
        to: dbUser.email,
        subject: "Новый пароль от панели управления",
        html: `
          <h2>Сброс пароля</h2>
          <p>Ваш новый пароль от панели управления серверами AyeroNode:</p>
          <p style="font-size: 18px; font-weight: bold; background: #f0f0f0; padding: 10px; border-radius: 5px;">${newPassword}</p>
          <p>Панель: <a href="${PTERODACTYL_URL}">${PTERODACTYL_URL}</a></p>
          <p>Логин: ${dbUser.email}</p>
        `
      })
    } catch (emailError) {
      console.error("[Email] Error sending password:", emailError)
    }

    return NextResponse.json({ 
      success: true, 
      message: "Новый пароль успешно установлен!",
      password: newPassword
    })
  } catch (error) {
    console.error("[Pterodactyl Reset Password] Error:", error)
    await adminLogger.pterodactylActionFailed(logUserId, logEmail, "reset_password", error instanceof Error ? error.message : String(error), {
      pterodactylId: logPteroId,
    })
    return NextResponse.json({ error: "Внутренняя ошибка сервера" }, { status: 500 })
  }
}
