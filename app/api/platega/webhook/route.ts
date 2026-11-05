import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { verifyPlategaWebhook } from "@/lib/platega"
import { sendDiscordLog } from "@/lib/discord"

export async function POST(request: NextRequest) {
  try {
    let body: any
    try {
      body = await request.json()
    } catch {
      const formData = await request.formData()
      body = Object.fromEntries(formData.entries())
    }

    console.log("[Platega Webhook] Received:", body)

    const orderId = body.orderId || body.order_id || body.custom_id
    const amount = parseFloat(body.amount || body.sum || 0)
    const status = (body.status || "").toUpperCase()
    const signature = body.signature || body.sign

    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId" }, { status: 400 })
    }

    const isValid = verifyPlategaWebhook({
      orderId,
      amount,
      status,
      signature,
    })

    if (!isValid) {
      console.error("[Platega Webhook] Invalid signature for order:", orderId)
      return NextResponse.json({ error: "Invalid signature" }, { status: 403 })
    }

    // Если статус не успешный (например REJECTED/EXPIRED)
    if (status !== "PAID" && status !== "SUCCESS" && status !== "COMPLETED") {
      return NextResponse.json({ message: "Status acknowledged", status })
    }

    // orderId формат: plt_userIdShort_timestamp_promoId
    const parts = orderId.split("_")
    const promoId = parts.length >= 4 ? parts[3] : null

    // Находим транзакцию в БД
    const existingTx = await prisma.transaction.findFirst({
      where: { externalId: orderId },
      include: { user: true },
    })

    if (!existingTx) {
      console.error("[Platega Webhook] Transaction not found:", orderId)
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 })
    }

    if (existingTx.status === "COMPLETED") {
      return NextResponse.json({ message: "Already processed" })
    }

    const userId = existingTx.userId
    const user = existingTx.user

    let bonus = 0
    let promoToApply: { id: string } | null = null

    if (promoId && promoId !== "none") {
      const promo = await prisma.promoCode.findUnique({
        where: { id: promoId },
        include: { usages: { where: { userId } } },
      })

      if (promo && promo.isActive && promo.usages.length === 0) {
        if (promo.type === "BALANCE") {
          bonus = promo.value
        } else if (promo.type === "DISCOUNT") {
          bonus = Math.round(amount * (promo.value / 100))
        }
        promoToApply = promo
      }
    }

    const totalCredit = amount + bonus

    // Транзакция в БД: зачисление на баланс
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { balance: { increment: totalCredit } },
      })

      await tx.transaction.update({
        where: { id: existingTx.id },
        data: {
          amount: totalCredit,
          status: "COMPLETED",
          description: `Пополнение через Platega: +${totalCredit} ₽${bonus > 0 ? ` (включая бонус +${bonus} ₽)` : ""}`,
        },
      })

      if (promoToApply) {
        await tx.promoCodeUsage.create({
          data: {
            promoCodeId: promoToApply.id,
            userId,
          },
        })
      }
    })

    // Уведомление в Discord
    try {
      await sendDiscordLog({
        title: "💳 Успешное пополнение баланса (Platega)",
        description: `Пользователь **${user.email}** пополнил баланс на **${totalCredit} ₽** через Platega`,
        color: 0x10b981,
        fields: [
          { name: "Сумма пополнения", value: `${amount} ₽`, inline: true },
          { name: "Бонус", value: `${bonus} ₽`, inline: true },
          { name: "Заказ", value: orderId, inline: true },
          { name: "Новый баланс", value: `${user.balance + totalCredit} ₽`, inline: true },
        ],
      })
    } catch {}

    return NextResponse.json({ status: "ok" })
  } catch (error) {
    console.error("[Platega Webhook] Processing error:", error)
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}
