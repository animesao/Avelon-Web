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
  const shopId = process.env.FREEKASSA_SHOP_ID?.trim() || ""
  const envSecret1 = process.env.FREEKASSA_SECRET_1?.trim()
  const secret1 = (envSecret1 && envSecret1.length > 3 && envSecret1 !== "Your_Secret") 
    ? envSecret1 
    : ""

  const envSecret2 = process.env.FREEKASSA_SECRET_2?.trim()
  const secret2 = (envSecret2 && envSecret2.length > 3 && envSecret2 !== "Your_Secret") 
    ? envSecret2 
    : ""

  const apiKey = process.env.FREEKASSA_API_KEY?.trim() || ""

  return { shopId, secret1, secret2, apiKey }
}

export async function createFreeKassaPayment(options: FreeKassaPaymentOptions): Promise<FreeKassaPaymentResult> {
  const { shopId, secret1, apiKey } = getFreeKassaConfig()
  const { amount, orderId, email, ip, methodId } = options

  if (!shopId) {
    throw new Error("FreeKassa SHOP_ID не настроен")
  }

  // 1. Если указан API-ключ — используем прямой современный REST API FreeKassa (api.fk.life)
  if (apiKey) {
    try {
      // Nonce должен быть строго возрастающим целым числом
      const nonce = Date.now() * 1000 + Math.floor(Math.random() * 1000)
      const data: Record<string, any> = {
        shopId: Number(shopId),
        nonce,
        paymentId: orderId,
        amount: Number(amount),
        currency: "RUB",
      }

      if (email) data.email = email
      if (ip) data.ip = ip
      if (methodId) data.i = Number(methodId)

      // Сортируем параметры по алфавиту и соединяем через "|"
      const sortedKeys = Object.keys(data).sort()
      const sortedValues = sortedKeys.map(k => data[k])
      const signString = sortedValues.join('|')
      const signature = crypto.createHmac('sha256', apiKey).update(signString).digest('hex')

      const response = await fetch('https://api.fk.life/v1/orders/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ ...data, signature }),
      })

      const result = await response.json()
      if (result && result.location) {
        return {
          url: result.location,
          orderId,
        }
      }

      if (result && (result.message || result.error)) {
        const errMsg = result.message || result.error
        console.warn('[FreeKassa API] Error creating order:', errMsg)
        if (typeof errMsg === 'string' && (errMsg.includes('недоступна') || errMsg.includes('disabled'))) {
          throw new Error(errMsg)
        }
      }
    } catch (apiError: any) {
      if (apiError.message && (apiError.message.includes('недоступна') || apiError.message.includes('FreeKassa'))) {
        throw apiError
      }
      console.error('[FreeKassa API] Exception calling api.fk.life, falling back to SCI:', apiError)
    }
  }

  // 2. Резервный метод: форма оплаты SCI через pay.freekassa.net
  if (!secret1) {
    throw new Error("FreeKassa SHOP_ID или API_KEY/SECRET_1 не настроены")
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
