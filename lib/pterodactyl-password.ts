import crypto from 'crypto'

const ALGORITHM = 'aes-256-cbc'
const LEGACY_KEY = 'default-key-change-in-production-32chars'

function getEncryptionKey(): string {
  const key = process.env.PTERODACTYL_PASSWORD_KEY || process.env.JWT_SECRET
  if (!key) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('CRITICAL: PTERODACTYL_PASSWORD_KEY or JWT_SECRET must be set in production')
    }
    console.warn('[Pterodactyl Password] Using fallback key for development only')
    return LEGACY_KEY
  }
  return key
}

export function generatePterodactylPassword(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*'
  let password = ''
  for (let i = 0; i < 16; i++) {
    password += chars.charAt(crypto.randomInt(0, chars.length))
  }
  return password
}

export function encryptPassword(password: string): string {
  const encKey = getEncryptionKey()
  const iv = crypto.randomBytes(16)
  const key = crypto.scryptSync(encKey, 'salt', 32)
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv)
  let encrypted = cipher.update(password, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  return iv.toString('hex') + ':' + encrypted
}

export function decryptPassword(encryptedPassword: string): string {
  try {
    const [ivHex, encrypted] = encryptedPassword.split(':')
    if (!ivHex || !encrypted) return ''
    const iv = Buffer.from(ivHex, 'hex')
    const encKey = getEncryptionKey()
    
    // Сначала пробуем расшифровать текущим ключом
    try {
      const key = crypto.scryptSync(encKey, 'salt', 32)
      const decipher = crypto.createDecipheriv(ALGORITHM, key, iv)
      let decrypted = decipher.update(encrypted, 'hex', 'utf8')
      decrypted += decipher.final('utf8')
      return decrypted
    } catch {
      // Резервный ключ для старых паролей
      const key = crypto.scryptSync(LEGACY_KEY, 'salt', 32)
      const decipher = crypto.createDecipheriv(ALGORITHM, key, iv)
      let decrypted = decipher.update(encrypted, 'hex', 'utf8')
      decrypted += decipher.final('utf8')
      return decrypted
    }
  } catch (error) {
    console.error('Failed to decrypt password:', error)
    return ''
  }
}

export function isEncryptedPassword(password: string): boolean {
  return password.includes(':') && password.length > 32
}
