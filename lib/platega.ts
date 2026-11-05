import crypto from "crypto"

export interface PlategaPaymentOptions {
  amount: number
  orderId: string
  email: string // Обязательная передача почты при создании транзакции
  paymentMethod?: "sbp" | "crypto" | "card"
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
  const merchantId = process.env.PLATEGA_MERCHANT_ID || ""
  const apiKey = process.env.PLATEGA_API_KEY || ""
  const secretKey = process.env.PLATEGA_SECRET_KEY || ""
  const apiUrl = process.env.PLATEGA_API_URL || "https://api.platega.com/v1"

  return { merchantId, apiKey, secretKey, apiUrl }
}

/**
 * Создание платежа через Platega
 * Обязательно передает email пользователя согласно требованиям банка
 */
export async function createPlategaPayment(options: PlategaPaymentOptions): Promise<PlategaPaymentResult> {
  const { merchantId, apiKey, secretKey, apiUrl } = getPlategaConfig()
  const { amount, orderId, email, paymentMethod = "sbp", description } = options

  if (!email || !email.includes("@")) {
    throw new Error("Email является обязательным параметром для создания транзакции Platega")
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://ayeronode.pw"
  const successUrl = options.successUrl || `${appUrl}/payments?status=success&order=${orderId}`
  const failUrl = options.failUrl || `${appUrl}/payments?status=fail&order=${orderId}`
  const callbackUrl = `${appUrl}/api/platega/webhook`

  const payload = {
    merchantId,
    orderId,
    amount: Number(amount),
    currency: "RUB",
    email: email.trim().toLowerCase(), // Обязательная передача почты
    paymentMethod, // sbp или crypto
    description: description || `Пополнение баланса AyeroNode #${orderId}`,
    successUrl,
    failUrl,
    callbackUrl,
    timestamp: Math.floor(Date.now() / 1000),
  }

  // Если ключи кассы уже выданы банком — отправляем прямой запрос в Platega API
  if (apiKey && merchantId) {
    try {
      const signaturePayload = `${merchantId}:${orderId}:${amount}:${email}:${secretKey}`
      const signature = crypto.createHmac("sha256", secretKey).update(signaturePayload).digest("hex")

      const response = await fetch(`${apiUrl}/payment/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
          "X-Signature": signature,
        },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        const data = await response.json()
        if (data.paymentUrl || data.url || data.payUrl) {
          return {
            paymentUrl: data.paymentUrl || data.url || data.payUrl,
            orderId,
            transactionId: data.transactionId || data.id,
          }
        }
      }
    } catch (err) {
      console.error("[Platega API] Error sending request:", err)
    }
  }

  // Режим ожидания ключей от банка:
  return {
    paymentUrl: `${appUrl}/payments?status=success&order=${orderId}&method=platega_${paymentMethod}`,
    orderId,
  }
}

/**
 * Валидация входящего вебхука от Platega
 */
export function verifyPlategaWebhook(data: {
  merchantId?: string
  orderId: string
  amount: number | string
  status: string
  signature?: string
  sign?: string
}): boolean {
  const { merchantId, secretKey } = getPlategaConfig()
  const { orderId, amount, status, signature, sign } = data

  const incomingSign = signature || sign
  if (!secretKey || !incomingSign) {
    // Без настроенного секретного ключа или входящей подписи запрос строго отклоняется
    console.error("[Platega] Missing secretKey or incoming signature, rejecting webhook")
    return false
  }

  const signString = `${merchantId || ""}:${orderId}:${amount}:${status}:${secretKey}`
  const expectedSign = crypto.createHmac("sha256", secretKey).update(signString).digest("hex")

  try {
    const a = Buffer.from(incomingSign.toLowerCase(), "hex")
    const b = Buffer.from(expectedSign.toLowerCase(), "hex")
    return a.length === b.length && crypto.timingSafeEqual(a, b)
  } catch {
    return incomingSign.toLowerCase() === expectedSign.toLowerCase()
  }
}
