import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { requireAdminAuth } from "@/lib/auth-admin"
import { testTelegramNotification } from "@/lib/telegram"

export const dynamic = "force-dynamic"
export const revalidate = 0

export async function GET(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const [notifications, settings] = await Promise.all([
      prisma.notification.findMany({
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
    ])

    const configMap = new Map(settings.map((s) => [s.key, s.value]))

    return NextResponse.json({
      notifications,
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

    // 4. Создание системного уведомления на сайте
    const {
      title,
      message,
      type = "INFO",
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

    const notification = await prisma.notification.create({
      data: {
        title: title.trim(),
        message: message.trim(),
        type,
        showOnHome: Boolean(showOnHome),
        showOnClient: Boolean(showOnClient),
        showOnAdmin: Boolean(showOnAdmin),
        linkText: linkText?.trim() || null,
        linkUrl: linkUrl?.trim() || null,
        dismissible: Boolean(dismissible),
        isActive: Boolean(isActive),
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
    })

    return NextResponse.json({ success: true, notification })
  } catch (error) {
    console.error("[Admin Notifications Create] Error:", error)
    return NextResponse.json({ error: "Ошибка при создании уведомления" }, { status: 500 })
  }
}
