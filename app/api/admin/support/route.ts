import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { verifyStaffAuth } from "@/lib/auth-admin"
import { sendSupportReplyEmail } from "@/lib/email"

// GET - получить все сообщения поддержки с фильтрацией и статистикой
export async function GET(request: NextRequest) {
  const admin = verifyStaffAuth(request)
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const search = searchParams.get("search")?.trim().toLowerCase()

    const where: any = {}

    if (status && status !== "ALL") {
      where.status = status
    }

    if (search) {
      where.OR = [
        { senderEmail: { contains: search } },
        { senderName: { contains: search } },
        { subject: { contains: search } },
        { message: { contains: search } },
      ]
    }

    const [messages, total, newCount, answeredCount, closedCount] = await Promise.all([
      prisma.supportMessage.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.supportMessage.count(),
      prisma.supportMessage.count({ where: { status: "NEW" } }),
      prisma.supportMessage.count({ where: { status: "ANSWERED" } }),
      prisma.supportMessage.count({ where: { status: "CLOSED" } }),
    ])

    return NextResponse.json({
      messages,
      stats: {
        total,
        newCount,
        answeredCount,
        closedCount,
      },
    })
  } catch (error) {
    console.error("[Admin Support API] Error loading messages:", error)
    return NextResponse.json({ error: "Ошибка загрузки сообщений" }, { status: 500 })
  }
}

// POST - ответить на сообщение или отправить новое письмо
export async function POST(request: NextRequest) {
  const admin = verifyStaffAuth(request)
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { action, id, replyText, toEmail, subject, message } = body

    // Режим ответа на существующее обращение
    if (action === "reply" || id) {
      if (!id || !replyText?.trim()) {
        return NextResponse.json({ error: "ID сообщения и текст ответа обязательны" }, { status: 400 })
      }

      const existingMessage = await prisma.supportMessage.findUnique({
        where: { id },
      })

      if (!existingMessage) {
        return NextResponse.json({ error: "Обращение не найдено" }, { status: 404 })
      }

      // Сохраняем ответ в базе — тикет должен обновиться даже при недоступном SMTP
      const updated = await prisma.supportMessage.update({
        where: { id },
        data: {
          reply: replyText.trim(),
          status: "ANSWERED",
          repliedAt: new Date(),
          repliedBy: admin.email || "support@ayeronode.pw",
        },
      })

      const linkedUserId = existingMessage.userId || (
        await prisma.user.findUnique({
          where: { email: existingMessage.senderEmail.toLowerCase() },
          select: { id: true },
        })
      )?.id

      if (linkedUserId) {
        try {
          await prisma.notification.create({
            data: {
              userId: linkedUserId,
              title: "Ответ поддержки",
              message: `Тикет «${existingMessage.subject}»: ${replyText.trim().slice(0, 240)}`,
              type: "INFO",
              linkText: "Открыть биллинг",
              linkUrl: "/client/billing",
            },
          })
        } catch (notificationError) {
          console.error("[Admin Support API] Notification error:", notificationError)
        }
      }

      // Пытаемся продублировать ответ на email
      const sent = await sendSupportReplyEmail(existingMessage.senderEmail, {
        subject: existingMessage.subject,
        replyText: replyText.trim(),
        senderName: existingMessage.senderName,
        originalMessage: existingMessage.message,
        ticketId: existingMessage.id,
      }).catch(() => false)

      return NextResponse.json({
        success: true,
        emailSent: sent,
        warning: sent ? null : "Ответ сохранён в тикете, но письмо на email отправить не удалось",
        message: updated,
      })
    }

    // Режим создания нового исходящего письма от поддержки
    if (action === "compose") {
      if (!toEmail?.trim() || !subject?.trim() || !message?.trim()) {
        return NextResponse.json({ error: "Все поля (email, тема, текст) обязательны" }, { status: 400 })
      }

      const sent = await sendSupportReplyEmail(toEmail.trim(), {
        subject: subject.trim(),
        replyText: message.trim(),
      })

      if (!sent) {
        return NextResponse.json({ error: "Ошибка отправки письма через SMTP" }, { status: 500 })
      }

      const created = await prisma.supportMessage.create({
        data: {
          senderEmail: toEmail.trim(),
          subject: subject.trim(),
          message: "(Исходящее письмо поддержки)",
          reply: message.trim(),
          status: "ANSWERED",
          source: "ADMIN",
          repliedAt: new Date(),
          repliedBy: admin.email || "support@ayeronode.pw",
        },
      })

      return NextResponse.json({
        success: true,
        message: created,
      })
    }

    return NextResponse.json({ error: "Неизвестное действие" }, { status: 400 })
  } catch (error) {
    console.error("[Admin Support API] Error sending reply:", error)
    return NextResponse.json({ error: "Ошибка обработки запроса" }, { status: 500 })
  }
}

// PATCH - обновить статус или удалить сообщение
export async function PATCH(request: NextRequest) {
  const admin = verifyStaffAuth(request)
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { id, status, action } = body

    if (!id) {
      return NextResponse.json({ error: "ID сообщения обязателен" }, { status: 400 })
    }

    if (action === "delete") {
      await prisma.supportMessage.delete({ where: { id } })
      return NextResponse.json({ success: true })
    }

    if (status) {
      const updated = await prisma.supportMessage.update({
        where: { id },
        data: { status },
      })
      return NextResponse.json({ success: true, message: updated })
    }

    return NextResponse.json({ error: "Не указано действие" }, { status: 400 })
  } catch (error) {
    console.error("[Admin Support API] Error updating status:", error)
    return NextResponse.json({ error: "Ошибка обновления статуса" }, { status: 500 })
  }
}
