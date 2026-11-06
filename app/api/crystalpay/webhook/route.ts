import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { CrystalPayWebhookPayload, verifyWebhookSignature } from "@/lib/crystalpay"
import { sendDiscordLog } from "@/lib/discord"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as CrystalPayWebhookPayload

    console.log("[CrystalPay Webhook] Received:", body)

    const { id, order_id, amount, state, extra, signature } = body

    if (!id || !order_id || !amount || !state || !signature) {
      console.error("[CrystalPay Webhook] Missing required fields")
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 })
    }

    if (!verifyWebhookSignature(body)) {
      console.error("[CrystalPay Webhook] Invalid signature")
      return NextResponse.json({ error: "Invalid signature" }, { status: 403 })
    }

    // Извлекаем userId из order_id или extra
    const orderId = extra || order_id
    const [userId, timestamp, promoId] = orderId.split("_")

    if (!userId) {
      console.error("[CrystalPay Webhook] Missing userId in order_id")
      return NextResponse.json({ error: "Invalid order_id" }, { status: 400 })
    }

    // Обрабатываем успешный платёж
    if (state === "payed") {
      const paymentAmount = parseFloat(amount)

      const user = await prisma.user.findUnique({ where: { id: userId } })
      if (!user) {
        console.error("[CrystalPay Webhook] User not found:", userId)
        return NextResponse.json({ error: "User not found" }, { status: 404 })
      }

      let bonus = 0
      let promoToApply: { id: string } | null = null

      // Проверяем промокод если есть
      if (promoId && promoId !== "none") {
        const promo = await prisma.promoCode.findUnique({
          where: { id: promoId },
          include: { usages: { where: { userId } } },
        })

        if (
          promo &&
          promo.isActive &&
          (!promo.expiresAt || new Date(promo.expiresAt) > new Date()) &&
          (!promo.maxUses || promo.usedCount < promo.maxUses) &&
          (!promo.minAmount || paymentAmount >= promo.minAmount) &&
          promo.usages.length === 0
        ) {
          if (promo.type === "BALANCE") {
            bonus = promo.value
          } else if (promo.type === "DISCOUNT") {
            bonus = Math.round(paymentAmount * (promo.value / 100))
          }
          promoToApply = { id: promo.id }
        }
      }

      const totalAmount = paymentAmount + bonus

      // Атомарный захват статуса транзакции (защита от race condition и повторного начисления)
      const claim = await prisma.transaction.updateMany({
        where: {
          externalId: id,
          status: { not: "COMPLETED" },
        },
        data: {
          amount: totalAmount,
          status: "COMPLETED",
          description: `CrystalPay платёж: ${id}${bonus > 0 ? ` (бонус: +${bonus} ₽)` : ""}`,
        },
      })

      if (claim.count === 0) {
        console.log("[CrystalPay Webhook] Transaction already processed:", id)
        return NextResponse.json({ success: true, message: "Already processed" })
      }

      // Только выигравший запрос начисляет баланс и фиксирует промокод в транзакции
      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: userId },
          data: { balance: { increment: totalAmount } },
        })

        if (promoToApply) {
          await tx.promoUsage.create({
            data: { promoId: promoToApply.id, userId },
          })
          await tx.promoCode.update({
            where: { id: promoToApply.id },
            data: { usedCount: { increment: 1 } },
          })
        }
      })

      console.log(`[CrystalPay Webhook] Payment processed successfully for user ${userId}, amount: ${totalAmount}`)

      // Отправляем лог в Discord
      await sendDiscordLog({
        type: 'DEPOSIT',
        userId,
        userEmail: user.email,
        amount: totalAmount,
        method: 'CrystalPay',
        description: bonus > 0 ? `Бонус: +${bonus} ₽` : undefined,
      })

      return NextResponse.json({ success: true })
    }

    // Обрабатываем отменённый платёж
    if (state === "canceled") {
      await prisma.transaction.updateMany({
        where: { externalId: id },
        data: {
          status: "FAILED",
          description: "Платёж отменён",
        },
      })

      console.log(`[CrystalPay Webhook] Payment canceled: ${id}`)
      return NextResponse.json({ success: true })
    }

    // Для других статусов просто возвращаем успех
    console.log(`[CrystalPay Webhook] Payment state: ${state}`)
    return NextResponse.json({ success: true })

  } catch (error) {
    console.error("[CrystalPay Webhook] Error:", error)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}
