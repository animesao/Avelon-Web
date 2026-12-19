import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { checkRateLimit, rateLimitResponse, getClientIp } from "@/lib/security"

// POST - входящее обращение на support@ayeronode.pw
export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request)
  const rateLimit = checkRateLimit(`support-incoming:${clientIp}`, {
    maxRequests: 5,
    windowMs: 10 * 60 * 1000 // 5 запросов в 10 минут
  })

  if (!rateLimit.allowed) {
    return rateLimitResponse(rateLimit.resetAt)
  }

  try {
    const body = await request.json()

    // Поддерживаем разные форматы входных данных (от веб-формы, Cloudflare Email Worker, Mailgun и т.д.)
    const senderEmail = (
      body.from ||
      body.senderEmail ||
      body.sender ||
      body.email ||
      body["from-email"]
    )?.toString().trim().toLowerCase().slice(0, 128)

    const senderName = (
      body.name ||
      body.senderName ||
      body["from-name"]
    )?.toString().trim().slice(0, 100) || null

    const subject = (
      body.subject ||
      body.title ||
      "Обращение в поддержку"
    )?.toString().trim().slice(0, 200)

    const rawMessage = (
      body.message ||
      body.text ||
      body.body ||
      body.content ||
      body["body-plain"] ||
      body.html
    )?.toString().trim()

    const message = rawMessage ? rawMessage.slice(0, 10000) : ""

    const source = (body.source || (body.isEmail ? "EMAIL" : "SITE_FORM")).toString().slice(0, 20)

    if (!senderEmail || !senderEmail.includes("@") || senderEmail.length < 5) {
      return NextResponse.json({ error: "Укажите корректный Email отправителя" }, { status: 400 })
    }

    if (!message || message.length < 2) {
      return NextResponse.json({ error: "Текст обращения не может быть пустым" }, { status: 400 })
    }

    // Привязываем обращение к аккаунту, если email совпадает с клиентским
    const linkedUser = await prisma.user.findUnique({
      where: { email: senderEmail },
      select: { id: true },
    })

    const created = await prisma.supportMessage.create({
      data: {
        userId: linkedUser?.id || null,
        senderEmail,
        senderName,
        subject,
        message,
        status: "NEW",
        source,
      },
    })

    console.log(`[Support Incoming] New inquiry received from ${senderEmail} (Subject: ${subject}, ID: ${created.id})`)

    return NextResponse.json({
      success: true,
      id: created.id,
      message: "Ваше обращение принято службой поддержки AyeroNode. Ответ поступит на указанный email.",
    })
  } catch (error) {
    console.error("[Support Incoming Error]:", error)
    return NextResponse.json({ error: "Ошибка приёма сообщения" }, { status: 500 })
  }
}
