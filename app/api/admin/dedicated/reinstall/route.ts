import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { prisma } from '@/lib/db'

// POST - отправить запрос на переустановку ОС дедика в Discord
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const { serverId, serverName, os, password } = body

    if (!serverId || !serverName || !os) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Проверяем, что сервер существует и принадлежит пользователю (или запрос от админа)
    const server = await prisma.dedicatedServer.findUnique({
      where: { id: serverId },
    })

    if (!server) {
      return NextResponse.json({ error: 'Server not found' }, { status: 404 })
    }

    if (server.userId !== user.id && user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    // Устанавливаем статус "Установка"
    await prisma.dedicatedServer.update({
      where: { id: serverId },
      data: { status: 'INSTALLING' },
    })

    const webhookUrl = process.env.DISCORD_WEBHOOK_URL
    
    // Если webhook настроен, отправляем уведомление
    if (webhookUrl) {
      const discordMessage = {
        embeds: [{
          title: '🔄 Запрос на переустановку ОС (Dedicated Server)',
          description: `Пользователь запросил переустановку операционной системы на выделенном сервере.`,
          color: 0xf59e0b, // Amber color
          fields: [
            { name: '👤 Пользователь', value: user.email, inline: true },
            { name: '📧 Email', value: user.email, inline: true },
            { name: '🆔 User ID', value: user.id, inline: true },
            { name: '🖥️ Сервер', value: String(serverName).slice(0, 50), inline: true },
            { name: '🔑 Server ID', value: serverId, inline: true },
            { name: '💿 Новая ОС', value: String(os).slice(0, 50), inline: true },
            { name: '🔐 Root пароль', value: password ? '[Указан пользователем]' : '[Не указан]', inline: false },
          ],
          footer: {
            text: 'AyeroNode Hosting • Dedicated Server Reinstall'
          },
          timestamp: new Date().toISOString(),
        }],
      }

      try {
        const response = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(discordMessage),
        })

        if (!response.ok) {
          console.error('[Discord Webhook] Failed:', response.status)
        }
      } catch (err) {
        console.error('[Discord Webhook] Error sending notification:', err)
      }
    } else {
      console.warn('[Dedicated Reinstall] DISCORD_WEBHOOK_URL not configured')
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[Dedicated Reinstall]', error)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
