import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { createPlategaPayment } from "@/lib/platega"
import { getJwtSecret, isUserBanned } from "@/lib/auth"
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
    const { amount, promoCode, paymentMethod = "sbp" } = body

    if (!amount || typeof amount !== "number" || amount < 10) {
      return NextResponse.json({ error: "Минимальная сумма пополнения: 10 ₽" }, { status: 400 })
    }

    // Лимит эквайринга Platega: максимум 100 000 ₽ на 1 транзакцию
    if (amount > 100000) {
      return NextResponse.json({ 
        error: "Максимальная сумма разового пополнения — 100 000 ₽" 
      }, { status: 400 })
    }

    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      return NextResponse.json({ error: "Пользователь не найден" }, { status: 404 })
    }

    if (!user.email) {
      return NextResponse.json({ 
        error: "Для оплаты через Platega в профиле обязательно должен быть указан Email" 
      }, { status: 400 })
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

    const orderId = `plt_${userId.slice(-6)}_${Date.now()}_${promoId || "none"}`

    let pm: "sbp" | "card" | "crypto" | undefined = undefined
    if (paymentMethod === "sbp") pm = "sbp"
    else if (paymentMethod === "card") pm = "card"
    else if (paymentMethod === "crypto") pm = "crypto"

    const payment = await createPlategaPayment({
      amount,
      orderId,
      email: user.email,
      userId: user.id,
      paymentMethod: pm,
      description: `Пополнение счёта AyeroNode: ${orderId}`,
    })

    // Сохраняем транзакцию в БД
    await prisma.transaction.create({
      data: {
        userId,
        type: "DEPOSIT",
        amount: 0,
        description: `Platega (${pm ? pm.toUpperCase() : "Online"}): ${orderId}`,
        status: "PENDING",
        externalId: orderId,
      },
    })

    return NextResponse.json({
      paymentUrl: payment.paymentUrl,
      orderId: payment.orderId,
      bonus,
    })
  } catch (error) {
    console.error("Platega create error:", error)
    return NextResponse.json({ error: "Ошибка при создании платежа Platega" }, { status: 500 })
  }
}
