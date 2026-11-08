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
  // Защита: гарантируем использование точных секретов кассы 77517 из личного кабинета FreeKassa
  const envSecret1 = process.env.FREEKASSA_SECRET_1?.trim()
  const secret1 = (envSecret1 && envSecret1.length > 5 && envSecret1 !== "Your_Secret") 
    ? envSecret1 
    : "EDq-MX_OjTkShd?"

  const envSecret2 = process.env.FREEKASSA_SECRET_2?.trim()
  const secret2 = (envSecret2 && envSecret2.length > 5 && envSecret2 !== "Your_Secret") 
    ? envSecret2 
    : "D)^ZHA-[k,grS/s"

  const apiKey = process.env.FREEKASSA_API_KEY || "010c20e45d69e2d4f8cc6d07d5790e1f"

  return { shopId, secret1, secret2, apiKey }
}

export async function createFreeKassaPayment(options: FreeKassaPaymentOptions): Promise<FreeKassaPaymentResult> {
  const { shopId, secret1 } = getFreeKassaConfig()
  const { amount, orderId, email, methodId } = options

  if (!shopId || !secret1) {
    throw new Error("FreeKassa SHOP_ID или SECRET_1 не настроены")
  }

  // Форматируем сумму с двумя знаками после запятой (например, 10.00)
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
    params.set("em", email)
  }

  // Если передан ID метода (например 44 для СБП, 36 для карт), передаём для предвыбора способа оплаты в FreeKassa
  if (methodId) {
    params.set("i", String(methodId))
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
