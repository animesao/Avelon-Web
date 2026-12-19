import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getAuthUser } from "@/lib/auth"
import { checkRateLimit, rateLimitResponse } from "@/lib/security"

// GET - тикеты текущего клиента
export async function GET(request: NextRequest) {
  const user = await getAuthUser(request)
  if (!user || user.id === "public") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const tickets = await prisma.supportMessage.findMany({
      where: {
        OR: [
          { userId: user.id },
          { senderEmail: user.email.toLowerCase() },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        subject: true,
        message: true,
        reply: true,
        status: true,
        source: true,
        repliedAt: true,
        repliedBy: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    return NextResponse.json({ tickets })
  } catch (error) {
    console.error("[User Tickets API] GET error:", error)
    return NextResponse.json({ error: "Не удалось загрузить тикеты" }, { status: 500 })
  }
}

// POST - создать тикет из биллинга
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request)
  if (!user || user.id === "public") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const rateLimit = checkRateLimit(`user-tickets:${user.id}`, {
    maxRequests: 5,
    windowMs: 10 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return rateLimitResponse(rateLimit.resetAt)
  }

  try {
    const body = await request.json()
    const subject = String(body.subject || "").trim().slice(0, 200)
    const message = String(body.message || "").trim().slice(0, 10000)

    if (subject.length < 3) {
      return NextResponse.json({ error: "Укажите тему тикета (минимум 3 символа)" }, { status: 400 })
    }
    if (message.length < 5) {
      return NextResponse.json({ error: "Опишите проблему (минимум 5 символов)" }, { status: 400 })
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { name: true, email: true },
    })
    if (!dbUser) {
      return NextResponse.json({ error: "Пользователь не найден" }, { status: 404 })
    }

    const ticket = await prisma.supportMessage.create({
      data: {
        userId: user.id,
        senderEmail: dbUser.email.toLowerCase(),
        senderName: dbUser.name || null,
        subject,
        message,
        status: "NEW",
        source: "SITE_FORM",
      },
      select: {
        id: true,
        subject: true,
        message: true,
        reply: true,
        status: true,
        source: true,
        repliedAt: true,
        repliedBy: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    return NextResponse.json({ success: true, ticket })
  } catch (error) {
    console.error("[User Tickets API] POST error:", error)
    return NextResponse.json({ error: "Не удалось создать тикет" }, { status: 500 })
  }
}
