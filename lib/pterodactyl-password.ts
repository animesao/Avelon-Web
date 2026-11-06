import crypto from 'crypto'

const GCM_ALGORITHM = 'aes-256-gcm'
const CBC_ALGORITHM = 'aes-256-cbc'
const LEGACY_KEY = 'default-key-change-in-production-32chars'
const GCM_SALT = 'ptero_pw_salt_v2_secure'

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
  const iv = crypto.randomBytes(12) // 12 bytes IV для AES-GCM
  const key = crypto.scryptSync(encKey, GCM_SALT, 32)
  const cipher = crypto.createCipheriv(GCM_ALGORITHM, key, iv)
  let encrypted = cipher.update(password, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  const authTag = cipher.getAuthTag()
  return 'gcm:' + iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted
}

export function decryptPassword(encryptedPassword: string): string {
  try {
    const encKey = getEncryptionKey()

    // 1. Проверяем новый формат с проверкой целостности (AES-GCM)
    if (encryptedPassword.startsWith('gcm:')) {
      const parts = encryptedPassword.split(':')
      if (parts.length !== 4) return ''
      const [, ivHex, tagHex, encrypted] = parts
      const iv = Buffer.from(ivHex, 'hex')
      const tag = Buffer.from(tagHex, 'hex')
      const key = crypto.scryptSync(encKey, GCM_SALT, 32)
      const decipher = crypto.createDecipheriv(GCM_ALGORITHM, key, iv)
      decipher.setAuthTag(tag)
      let decrypted = decipher.update(encrypted, 'hex', 'utf8')
      decrypted += decipher.final('utf8')
      return decrypted
    }

    // 2. Обратная совместимость с legacy форматом (AES-CBC)
    const [ivHex, encrypted] = encryptedPassword.split(':')
    if (!ivHex || !encrypted) return ''
    const iv = Buffer.from(ivHex, 'hex')
    
    // Сначала пробуем расшифровать текущим ключом
    try {
      const key = crypto.scryptSync(encKey, 'salt', 32)
      const decipher = crypto.createDecipheriv(CBC_ALGORITHM, key, iv)
      let decrypted = decipher.update(encrypted, 'hex', 'utf8')
      decrypted += decipher.final('utf8')
      return decrypted
    } catch {
      // Резервный ключ для старых паролей dev-среды
      const key = crypto.scryptSync(LEGACY_KEY, 'salt', 32)
      const decipher = crypto.createDecipheriv(CBC_ALGORITHM, key, iv)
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
  return (password.startsWith('gcm:') && password.split(':').length === 4) ||
         (password.includes(':') && password.length > 32)
}
