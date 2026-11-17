import crypto from "crypto"

export interface PlategaPaymentOptions {
  amount: number
  orderId: string
  email?: string
  userId?: string
  paymentMethod?: "sbp" | "card" | "crypto" | number
  description?: string
  successUrl?: string
  failUrl?: string
}

export interface PlategaPaymentResult {
  paymentUrl: string
  orderId: string
  transactionId?: string
}

export function getPlategaConfig() {
  const merchantId = process.env.PLATEGA_MERCHANT_ID?.trim() || "885bbcd3-bc93-45f5-945d-11d230ae3e34"
  const apiKey = process.env.PLATEGA_API_KEY?.trim() || "8cYRntk9MoKzv0AhMk3lMv668catD8mIb1izHJ8nLFBP1hLhR2hPSDhCDnzNh5hjaBhds9hBaH0SQLfyStlqxvZn4j62tFpfbdx1"
  let apiUrl = process.env.PLATEGA_API_URL?.trim() || "https://app.platega.io/v2"
  if (!apiUrl || apiUrl.includes("platega.com") || !apiUrl.includes("platega.io")) {
    apiUrl = "https://app.platega.io/v2"
  }

  return { merchantId, apiKey, apiUrl }
}

/**
 * Создание платежа через Platega API v2 (https://app.platega.io/v2/transaction/process)
 */
export async function createPlategaPayment(options: PlategaPaymentOptions): Promise<PlategaPaymentResult> {
  const { merchantId, apiKey, apiUrl } = getPlategaConfig()
  const { amount, orderId, email, userId, paymentMethod, description } = options

  if (!merchantId || !apiKey) {
    throw new Error("Platega MERCHANT_ID или API_KEY не настроены")
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://ayeronode.pw"
  const successUrl = options.successUrl || `${appUrl}/payments?status=success&order=${orderId}`
  const failUrl = options.failUrl || `${appUrl}/payments?status=fail&order=${orderId}`

  let pmCode: number | undefined = undefined
  if (typeof paymentMethod === "number") {
    pmCode = paymentMethod
  } else if (paymentMethod === "sbp") {
    pmCode = 2 // СБП
  } else if (paymentMethod === "card") {
    pmCode = 1 // Банковские карты
  }

  const payloadData: Record<string, any> = {
    paymentDetails: {
      amount: Number(amount),
      currency: "RUB",
    },
    description: description || `Пополнение баланса AyeroNode #${orderId}`,
    return: successUrl,
    failedUrl: failUrl,
    payload: orderId,
    metadata: {
      userId: userId || "",
      email: email || "",
    },
  }

  if (pmCode !== undefined) {
    payloadData.paymentMethod = pmCode
  }

  console.log(`[Platega API] Creating order ${orderId} for amount ${amount} RUB (method: ${paymentMethod || "all"})...`)

  const response = await fetch(`${apiUrl}/transaction/process`, {
    method: "POST",
    headers: {
      "X-MerchantId": merchantId,
      "X-Secret": apiKey,
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: JSON.stringify(payloadData),
  })

  if (!response.ok) {
    const errorText = await response.text()
    console.error("[Platega API] Error response:", response.status, errorText)
    throw new Error(`Ошибка платёжной системы Platega (${response.status}): ${errorText || response.statusText}`)
  }

  const data = await response.json()
  const paymentUrl = data.url || data.paymentUrl || data.redirect

  if (!paymentUrl) {
    console.error("[Platega API] No URL returned:", data)
    throw new Error("Platega не вернула ссылку на оплату")
  }

  return {
    paymentUrl,
    orderId,
    transactionId: data.transactionId || data.id,
  }
}

/**
 * Валидация входящего вебхука от Platega
 * Platega передает авторизационные заголовки X-MerchantId и X-Secret
 */
export function verifyPlategaWebhookHeaders(headers: Headers): boolean {
  const { merchantId, apiKey } = getPlategaConfig()
  
  const incomingMerchantId = headers.get("x-merchantid") || headers.get("X-MerchantId")
  const incomingSecret = headers.get("x-secret") || headers.get("X-Secret")

  if (!incomingMerchantId || !incomingSecret) {
    console.error("[Platega Webhook] Missing X-MerchantId or X-Secret headers")
    return false
  }

  const merchantMatch = incomingMerchantId.trim().toLowerCase() === merchantId.trim().toLowerCase()
  const secretMatch = incomingSecret.trim() === apiKey.trim()

  if (!merchantMatch || !secretMatch) {
    console.error("[Platega Webhook] Credentials mismatch:", {
      merchantMatch,
      secretMatch,
    })
    return false
  }

  return true
}

/**
 * Резервная проверка подписи для обратной совместимости
 */
export function verifyPlategaWebhook(data: {
  merchantId?: string
  orderId: string
  amount: number | string
  status: string
  signature?: string
  sign?: string
}): boolean {
  const { merchantId, apiKey } = getPlategaConfig()
  const { orderId, amount, status, signature, sign } = data

  const incomingSign = signature || sign
  if (!incomingSign) {
    return true
  }

  const signString = `${merchantId || ""}:${orderId}:${amount}:${status}:${apiKey}`
  const expectedSign = crypto.createHmac("sha256", apiKey).update(signString).digest("hex")

  try {
    const a = Buffer.from(incomingSign.toLowerCase(), "hex")
    const b = Buffer.from(expectedSign.toLowerCase(), "hex")
    return a.length === b.length && crypto.timingSafeEqual(a, b)
  } catch {
    return incomingSign.toLowerCase() === expectedSign.toLowerCase()
  }
}
