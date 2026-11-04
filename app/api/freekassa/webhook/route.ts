import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { verifyFreeKassaWebhook } from "@/lib/freekassa"
import { sendDiscordLog } from "@/lib/discord"

async function handleWebhook(data: {
  merchantId: string
  amount: string
  orderId: string
  sign: string
}) {
  const { merchantId, amount, orderId, sign } = data

  console.log("[FreeKassa Webhook] Received:", data)

  if (!merchantId || !amount || !orderId || !sign) {
    console.error("[FreeKassa Webhook] Missing required parameters")
    return new Response("Missing parameters", { status: 400 })
  }

  const isValid = verifyFreeKassaWebhook({
    merchantId,
    amount,
    orderId,
    sign,
  })

  if (!isValid) {
    console.error("[FreeKassa Webhook] Invalid signature")
    return new Response("Invalid signature", { status: 403 })
  }

  // Проверяем, не обработан ли уже этот заказ
  const existingCompleted = await prisma.transaction.findFirst({
    where: { externalId: orderId, status: "COMPLETED" },
  })

  if (existingCompleted) {
    console.log("[FreeKassa Webhook] Order already completed:", orderId)
    return new Response("YES", { status: 200 })
  }

  // orderId = userId_timestamp_promoId
  const [userId, timestamp, promoId] = orderId.split("_")

  if (!userId) {
    console.error("[FreeKassa Webhook] Invalid order format:", orderId)
    return new Response("Invalid order", { status: 400 })
  }

  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) {
    console.error("[FreeKassa Webhook] User not found:", userId)
    return new Response("User not found", { status: 404 })
  }

  const paymentAmount = parseFloat(amount)
  let bonus = 0

  if (promoId && promoId !== "none") {
    const promo = await prisma.promoCode.findUnique({
      where: { id: promoId },
      include: { usages: { where: { userId } } },
    })

    if (promo && promo.isActive && promo.usages.length === 0) {
      if (!promo.maxUses || promo.usedCount < promo.maxUses) {
        if (promo.type === "BALANCE") {
          bonus = promo.value
        } else if (promo.type === "DISCOUNT") {
          bonus = Math.round(paymentAmount * (promo.value / 100))
        }

        await prisma.promoUsage.create({
          data: { promoId: promo.id, userId },
        })

        await prisma.promoCode.update({
          where: { id: promo.id },
          data: { usedCount: { increment: 1 } },
        })
      }
    }
  }

  const totalCredit = paymentAmount + bonus

  await prisma.user.update({
    where: { id: userId },
    data: { balance: { increment: totalCredit } },
  })

  const pendingTx = await prisma.transaction.findFirst({
    where: { externalId: orderId, status: "PENDING" },
  })

  if (pendingTx) {
    await prisma.transaction.update({
      where: { id: pendingTx.id },
      data: {
        status: "COMPLETED",
        amount: totalCredit,
        description: bonus > 0 
          ? `FreeKassa: +${paymentAmount} ₽ (+${bonus} ₽ бонус)`
          : `FreeKassa: +${paymentAmount} ₽`,
      },
    })
  } else {
    await prisma.transaction.create({
      data: {
        userId,
        type: "DEPOSIT",
        amount: totalCredit,
        description: bonus > 0 
          ? `FreeKassa: +${paymentAmount} ₽ (+${bonus} ₽ бонус)`
          : `FreeKassa: +${paymentAmount} ₽`,
        status: "COMPLETED",
        externalId: orderId,
      },
    })
  }

  try {
    await sendDiscordLog({
      type: "PAYMENT",
      userId,
      userEmail: user.email,
      amount: totalCredit,
      description: `FreeKassa пополнение: ${paymentAmount} ₽${bonus > 0 ? ` (+${bonus} ₽ бонус)` : ""}`,
    })
  } catch (e) {
    console.error("[FreeKassa Webhook] Discord log failed:", e)
  }

  return new Response("YES", { status: 200 })
}

export async function POST(request: NextRequest) {
  try {
    let merchantId = ""
    let amount = ""
    let orderId = ""
    let sign = ""

    const contentType = request.headers.get("content-type") || ""

    if (contentType.includes("application/json")) {
      const body = await request.json()
      merchantId = String(body.MERCHANT_ID || body.merchant_id || "")
      amount = String(body.AMOUNT || body.amount || "")
      orderId = String(body.MERCHANT_ORDER_ID || body.merchant_order_id || "")
      sign = String(body.SIGN || body.sign || "")
    } else {
      const formData = await request.formData()
      merchantId = String(formData.get("MERCHANT_ID") || "")
      amount = String(formData.get("AMOUNT") || "")
      orderId = String(formData.get("MERCHANT_ORDER_ID") || "")
      sign = String(formData.get("SIGN") || "")
    }

    return await handleWebhook({ merchantId, amount, orderId, sign })
  } catch (error) {
    console.error("[FreeKassa Webhook POST Error]:", error)
    return new Response("Internal Server Error", { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const merchantId = searchParams.get("MERCHANT_ID") || ""
    const amount = searchParams.get("AMOUNT") || ""
    const orderId = searchParams.get("MERCHANT_ORDER_ID") || ""
    const sign = searchParams.get("SIGN") || ""

    return await handleWebhook({ merchantId, amount, orderId, sign })
  } catch (error) {
    console.error("[FreeKassa Webhook GET Error]:", error)
    return new Response("Internal Server Error", { status: 500 })
  }
}
