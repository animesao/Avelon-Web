import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { validateYooMoneyNotification, YooMoneyWebhookPayload } from "@/lib/yoomoney"
import { sendDiscordLog } from "@/lib/discord"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const data: YooMoneyWebhookPayload = {}
    
    for (const [key, value] of formData.entries()) {
      data[key as keyof YooMoneyWebhookPayload] = value.toString()
    }

    console.log("[YooMoney] Webhook received:", data)

    if (!validateYooMoneyNotification(data)) {
      console.error("[YooMoney] Invalid notification signature")
      return NextResponse.json({ error: "Invalid signature" }, { status: 403 })
    }

    // Защита от мошенничества: код протекции и непринятые переводы
    if (data.codepro === "true") {
      console.error("[YooMoney] Rejected payment with protection code (codepro=true)")
      return NextResponse.json({ error: "Protected payments not supported" }, { status: 400 })
    }

    if (data.unaccepted === "true") {
      console.error("[YooMoney] Rejected unaccepted payment (unaccepted=true)")
      return NextResponse.json({ error: "Unaccepted payment" }, { status: 400 })
    }

    const { label, amount } = data
    if (!label || !amount) {
      console.error("[YooMoney] Missing required fields")
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const amountNum = parseFloat(amount)
    if (isNaN(amountNum) || amountNum <= 0) {
      console.error("[YooMoney] Invalid amount value:", amount)
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 })
    }

    const orderParts = label.split("_")
    if (orderParts.length < 2) {
      console.error("[YooMoney] Invalid order format")
      return NextResponse.json({ error: "Invalid order format" }, { status: 400 })
    }

    const userId = orderParts[0]
    const promoId = orderParts[2] !== "none" ? orderParts[2] : null

    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      console.error("[YooMoney] User not found:", userId)
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    let bonus = 0
    let promoToApply: { id: string } | null = null
    
    if (promoId) {
      const promo = await prisma.promoCode.findUnique({
        where: { id: promoId },
        include: { usages: { where: { userId } } }
      })

      if (
        promo &&
        promo.isActive &&
        (!promo.expiresAt || new Date(promo.expiresAt) > new Date()) &&
        (!promo.maxUses || promo.usedCount < promo.maxUses) &&
        (!promo.minAmount || amountNum >= promo.minAmount) &&
        promo.usages.length === 0
      ) {
        if (promo.type === "BALANCE") {
          bonus = promo.value
        } else if (promo.type === "DISCOUNT") {
          bonus = Math.round(amountNum * (promo.value / 100))
        }
        promoToApply = { id: promo.id }
      }
    }

    const totalAmount = amountNum + bonus
    const txDescription = `YooMoney платёж: ${label}${bonus > 0 ? ` (бонус: +${bonus} ₽)` : ""}`

    // Атомарный захват существующей транзакции
    const claim = await prisma.transaction.updateMany({
      where: { externalId: label, status: { not: "COMPLETED" } },
      data: {
        amount: totalAmount,
        status: "COMPLETED",
        description: txDescription,
      }
    })

    if (claim.count === 0) {
      console.log("[YooMoney] Transaction already processed:", label)
      return NextResponse.json({ status: "success" }, { status: 200 })
    }

    // Только выигравший запрос начисляет баланс и фиксирует промокод
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { balance: { increment: totalAmount } }
      })

      if (promoToApply) {
        await tx.promoUsage.create({
          data: { userId, promoId: promoToApply.id }
        })
        await tx.promoCode.update({
          where: { id: promoToApply.id },
          data: { usedCount: { increment: 1 } },
        })
      }
    })

    console.log(`[YooMoney] Payment processed successfully for user ${userId}, amount: ${totalAmount}`)
    
    // Отправляем лог в Discord
    await sendDiscordLog({
      type: 'DEPOSIT',
      userId,
      userEmail: user.email,
      amount: totalAmount,
      method: 'YooMoney',
      description: bonus > 0 ? `Бонус: +${bonus} ₽` : undefined,
    })
    
    return NextResponse.json({ status: "success" }, { status: 200 })
  } catch (error) {
    console.error("[YooMoney] Webhook error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}