import crypto from 'crypto'
import QRCode from 'qrcode'

// Base32 alphabet according to RFC 4648
const BASE32_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function base32Encode(buffer: Buffer): string {
  let bits = 0
  let value = 0
  let output = ''

  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i]
    bits += 8

    while (bits >= 5) {
      output += BASE32_CHARS[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }

  if (bits > 0) {
    output += BASE32_CHARS[(value << (5 - bits)) & 31]
  }

  return output
}

export function base32Decode(str: string): Buffer {
  const cleaned = str.toUpperCase().replace(/=+$/, '').replace(/\s+/g, '')
  let bits = 0
  let value = 0
  const output: number[] = []

  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_CHARS.indexOf(cleaned[i])
    if (idx === -1) continue

    value = (value << 5) | idx
    bits += 5

    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }

  return Buffer.from(output)
}

/**
 * Generate a cryptographically secure random base32 secret (20 bytes -> 32 characters)
 */
export function generate2FASecret(): string {
  const bytes = crypto.randomBytes(20)
  return base32Encode(bytes)
}

/**
 * Generate OTPAuth URI for QR code scanning
 */
export function getOtpAuthUrl(email: string, secret: string, issuer: string = 'AyeroNode'): string {
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(email)}`
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`
}

/**
 * Generate QR code as a base64 Data URL (PNG)
 */
export async function generateQRCodeDataUrl(otpauthUrl: string): Promise<string> {
  return await QRCode.toDataURL(otpauthUrl, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 250,
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
  })
}

/**
 * Generate TOTP token for given secret and time offset
 */
export function generateTOTP(secret: string, timeStepOffset: number = 0): string {
  const step = 30
  const counter = Math.floor(Date.now() / 1000 / step) + timeStepOffset
  const counterBuffer = Buffer.alloc(8)
  counterBuffer.writeBigInt64BE(BigInt(counter))

  const key = base32Decode(secret)
  const hmac = crypto.createHmac('sha1', key).update(counterBuffer).digest()

  const offset = hmac[hmac.length - 1] & 0x0f
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff)

  const otp = (binary % 1000000).toString().padStart(6, '0')
  return otp
}

/**
 * Verify TOTP token with +/- 1 time-step (30 seconds) drift allowance
 */
export function verifyTOTP(secret: string, token: string, window: number = 1): boolean {
  if (!token || typeof token !== 'string') return false
  const cleaned = token.trim().replace(/\s+/g, '')
  if (cleaned.length !== 6 || !/^\d{6}$/.test(cleaned)) return false

  for (let i = -window; i <= window; i++) {
    const expected = generateTOTP(secret, i)
    if (crypto.timingSafeEqual(Buffer.from(cleaned), Buffer.from(expected))) {
      return true
    }
  }
  return false
}

/**
 * Generate 8 backup recovery codes in format `XXXX-XXXX`
 */
export function generateBackupCodes(count: number = 8): string[] {
  const codes: string[] = []
  for (let i = 0; i < count; i++) {
    const part1 = crypto.randomBytes(2).toString('hex').toUpperCase()
    const part2 = crypto.randomBytes(2).toString('hex').toUpperCase()
    codes.push(`${part1}-${part2}`)
  }
  return codes
}

export function hashBackupCode(code: string): string {
  const normalized = code.trim().toUpperCase().replace(/[^A-F0-9]/g, '')
  return crypto.createHash('sha256').update(normalized).digest('hex')
}

export interface StoredBackupCode {
  hash: string
  used: boolean
  usedAt?: string
}

/**
 * Prepare backup codes for database storage (hashed)
 */
export function formatBackupCodesForStorage(codes: string[]): string {
  const stored: StoredBackupCode[] = codes.map((code) => ({
    hash: hashBackupCode(code),
    used: false,
  }))
  return JSON.stringify(stored)
}

/**
 * Verify and consume a backup code.
 * Returns { valid: true, updatedJson: string } if code matched and was unused.
 */
export function verifyAndConsumeBackupCode(
  code: string,
  storedJson: string | null | undefined
): { valid: boolean; updatedJson: string | null } {
  if (!storedJson || !code) return { valid: false, updatedJson: null }

  let stored: StoredBackupCode[] = []
  try {
    stored = JSON.parse(storedJson)
  } catch {
    return { valid: false, updatedJson: null }
  }

  const inputHash = hashBackupCode(code)
  const index = stored.findIndex((b) => !b.used && b.hash === inputHash)

  if (index === -1) {
    return { valid: false, updatedJson: null }
  }

  stored[index].used = true
  stored[index].usedAt = new Date().toISOString()

  return {
    valid: true,
    updatedJson: JSON.stringify(stored),
  }
}
