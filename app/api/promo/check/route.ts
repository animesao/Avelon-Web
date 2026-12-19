import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getJwtSecret, isUserBanned } from "@/lib/auth"
import { checkRateLimit, rateLimitResponse, getClientIp } from "@/lib/security"
import jwt from "jsonwebtoken"

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request)
  const rateLimit = checkRateLimit(`check-promo:${clientIp}`, {
    maxRequests: 10,
    windowMs: 60 * 1000
  })

  if (!rateLimit.allowed) {
    return rateLimitResponse(rateLimit.resetAt)
  }

  try {
    const token = request.cookies.get("auth-token")?.value

    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 })
    }

    let userId: string
    try {
      const decoded = jwt.verify(token, getJwtSecret()) as { userId: string }
      userId = decoded.userId
    } catch {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 })
    }

    if (await isUserBanned(userId)) {
      return NextResponse.json({ error: "Аккаунт заблокирован" }, { status: 403 })
    }

    const body = await request.json()
    const { code, type, amount } = body

    if (!code) {
      return NextResponse.json({ error: "Введите промокод" }, { status: 400 })
    }

    const promo = await prisma.promoCode.findUnique({
      where: { code: code.toUpperCase() },
      include: {
        usages: {
          where: { userId },
        },
      },
    })

    if (!promo) {
      return NextResponse.json({ error: "Промокод не найден" }, { status: 404 })
    }

    if (!promo.isActive) {
      return NextResponse.json({ error: "Промокод неактивен" }, { status: 400 })
    }

    if (promo.expiresAt && new Date(promo.expiresAt) < new Date()) {
      return NextResponse.json({ error: "Промокод истёк" }, { status: 400 })
    }

    if (promo.maxUses && promo.usedCount >= promo.maxUses) {
      return NextResponse.json({ error: "Промокод исчерпан" }, { status: 400 })
    }

    if (promo.usages.length > 0) {
      return NextResponse.json({ error: "Вы уже использовали этот промокод" }, { status: 400 })
    }

    if (type === "balance" && promo.type !== "BALANCE") {
      return NextResponse.json({ error: "Этот промокод не для пополнения" }, { status: 400 })
    }

    if (type === "discount" && promo.type !== "DISCOUNT") {
      return NextResponse.json({ error: "Этот промокод не для скидки" }, { status: 400 })
    }

    if (promo.minAmount && amount < promo.minAmount) {
      return NextResponse.json({ error: `Минимальная сумма: ${promo.minAmount} ₽` }, { status: 400 })
    }

    let discount = 0
    let bonus = 0
    let message = ""

    if (promo.type === "BALANCE") {
      bonus = promo.value
      discount = promo.value
      message = `Бонус ${promo.value} ₽`
    } else if (promo.type === "DISCOUNT") {
      discount = Math.round(amount * (promo.value / 100))
      message = `Скидка ${promo.value}% (-${discount} ₽)`
    }

    return NextResponse.json({
      valid: true,
      type: promo.type,
      value: promo.value,
      discount,
      bonus,
      message,
      promoId: promo.id,
    })
  } catch (error) {
    console.error("Check promo error:", error)
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 })
  }
}
