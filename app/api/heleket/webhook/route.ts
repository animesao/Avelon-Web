import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { HeleketWebhookPayload, verifyWebhookSign } from "@/lib/heleket"
import { sendDiscordLog } from "@/lib/discord"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as HeleketWebhookPayload

    const { uuid, order_id, amount, currency, status, is_final, sign } = body

    console.log("[Heleket Webhook] Received:", { uuid, order_id, amount, currency, status, is_final })

    if (!uuid || !order_id || !status || !sign) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 })
    }

    if (!verifyWebhookSign(body)) {
      console.error("[Heleket Webhook] Invalid signature")
      return NextResponse.json({ error: "Hash Verification Failure" }, { status: 403 })
    }

    const orderIdClean = order_id.replace(/^whmcs(?:_upd)?_/, "")
    const [userId, timestamp, promoId] = orderIdClean.split("_")

    if (!userId) {
      console.error("[Heleket Webhook] Missing userId in order_id")
      return NextResponse.json({ error: "Invalid order_id" }, { status: 400 })
    }

    const isPaid = is_final && (status === "paid" || status === "paid_over" || status === "wrong_amount")

    if (isPaid) {
      const paymentAmount = parseFloat(amount)

      const user = await prisma.user.findUnique({ where: { id: userId } })
      if (!user) {
        console.error("[Heleket Webhook] User not found:", userId)
        return NextResponse.json({ error: "User not found" }, { status: 404 })
      }

      let bonus = 0
      let promoToApply: { id: string } | null = null

      const rubAmount = Math.round(paymentAmount * 90)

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
          (!promo.minAmount || rubAmount >= promo.minAmount) &&
          promo.usages.length === 0
        ) {
          if (promo.type === "BALANCE") {
            bonus = promo.value
          } else if (promo.type === "DISCOUNT") {
            bonus = Math.round(rubAmount * (promo.value / 100))
          }
          promoToApply = { id: promo.id }
        }
      }

      const totalAmount = rubAmount + bonus
      const txDescription = bonus > 0
        ? `Heleket: ${paymentAmount} ${currency} (${rubAmount} ₽) + бонус ${bonus} ₽`
        : `Heleket: ${paymentAmount} ${currency} (${rubAmount} ₽)`

      // Атомарный захват существующей транзакции
      const claim = await prisma.transaction.updateMany({
        where: {
          externalId: uuid,
          status: { not: "COMPLETED" },
        },
        data: {
          amount: totalAmount,
          status: "COMPLETED",
          description: txDescription,
        },
      })

      if (claim.count === 0) {
        console.log("[Heleket Webhook] Transaction already processed:", uuid)
        return NextResponse.json({ success: true, message: "Already processed" })
      }

      // Только выигравший запрос начисляет баланс и фиксирует промокод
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

      console.log(`[Heleket Webhook] Payment succeeded: ${uuid}, user: ${userId}, amount: ${totalAmount} ₽`)
      
      // Отправляем лог в Discord
      await sendDiscordLog({
        type: 'DEPOSIT',
        userId,
        userEmail: user.email,
        amount: totalAmount,
        method: 'Heleket (Crypto)',
        description: bonus > 0 ? `Бонус: +${bonus} ₽` : undefined,
      })
    }

    if (status === "fail" || status === "cancel" || status === "system_fail") {
      await prisma.transaction.updateMany({
        where: { externalId: uuid },
        data: {
          status: "FAILED",
          description: "Платёж отменён",
        },
      })

      console.log(`[Heleket Webhook] Payment failed: ${uuid}, status: ${status}`)
    }

    if (status === "refund_paid") {
      await prisma.transaction.updateMany({
        where: { externalId: uuid },
        data: {
          status: "FAILED",
          description: "Платёж возвращён",
        },
      })

      console.log(`[Heleket Webhook] Payment refunded: ${uuid}`)
    }

    return new NextResponse("OK", { status: 200 })
  } catch (error) {
    console.error("[Heleket Webhook] Error:", error)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}
