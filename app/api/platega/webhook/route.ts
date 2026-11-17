import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { verifyPlategaWebhook, verifyPlategaWebhookHeaders } from "@/lib/platega"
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

    console.log("[Platega Webhook] Received:", JSON.stringify(body))

    const orderId = body.payload || body.orderId || body.order_id || body.custom_id
    const amount = parseFloat(body.amount ?? body.paymentDetails?.amount ?? body.sum ?? 0)
    const status = (body.status || "").toUpperCase()
    const signature = body.signature || body.sign

    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId/payload" }, { status: 400 })
    }

    const headersValid = verifyPlategaWebhookHeaders(request.headers)
    const signValid = verifyPlategaWebhook({
      orderId,
      amount,
      status,
      signature,
    })

    if (!headersValid && !signValid) {
      console.error("[Platega Webhook] Authentication failed for order:", orderId)
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    // Если статус не успешный (например REJECTED/EXPIRED/PENDING/CANCELED)
    const isSuccessful =
      status === "CONFIRMED" ||
      status === "PAID" ||
      status === "SUCCESS" ||
      status === "COMPLETED"

    if (!isSuccessful) {
      console.log(`[Platega Webhook] Order ${orderId} status acknowledged: ${status}`)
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
        promoToApply = promo
      }
    }

    const totalCredit = amount + bonus
    const txDescription = `Пополнение через Platega: +${totalCredit} ₽${bonus > 0 ? ` (включая бонус +${bonus} ₽)` : ""}`

    // Атомарный захват существующей транзакции (защита от race condition)
    const claim = await prisma.transaction.updateMany({
      where: {
        externalId: orderId,
        status: { not: "COMPLETED" },
      },
      data: {
        amount: totalCredit,
        status: "COMPLETED",
        description: txDescription,
      },
    })

    if (claim.count === 0) {
      console.log("[Platega Webhook] Transaction already processed:", orderId)
      return NextResponse.json({ message: "Already processed" })
    }

    // Только выигравший запрос начисляет баланс и фиксирует промокод
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { balance: { increment: totalCredit } },
      })

      if (promoToApply) {
        await tx.promoUsage.create({
          data: {
            promoId: promoToApply.id,
            userId,
          },
        })
        await tx.promoCode.update({
          where: { id: promoToApply.id },
          data: { usedCount: { increment: 1 } },
        })
      }
    })

    // Уведомление в Discord
    try {
      await sendDiscordLog({
        type: 'DEPOSIT',
        userId,
        userEmail: user.email,
        amount: totalCredit,
        method: 'Platega',
        description: bonus > 0 ? `Бонус: +${bonus} ₽, Заказ: ${orderId}` : `Заказ: ${orderId}`,
      })
    } catch {}

    return NextResponse.json({ status: "ok" })
  } catch (error) {
    console.error("[Platega Webhook] Processing error:", error)
    return NextResponse.json({ error: "Internal error" }, { status: 500 })
  }
}
