import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

// POST - входящее обращение на support@ayeronode.pw
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Поддерживаем разные форматы входных данных (от веб-формы, Cloudflare Email Worker, Mailgun и т.д.)
    const senderEmail = (
      body.from ||
      body.senderEmail ||
      body.sender ||
      body.email ||
      body["from-email"]
    )?.toString().trim().toLowerCase()

    const senderName = (
      body.name ||
      body.senderName ||
      body["from-name"]
    )?.toString().trim() || null

    const subject = (
      body.subject ||
      body.title ||
      "Обращение в поддержку"
    )?.toString().trim()

    const message = (
      body.message ||
      body.text ||
      body.body ||
      body.content ||
      body["body-plain"] ||
      body.html
    )?.toString().trim()

    const source = body.source || (body.isEmail ? "EMAIL" : "SITE_FORM")

    if (!senderEmail || !senderEmail.includes("@")) {
      return NextResponse.json({ error: "Укажите корректный Email отправителя" }, { status: 400 })
    }

    if (!message) {
      return NextResponse.json({ error: "Текст обращения не может быть пустым" }, { status: 400 })
    }

    const created = await prisma.supportMessage.create({
      data: {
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
