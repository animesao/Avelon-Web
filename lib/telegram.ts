import { prisma } from "@/lib/db"

export async function getTelegramConfig() {
  try {
    const settings = await prisma.adminSettings.findMany({
      where: {
        key: {
          in: ["telegramBotToken", "telegramChatId", "telegramNotificationsEnabled"],
        },
      },
    })

    const map = new Map(settings.map((s) => [s.key, s.value]))
    const token = map.get("telegramBotToken") || process.env.TELEGRAM_BOT_TOKEN || ""
    const chatId = map.get("telegramChatId") || process.env.TELEGRAM_CHAT_ID || ""
    const enabled = map.get("telegramNotificationsEnabled") !== "false"

    return { token, chatId, enabled: enabled && Boolean(token && chatId) }
  } catch (error) {
    console.error("[Telegram] Error fetching settings:", error)
    return { token: "", chatId: "", enabled: false }
  }
}

export async function sendTelegramNotification(text: string): Promise<boolean> {
  try {
    const config = await getTelegramConfig()
    if (!config.enabled || !config.token || !config.chatId) {
      return false
    }

    const res = await fetch(`https://api.telegram.org/bot${config.token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: config.chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    })

    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      console.error("[Telegram] API error:", data)
      return false
    }

    return true
  } catch (error) {
    console.error("[Telegram] Send error:", error)
    return false
  }
}

export async function testTelegramNotification(token: string, chatId: string): Promise<{ success: boolean; error?: string }> {
  try {
    if (!token || !chatId) {
      return { success: false, error: "Укажите токен бота и Chat ID" }
    }

    const text = `🔔 <b>Тестовое уведомление AyeroNode</b>\n\nБот успешно подключён к вашей панели управления!\nВремя: ${new Date().toLocaleString("ru-RU")}`

    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
      }),
    })

    const data = await res.json().catch(() => ({}))

    if (!res.ok || !data.ok) {
      return { success: false, error: data.description || "Ошибка отправки в Telegram" }
    }

    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message || "Ошибка подключения к Telegram" }
  }
}
