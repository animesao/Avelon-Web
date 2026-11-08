import crypto from "crypto"

export interface FreeKassaPaymentOptions {
  amount: number
  orderId: string
  email?: string
  ip?: string
  methodId?: number
}

export interface FreeKassaPaymentResult {
  url: string
  orderId: string
}

export function getFreeKassaConfig() {
  const shopId = process.env.FREEKASSA_SHOP_ID || "77517"
  const secret1 = process.env.FREEKASSA_SECRET_1 || "EDq-MX_OjTkShd?"
  const secret2 = process.env.FREEKASSA_SECRET_2 || "D)^ZHA-[k,grS/s"
  const apiKey = process.env.FREEKASSA_API_KEY || "010c20e45d69e2d4f8cc6d07d5790e1f"

  return { shopId, secret1, secret2, apiKey }
}

export async function createFreeKassaPayment(options: FreeKassaPaymentOptions): Promise<FreeKassaPaymentResult> {
  const { shopId, secret1, apiKey } = getFreeKassaConfig()
  const { amount, orderId, email, ip, methodId } = options

  // 1. При наличии API ключа используем официальный REST API FreeKassa v1 (https://api.fk.life/v1/orders/create).
  // Заказ создается напрямую сервером через HMAC-SHA256 и возвращает проверенную ссылку на оплату.
  if (apiKey && shopId) {
    try {
      const selectedMethodId = methodId || 44 // По умолчанию 44 = СБП (НСПК), 36 = Card RUB
      // Используем строго возрастающий nonce с запасом, исключая ошибку FreeKassa "Request with same (or bigger) nonce already exist"
      const nonce = Date.now() + 25000000 + Math.floor(Math.random() * 1000)

      const payload: Record<string, any> = {
        shopId: Number(shopId) || 77517,
        nonce,
        paymentId: orderId,
        i: selectedMethodId,
        email: email || "admin@animesao.ru",
        ip: ip || "127.0.0.1",
        amount: Number(amount),
        currency: "RUB",
      }

      const sortedKeys = Object.keys(payload).sort()
      const signString = sortedKeys.map((k) => payload[k]).join("|")
      const signature = crypto.createHmac("sha256", apiKey).update(signString).digest("hex")
      payload.signature = signature

      const response = await fetch("https://api.fk.life/v1/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await response.json()
      if (response.ok && data.type === "success" && data.location) {
        return {
          url: data.location,
          orderId,
        }
      }
      console.warn("[FreeKassa API v1] orders/create error:", data, "Falling back to SCI redirect")
    } catch (apiError) {
      console.warn("[FreeKassa API v1] Network error:", apiError, "Falling back to SCI redirect")
    }
  }

  // 2. Резервный вариант: классический SCI редирект (pay.freekassa.net)
  if (!shopId || !secret1) {
    throw new Error("FreeKassa SHOP_ID или SECRET_1 не настроены")
  }

  // Форматируем сумму с двумя знаками после запятой
  const formattedAmount = Number(amount).toFixed(2)
  const currency = "RUB"

  // Подпись для оплаты FreeKassa: md5(merchant_id:amount:secret_1:currency:order_id)
  const signString = `${shopId}:${formattedAmount}:${secret1}:${currency}:${orderId}`
  const signature = crypto.createHash("md5").update(signString).digest("hex")

  const params = new URLSearchParams({
    m: shopId,
    oa: formattedAmount,
    o: orderId,
    s: signature,
    currency,
  })

  if (email) {
    params.append("em", email)
  }

  return {
    url: `https://pay.freekassa.net/?${params.toString()}`,
    orderId,
  }
}

export function verifyFreeKassaWebhook(params: {
  merchantId: string
  amount: string
  orderId: string
  sign: string
}): boolean {
  const { shopId, secret2 } = getFreeKassaConfig()
  const { merchantId, amount, orderId, sign } = params

  if (!secret2 || !sign) {
    console.error("[FreeKassa] Missing secret2 or signature, rejecting webhook")
    return false
  }

  if (shopId && merchantId !== shopId) {
    console.error("[FreeKassa] Shop ID mismatch:", merchantId, "vs expected", shopId)
    return false
  }

  // Подпись оповещения FreeKassa: md5(merchant_id:amount:secret_2:order_id)
  const signString = `${merchantId}:${amount}:${secret2}:${orderId}`
  const expectedSign = crypto.createHash("md5").update(signString).digest("hex").toLowerCase()

  try {
    const a = Buffer.from(sign.toLowerCase(), "hex")
    const b = Buffer.from(expectedSign, "hex")
    return a.length === b.length && crypto.timingSafeEqual(a, b)
  } catch {
    return sign.toLowerCase() === expectedSign
  }
}
