import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { requireAdminAuth } from "@/lib/auth-admin"
import { testTelegramNotification } from "@/lib/telegram"
import { sendCustomNotificationEmail } from "@/lib/email"

export const dynamic = "force-dynamic"
export const revalidate = 0

export async function GET(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const [notifications, settings, users] = await Promise.all([
      prisma.notification.findMany({
        include: {
          user: {
            select: { id: true, email: true, name: true },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.adminSettings.findMany({
        where: {
          key: {
            in: [
              "telegramBotToken",
              "telegramChatId",
              "telegramNotificationsEnabled",
              "discordWebhookUrl",
            ],
          },
        },
      }),
      prisma.user.findMany({
        select: { id: true, email: true, name: true },
        orderBy: { email: "asc" },
      }),
    ])

    const configMap = new Map(settings.map((s) => [s.key, s.value]))

    return NextResponse.json({
      notifications,
      users,
      config: {
        telegramBotToken: configMap.get("telegramBotToken") || "",
        telegramChatId: configMap.get("telegramChatId") || "",
        telegramNotificationsEnabled: configMap.get("telegramNotificationsEnabled") !== "false",
        discordWebhookUrl: configMap.get("discordWebhookUrl") || process.env.DISCORD_WEBHOOK_URL || "",
      },
    })
  } catch (error) {
    console.error("[Admin Notifications] Error:", error)
    return NextResponse.json({ error: "Failed to load notifications" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const body = await request.json()

    // 1. Проверка на сохранение внешних настроек (Telegram / Discord)
    if (body.action === "save_config") {
      const { telegramBotToken, telegramChatId, telegramNotificationsEnabled, discordWebhookUrl } = body

      const updates = [
        prisma.adminSettings.upsert({
          where: { key: "telegramBotToken" },
          create: { key: "telegramBotToken", value: telegramBotToken || "" },
          update: { value: telegramBotToken || "" },
        }),
        prisma.adminSettings.upsert({
          where: { key: "telegramChatId" },
          create: { key: "telegramChatId", value: telegramChatId || "" },
          update: { value: telegramChatId || "" },
        }),
        prisma.adminSettings.upsert({
          where: { key: "telegramNotificationsEnabled" },
          create: { key: "telegramNotificationsEnabled", value: String(telegramNotificationsEnabled) },
          update: { value: String(telegramNotificationsEnabled) },
        }),
        prisma.adminSettings.upsert({
          where: { key: "discordWebhookUrl" },
          create: { key: "discordWebhookUrl", value: discordWebhookUrl || "" },
          update: { value: discordWebhookUrl || "" },
        }),
      ]

      await Promise.all(updates)
      return NextResponse.json({ success: true, message: "Настройки уведомлений сохранены" })
    }

    // 2. Тестирование Telegram
    if (body.action === "test_telegram") {
      const { token, chatId } = body
      const result = await testTelegramNotification(token, chatId)
      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 400 })
      }
      return NextResponse.json({ success: true, message: "Тестовое сообщение успешно отправлено в Telegram!" })
    }

    // 3. Тестирование Discord
    if (body.action === "test_discord") {
      const { webhookUrl } = body
      if (!webhookUrl) {
        return NextResponse.json({ error: "Укажите Discord Webhook URL" }, { status: 400 })
      }
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          embeds: [
            {
              title: "🔔 Тестовое уведомление AyeroNode",
              description: "Интеграция с Discord Webhook успешно настроена и работает!",
              color: 0x3b82f6,
              timestamp: new Date().toISOString(),
            },
          ],
        }),
      })
      if (!res.ok) {
        return NextResponse.json({ error: "Ошибка отправки в Discord Webhook" }, { status: 400 })
      }
      return NextResponse.json({ success: true, message: "Тестовое сообщение успешно отправлено в Discord!" })
    }

    // 4. Создание системного уведомления на сайте (всем или конкретному пользователю)
    const {
      title,
      message,
      type = "INFO",
      targetType = "all", // "all" | "user"
      userId = null,
      sendEmail = false,
      showOnHome = true,
      showOnClient = true,
      showOnAdmin = false,
      linkText = null,
      linkUrl = null,
      dismissible = true,
      isActive = true,
      expiresAt = null,
    } = body

    if (!title?.trim() || !message?.trim()) {
      return NextResponse.json({ error: "Заголовок и текст сообщения обязательны" }, { status: 400 })
    }

    const cleanTitle = title.trim()
    const cleanMessage = message.trim()
    const cleanLinkText = linkText?.trim() || null
    const cleanLinkUrl = linkUrl?.trim() || null

    let targetUserId: string | null = null
    let targetUserEmail: string | null = null

    if (targetType === "user" && userId) {
      const targetUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true },
      })
      if (!targetUser) {
        return NextResponse.json({ error: "Выбранный пользователь не найден" }, { status: 404 })
      }
      targetUserId = targetUser.id
      targetUserEmail = targetUser.email
    }

    const notification = await prisma.notification.create({
      data: {
        userId: targetUserId,
        title: cleanTitle,
        message: cleanMessage,
        type,
        showOnHome: targetUserId ? false : Boolean(showOnHome), // Персональные уведомления не нужны на неавторизованной главной
        showOnClient: Boolean(showOnClient),
        showOnAdmin: Boolean(showOnAdmin),
        linkText: cleanLinkText,
        linkUrl: cleanLinkUrl,
        dismissible: Boolean(dismissible),
        isActive: Boolean(isActive),
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
      include: {
        user: {
          select: { id: true, email: true, name: true },
        },
      },
    })

    // Отправка на Email (почту)
    if (sendEmail) {
      if (targetUserEmail) {
        // Отправка конкретному пользователю
        sendCustomNotificationEmail(
          targetUserEmail,
          cleanTitle,
          cleanMessage,
          cleanLinkText || undefined,
          cleanLinkUrl || undefined
        ).catch((err) => console.error(`[Admin Notification] Failed to email ${targetUserEmail}:`, err))
      } else {
        // Отправка всем зарегистрированным пользователям
        ;(async () => {
          try {
            const allUsers = await prisma.user.findMany({
              select: { email: true },
            })
            console.log(`[Admin Notification] Sending email broadcast to ${allUsers.length} users...`)
            for (const u of allUsers) {
              await sendCustomNotificationEmail(
                u.email,
                cleanTitle,
                cleanMessage,
                cleanLinkText || undefined,
                cleanLinkUrl || undefined
              ).catch((e) => console.error(`[Email Broadcast] Error sending to ${u.email}:`, e))
            }
          } catch (e) {
            console.error("[Admin Notification] Broadcast email error:", e)
          }
        })()
      }
    }

    return NextResponse.json({
      success: true,
      notification,
      emailSent: Boolean(sendEmail),
      recipient: targetUserEmail ? targetUserEmail : "all",
    })
  } catch (error) {
    console.error("[Admin Notifications Create] Error:", error)
    return NextResponse.json({ error: "Ошибка при создании уведомления" }, { status: 500 })
  }
}
