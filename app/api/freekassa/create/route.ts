import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { createFreeKassaPayment } from "@/lib/freekassa"
import { getJwtSecret, isUserBanned } from "@/lib/auth"
import { isSmtpConfigured } from "@/lib/email"
import jwt from "jsonwebtoken"

export async function POST(request: NextRequest) {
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
    const { amount, promoCode, methodId } = body

    if (!amount || typeof amount !== "number" || amount < 10) {
      return NextResponse.json({ error: "Минимальная сумма: 10 ₽" }, { status: 400 })
    }

    if (amount > 100000) {
      return NextResponse.json({ error: "Максимальная сумма: 100 000 ₽" }, { status: 400 })
    }

    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      return NextResponse.json({ error: "Пользователь не найден" }, { status: 404 })
    }

    // Если SMTP настроен и email не верифицирован — просим подтвердить
    const smtpConfigured = await isSmtpConfigured()
    if (smtpConfigured && !user.emailVerified) {
      return NextResponse.json({ 
        error: "Для пополнения баланса необходимо подтвердить email. Проверьте почту или обратитесь в поддержку.",
        needsVerification: true
      }, { status: 403 })
    }

    let bonus = 0
    let promoId: string | null = null

    if (promoCode) {
      const promo = await prisma.promoCode.findUnique({
        where: { code: promoCode.toUpperCase() },
        include: {
          usages: { where: { userId } },
        },
      })

      if (
        promo &&
        promo.isActive &&
        (!promo.expiresAt || new Date(promo.expiresAt) > new Date()) &&
        (!promo.maxUses || promo.usedCount < promo.maxUses) &&
        (!promo.minAmount || amount >= promo.minAmount) &&
        promo.usages.length === 0
      ) {
        if (promo.type === "BALANCE") {
          bonus = promo.value
        } else if (promo.type === "DISCOUNT") {
          bonus = Math.round(amount * (promo.value / 100))
        }
        promoId = promo.id
      }
    }

    const orderId = `${userId}_${Date.now()}_${promoId || "none"}`

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || 
               request.headers.get("x-real-ip") || 
               "127.0.0.1"

    const payment = await createFreeKassaPayment({
      amount,
      orderId,
      email: user.email,
      ip,
      methodId: methodId ? Number(methodId) : 44,
    })

    await prisma.transaction.create({
      data: {
        userId,
        type: "DEPOSIT",
        amount: 0,
        description: `KASSA платёж: ${orderId}`,
        status: "PENDING",
        externalId: orderId,
      },
    })

    return NextResponse.json({
      paymentUrl: payment.url,
      orderId: payment.orderId,
      bonus,
    })
  } catch (error: any) {
    console.error("FreeKassa create error:", error)
    return NextResponse.json({ error: error?.message || "Ошибка при создании платежа" }, { status: 500 })
  }
}
