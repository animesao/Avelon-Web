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

  // При проверке URL в панели FreeKassa ("СОХРАНИТЬ И ПРОВЕРИТЬ")
  // FreeKassa шлёт тестовый запрос без полных параметров заказа.
  // Возвращаем HTTP 200 "YES", чтобы валидация FreeKassa проходила мгновенно.
  if (!merchantId || !amount || !orderId || !sign) {
    console.log("[FreeKassa Webhook] Test ping / URL verification check. Returning 200 YES.")
    return new Response("YES", { status: 200 })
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

  const totalCredit = paymentAmount + bonus
  const txDescription = bonus > 0 
    ? `FreeKassa: +${paymentAmount} ₽ (+${bonus} ₽ бонус)`
    : `FreeKassa: +${paymentAmount} ₽`

  // Атомарный захват существующей транзакции
  let claimed = false
  const claim = await prisma.transaction.updateMany({
    where: { externalId: orderId, status: { not: "COMPLETED" } },
    data: {
      status: "COMPLETED",
      amount: totalCredit,
      description: txDescription,
    },
  })

  if (claim.count > 0) {
    claimed = true
  } else {
    // Проверяем, не завершена ли она уже другим параллельным запросом
    const alreadyDone = await prisma.transaction.findFirst({
      where: { externalId: orderId, status: "COMPLETED" },
    })
    if (alreadyDone) {
      console.log("[FreeKassa Webhook] Order already completed:", orderId)
      return new Response("YES", { status: 200 })
    }

    // Если транзакция не была создана заранее, пытаемся создать её со статусом COMPLETED.
    // Так как externalId уникален, повторный параллельный запрос вызовет ошибку уникальности и отсеется.
    try {
      await prisma.transaction.create({
        data: {
          userId,
          type: "DEPOSIT",
          amount: totalCredit,
          description: txDescription,
          status: "COMPLETED",
          externalId: orderId,
        },
      })
      claimed = true
    } catch {
      console.log("[FreeKassa Webhook] Concurrent transaction creation detected:", orderId)
      return new Response("YES", { status: 200 })
    }
  }

  if (claimed) {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { balance: { increment: totalCredit } },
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
      try {
        const body = await request.json()
        merchantId = String(body.MERCHANT_ID || body.merchant_id || "")
        amount = String(body.AMOUNT || body.amount || "")
        orderId = String(body.MERCHANT_ORDER_ID || body.merchant_order_id || "")
        sign = String(body.SIGN || body.sign || "")
      } catch {}
    } else {
      try {
        const formData = await request.formData()
        merchantId = String(formData.get("MERCHANT_ID") || formData.get("merchant_id") || "")
        amount = String(formData.get("AMOUNT") || formData.get("amount") || "")
        orderId = String(formData.get("MERCHANT_ORDER_ID") || formData.get("merchant_order_id") || "")
        sign = String(formData.get("SIGN") || formData.get("sign") || "")
      } catch {
        // Fallback to text parsing (e.g. urlencoded query string)
        try {
          const text = await request.text()
          const params = new URLSearchParams(text)
          merchantId = params.get("MERCHANT_ID") || params.get("merchant_id") || ""
          amount = params.get("AMOUNT") || params.get("amount") || ""
          orderId = params.get("MERCHANT_ORDER_ID") || params.get("merchant_order_id") || ""
          sign = params.get("SIGN") || params.get("sign") || ""
        } catch {}
      }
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
    const merchantId = searchParams.get("MERCHANT_ID") || searchParams.get("merchant_id") || ""
    const amount = searchParams.get("AMOUNT") || searchParams.get("amount") || ""
    const orderId = searchParams.get("MERCHANT_ORDER_ID") || searchParams.get("merchant_order_id") || ""
    const sign = searchParams.get("SIGN") || searchParams.get("sign") || ""

    return await handleWebhook({ merchantId, amount, orderId, sign })
  } catch (error) {
    console.error("[FreeKassa Webhook GET Error]:", error)
    return new Response("Internal Server Error", { status: 500 })
  }
}
