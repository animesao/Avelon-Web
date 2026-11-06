import crypto from "crypto"

export interface CreateYooMoneyPaymentParams {
  amount: number
  comment: string
  orderId: string
}

export interface YooMoneyPaymentResult {
  url: string
}

export function createYooMoneyPayment(
  amount: number,
  comment: string,
  orderId: string
): YooMoneyPaymentResult {
  const walletId = process.env.YOOMONEY_WALLET_ID
  if (!walletId) {
    throw new Error("YOOMONEY_WALLET_ID not configured")
  }

  if (amount < 10 || amount > 60000) {
    throw new Error("Amount must be between 10 and 60000")
  }

  const adjustedAmount = Math.round((amount / 0.9691) * 100) / 100

  const paymentUrl = 
    `https://yoomoney.ru/quickpay/confirm.xml` +
    `?receiver=${walletId}` +
    `&formcomment=${encodeURIComponent(comment)}` +
    `&short-dest=${encodeURIComponent(comment)}` +
    `&label=${orderId}` +
    `&quickpay-form=shop` +
    `&targets=${encodeURIComponent(comment)}` +
    `&sum=${adjustedAmount}` +
    `&paymentType=AC`

  return { url: paymentUrl }
}

export interface YooMoneyWebhookPayload {
  notification_type?: string
  operation_id?: string
  amount?: string
  currency?: string
  datetime?: string
  sender?: string
  codepro?: string
  label?: string
  sha1_hash?: string
  unaccepted?: string
}

export function validateYooMoneyNotification(data: YooMoneyWebhookPayload): boolean {
  const secret = process.env.YOOMONEY_SECRET
  const sha1Hash = data.sha1_hash
  if (!secret || !sha1Hash) return false

  const expectedHash = crypto
    .createHash("sha1")
    .update(
      `${data.notification_type || ""}&` +
      `${data.operation_id || ""}&` +
      `${data.amount || ""}&` +
      `${data.currency || ""}&` +
      `${data.datetime || ""}&` +
      `${data.sender || ""}&` +
      `${data.codepro || ""}&` +
      `${secret}&` +
      `${data.label || ""}`,
      "utf8"
    )
    .digest("hex")

  try {
    const a = Buffer.from(sha1Hash.toLowerCase(), "hex")
    const b = Buffer.from(expectedHash.toLowerCase(), "hex")
    return a.length === b.length && crypto.timingSafeEqual(a, b)
  } catch {
    return sha1Hash.toLowerCase() === expectedHash.toLowerCase()
  }
}
