import crypto from "crypto"

export interface FreeKassaPaymentOptions {
  amount: number
  orderId: string
  email?: string
}

export interface FreeKassaPaymentResult {
  url: string
  orderId: string
}

export function getFreeKassaConfig() {
  const shopId = process.env.FREEKASSA_SHOP_ID || "77517"
  const secret1 = process.env.FREEKASSA_SECRET_1 || ""
  const secret2 = process.env.FREEKASSA_SECRET_2 || ""
  const apiKey = process.env.FREEKASSA_API_KEY || ""

  return { shopId, secret1, secret2, apiKey }
}

export function createFreeKassaPayment(options: FreeKassaPaymentOptions): FreeKassaPaymentResult {
  const { shopId, secret1 } = getFreeKassaConfig()
  const { amount, orderId, email } = options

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
