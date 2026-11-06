import nodemailer from 'nodemailer'
import crypto from 'crypto'
import { prisma } from './db'

interface SmtpSettings {
  host: string
  port: number
  user: string
  password: string
  from: string
  secure: boolean
}

async function getSmtpSettings(): Promise<SmtpSettings | null> {
  const settings = await prisma.adminSettings.findMany({
    where: { key: { startsWith: 'smtp_' } }
  })

  const smtp: Record<string, string> = {}
  settings.forEach(s => {
    smtp[s.key.replace('smtp_', '')] = s.value
  })

  if (!smtp.host || !smtp.user || !smtp.password) {
    return null
  }

  return {
    host: smtp.host,
    port: parseInt(smtp.port || '2525'),
    user: smtp.user,
    password: smtp.password,
    from: smtp.from || smtp.user,
    secure: smtp.secure === 'true',
  }
}

async function createTransporter() {
  const smtp = await getSmtpSettings()
  if (!smtp) {
    throw new Error('SMTP не настроен')
  }

  return nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: {
      user: smtp.user,
      pass: smtp.password,
    },
    tls: {
      // Валидация сертификата включена по умолчанию для защиты от MITM
      rejectUnauthorized: process.env.SMTP_ALLOW_INSECURE_TLS !== 'true',
    },
    connectionTimeout: 15000,
  })
}

function getEmailTemplate(content: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background:#000;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#000;padding:48px 24px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:400px;">
          <!-- Logo -->
          <tr>
            <td style="padding-bottom:32px;text-align:center;">
              <span style="font-size:24px;font-weight:700;color:#fff;letter-spacing:2px;">AyeroNode</span>
            </td>
          </tr>
          <!-- Content -->
          <tr>
            <td style="background:#111;border-radius:16px;padding:32px;">
              ${content}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding-top:24px;text-align:center;">
              <span style="font-size:12px;color:#666;">© ${new Date().getFullYear()} AyeroNode</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string
  subject: string
  html: string
}): Promise<boolean> {
  try {
    const smtp = await getSmtpSettings()
    if (!smtp) {
      console.warn('[SMTP] Email not configured, skipping send')
      return false
    }

    const transporter = await createTransporter()
    await transporter.sendMail({
      from: `"${smtp.from || 'AyeroNode'}" <${smtp.user}>`,
      to,
      subject,
      html: getEmailTemplate(html),
    })

    return true
  } catch (error) {
    console.error('[SMTP] Error sending email:', error)
    return false
  }
}

export async function sendVerificationCode(email: string, code: string): Promise<boolean> {
  try {
    const smtp = await getSmtpSettings()
    if (!smtp) {
      console.error('[Email] SMTP не настроен')
      return false
    }

    const transporter = await createTransporter()
    
    const content = `
      <p style="margin:0 0 24px;font-size:15px;color:#999;text-align:center;">Ваш код подтверждения</p>
      <p style="margin:0 0 24px;font-size:32px;font-weight:700;color:#fff;text-align:center;letter-spacing:6px;font-family:monospace;">${code}</p>
      <p style="margin:0;font-size:13px;color:#666;text-align:center;">Код действителен 15 минут</p>
    `

    await transporter.sendMail({
      from: smtp.from,
      to: email,
      subject: `${code} — код подтверждения`,
      html: getEmailTemplate(content),
    })

    return true
  } catch (error) {
    console.error('[Email] Ошибка отправки:', error)
    return false
  }
}

export async function sendPasswordResetEmail(email: string, token: string): Promise<boolean> {
  try {
    const smtp = await getSmtpSettings()
    if (!smtp) return false

    const transporter = await createTransporter()
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://ayeronode.pw'
    const resetUrl = `${appUrl}/reset-password?token=${token}`
    
    const content = `
      <p style="margin:0 0 24px;font-size:15px;color:#999;text-align:center;">Сброс пароля</p>
      <p style="margin:0 0 24px;text-align:center;">
        <a href="${resetUrl}" style="display:inline-block;background:#fff;color:#000;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:14px;">Сбросить пароль</a>
      </p>
      <p style="margin:0;font-size:13px;color:#666;text-align:center;">Ссылка действительна 1 час</p>
    `

    await transporter.sendMail({
      from: smtp.from,
      to: email,
      subject: 'Сброс пароля — AyeroNode',
      html: getEmailTemplate(content),
    })

    return true
  } catch (error) {
    console.error('[Email] Ошибка отправки:', error)
    return false
  }
}

export async function sendTestEmail(email: string): Promise<boolean> {
  try {
    const smtp = await getSmtpSettings()
    if (!smtp) return false

    const transporter = await createTransporter()
    
    const content = `
      <p style="margin:0 0 16px;font-size:15px;color:#999;text-align:center;">SMTP работает</p>
      <p style="margin:0;font-size:13px;color:#666;text-align:center;">${new Date().toLocaleString('ru-RU')}</p>
    `

    await transporter.sendMail({
      from: smtp.from,
      to: email,
      subject: 'Тест SMTP — AyeroNode',
      html: getEmailTemplate(content),
    })

    return true
  } catch (error) {
    console.error('[Email] Ошибка отправки:', error)
    return false
  }
}

export async function isSmtpConfigured(): Promise<boolean> {
  const smtp = await getSmtpSettings()
  return smtp !== null
}

export function generateVerificationCode(): string {
  return crypto.randomInt(100000, 1000000).toString()
}

export function generateRandomPassword(): string {
  const length = crypto.randomInt(12, 18)
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'
  let password = ''
  
  const lowercase = 'abcdefghijklmnopqrstuvwxyz'
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const numbers = '0123456789'
  const special = '!@#$%^&*'
  
  password += lowercase[crypto.randomInt(0, lowercase.length)]
  password += uppercase[crypto.randomInt(0, uppercase.length)]
  password += numbers[crypto.randomInt(0, numbers.length)]
  password += special[crypto.randomInt(0, special.length)]
  
  for (let i = password.length; i < length; i++) {
    password += charset[crypto.randomInt(0, charset.length)]
  }
  
  return password.split('').sort(() => crypto.randomInt(-1, 2)).join('')
}
export async function sendVdsDeletedEmail(
  email: string,
  data: {
    serverName: string
    reason?: string
    refundAmount?: number
  }
): Promise<boolean> {
  try {
    const smtp = await getSmtpSettings()
    if (!smtp) {
      console.error('[Email] SMTP не настроен')
      return false
    }

    const transporter = await createTransporter()
    
    const refundText = data.refundAmount && data.refundAmount > 0 
      ? `<tr>
          <td style="padding:10px 0;font-size:13px;color:#666;border-top:1px solid #333;">
            <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">💰</span>Возврат
          </td>
          <td style="padding:10px 0;font-size:14px;color:#10b981;text-align:right;font-weight:600;border-top:1px solid #333;">+${data.refundAmount} ₽</td>
        </tr>`
      : ''
    
    const content = `
      <p style="margin:0 0 24px;font-size:18px;font-weight:600;color:#fff;text-align:center;">VDS сервер удалён</p>
      
      <div style="background:#1a1a1a;border-radius:12px;padding:20px;margin-bottom:24px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">🖥️</span>Сервер
            </td>
            <td style="padding:10px 0;font-size:14px;color:#fff;text-align:right;font-weight:500;">${data.serverName}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;border-top:1px solid #333;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">📋</span>Причина
            </td>
            <td style="padding:10px 0;font-size:14px;color:#fff;text-align:right;border-top:1px solid #333;">${data.reason || 'По запросу пользователя'}</td>
          </tr>
          ${refundText}
        </table>
      </div>
      
      <p style="margin:0;font-size:13px;color:#666;text-align:center;">Спасибо, что пользуетесь нашими услугами</p>
    `

    await transporter.sendMail({
      from: smtp.from,
      to: email,
      subject: `VDS ${data.serverName} удалён — AyeroNode`,
      html: getEmailTemplate(content),
    })

    console.log(`[Email] VDS deleted notification sent to ${email}`)
    return true
  } catch (error) {
    console.error('[Email] Ошибка отправки:', error)
    return false
  }
}

export async function sendVdsCreatedEmail(
  email: string,
  data: {
    serverName: string
    ipAddress: string | null
    osName: string
    password: string
    ram: number
    cpu: number
    disk: number
    panelUrl: string
  }
): Promise<boolean> {
  try {
    const smtp = await getSmtpSettings()
    if (!smtp) {
      console.error('[Email] SMTP не настроен')
      return false
    }

    const transporter = await createTransporter()
    
    const content = `
      <p style="margin:0 0 24px;font-size:18px;font-weight:600;color:#fff;text-align:center;">VDS сервер создан</p>
      
      <div style="background:#1a1a1a;border-radius:12px;padding:20px;margin-bottom:24px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">🖥️</span>Имя сервера
            </td>
            <td style="padding:10px 0;font-size:14px;color:#fff;text-align:right;font-weight:500;">${data.serverName}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;border-top:1px solid #333;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">🌐</span>IP адрес
            </td>
            <td style="padding:10px 0;font-size:14px;color:#fff;text-align:right;font-family:monospace;border-top:1px solid #333;">${data.ipAddress || 'Назначается...'}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;border-top:1px solid #333;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">💿</span>ОС
            </td>
            <td style="padding:10px 0;font-size:14px;color:#fff;text-align:right;border-top:1px solid #333;">${data.osName}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;border-top:1px solid #333;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">🔑</span>Пароль root
            </td>
            <td style="padding:10px 0;font-size:14px;color:#10b981;text-align:right;font-family:monospace;border-top:1px solid #333;">${data.password}</td>
          </tr>
        </table>
      </div>

      <div style="background:#1a1a1a;border-radius:12px;padding:20px;margin-bottom:24px;">
        <p style="margin:0 0 16px;font-size:13px;color:#666;">Характеристики</p>
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:8px 0;font-size:13px;color:#999;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">⚡</span>CPU
            </td>
            <td style="padding:8px 0;font-size:14px;color:#fff;text-align:right;font-weight:500;">${data.cpu} ядер</td>
          </tr>
          <tr>
            <td style="padding:8px 0;font-size:13px;color:#999;border-top:1px solid #333;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">🧠</span>RAM
            </td>
            <td style="padding:8px 0;font-size:14px;color:#fff;text-align:right;font-weight:500;border-top:1px solid #333;">${data.ram} GB</td>
          </tr>
          <tr>
            <td style="padding:8px 0;font-size:13px;color:#999;border-top:1px solid #333;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">💾</span>Диск
            </td>
            <td style="padding:8px 0;font-size:14px;color:#fff;text-align:right;font-weight:500;border-top:1px solid #333;">${data.disk} GB</td>
          </tr>
        </table>
      </div>

      <p style="margin:0 0 16px;text-align:center;">
        <a href="${data.panelUrl}" style="display:inline-block;background:#fff;color:#000;text-decoration:none;padding:14px 28px;border-radius:10px;font-weight:600;font-size:14px;">Открыть панель управления</a>
      </p>
      
      <p style="margin:0;font-size:12px;color:#666;text-align:center;">Сохраните пароль в надёжном месте</p>
    `

    await transporter.sendMail({
      from: smtp.from,
      to: email,
      subject: `VDS ${data.serverName} создан — AyeroNode`,
      html: getEmailTemplate(content),
    })

    console.log(`[Email] VDS created notification sent to ${email}`)
    return true
  } catch (error) {
    console.error('[Email] Ошибка отправки:', error)
    return false
  }
}


export async function sendVdsReinstalledEmail(
  email: string,
  data: {
    serverName: string
    osName: string
    password: string
    ipAddress?: string
  }
): Promise<boolean> {
  try {
    const smtp = await getSmtpSettings()
    if (!smtp) {
      console.error('[Email] SMTP не настроен')
      return false
    }

    const transporter = await createTransporter()
    
    const content = `
      <p style="margin:0 0 24px;font-size:18px;font-weight:600;color:#fff;text-align:center;">ОС переустановлена</p>
      
      <div style="background:#1a1a1a;border-radius:12px;padding:20px;margin-bottom:24px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">🖥️</span>Сервер
            </td>
            <td style="padding:10px 0;font-size:14px;color:#fff;text-align:right;font-weight:500;">${data.serverName}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;border-top:1px solid #333;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">🌐</span>IP адрес
            </td>
            <td style="padding:10px 0;font-size:14px;color:#fff;text-align:right;font-family:monospace;border-top:1px solid #333;">${data.ipAddress || 'Назначается...'}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;border-top:1px solid #333;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">💿</span>Новая ОС
            </td>
            <td style="padding:10px 0;font-size:14px;color:#fff;text-align:right;border-top:1px solid #333;">${data.osName}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;border-top:1px solid #333;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">🔑</span>Новый пароль
            </td>
            <td style="padding:10px 0;font-size:14px;color:#10b981;text-align:right;font-family:monospace;border-top:1px solid #333;">${data.password}</td>
          </tr>
        </table>
      </div>
      
      <p style="margin:0;font-size:12px;color:#666;text-align:center;">Сохраните новый пароль в надёжном месте</p>
    `

    await transporter.sendMail({
      from: smtp.from,
      to: email,
      subject: `ОС переустановлена на ${data.serverName} — AyeroNode`,
      html: getEmailTemplate(content),
    })

    console.log(`[Email] VDS reinstalled notification sent to ${email}`)
    return true
  } catch (error) {
    console.error('[Email] Ошибка отправки:', error)
    return false
  }
}

export async function sendVdsPasswordChangedEmail(
  email: string,
  data: {
    serverName: string
    password: string
    ipAddress?: string
  }
): Promise<boolean> {
  try {
    const smtp = await getSmtpSettings()
    if (!smtp) {
      console.error('[Email] SMTP не настроен')
      return false
    }

    const transporter = await createTransporter()
    
    const ipRow = data.ipAddress 
      ? `<tr>
          <td style="padding:10px 0;font-size:13px;color:#666;border-top:1px solid #333;">
            <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">🌐</span>IP адрес
          </td>
          <td style="padding:10px 0;font-size:14px;color:#fff;text-align:right;font-family:monospace;border-top:1px solid #333;">${data.ipAddress}</td>
        </tr>`
      : ''
    
    const content = `
      <p style="margin:0 0 24px;font-size:18px;font-weight:600;color:#fff;text-align:center;">Пароль изменён</p>
      
      <div style="background:#1a1a1a;border-radius:12px;padding:20px;margin-bottom:24px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">🖥️</span>Сервер
            </td>
            <td style="padding:10px 0;font-size:14px;color:#fff;text-align:right;font-weight:500;">${data.serverName}</td>
          </tr>
          ${ipRow}
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;border-top:1px solid #333;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">🔑</span>Статус
            </td>
            <td style="padding:10px 0;font-size:14px;color:#10b981;text-align:right;font-family:monospace;border-top:1px solid #333;">Успешно обновлён</td>
          </tr>
        </table>
      </div>
      
      <p style="margin:0;font-size:12px;color:#666;text-align:center;">В целях безопасности пароли не пересылаются в открытом виде по почте.</p>
    `

    await transporter.sendMail({
      from: smtp.from,
      to: email,
      subject: `Пароль изменён на ${data.serverName} — AyeroNode`,
      html: getEmailTemplate(content),
    })

    console.log(`[Email] VDS password changed notification sent to ${email}`)
    return true
  } catch (error) {
    console.error('[Email] Ошибка отправки:', error)
    return false
  }
}

export async function sendVmManagerAccountEmail(
  email: string,
  data: {
    vmEmail: string
    vmPassword?: string
  }
): Promise<boolean> {
  try {
    const smtp = await getSmtpSettings()
    if (!smtp) {
      console.error('[Email] SMTP не настроен')
      return false
    }

    const transporter = await createTransporter()
    
    const panelUrl = process.env.VMMANAGER6_API_URL?.replace('/api', '') || ''
    
    const passwordRow = data.vmPassword 
      ? `<tr>
          <td style="padding:10px 0;font-size:13px;color:#666;border-top:1px solid #333;">
            <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">🔑</span>Пароль
          </td>
          <td style="padding:10px 0;font-size:14px;color:#10b981;text-align:right;font-family:monospace;border-top:1px solid #333;">${data.vmPassword}</td>
        </tr>`
      : ''
    
    const content = `
      <p style="margin:0 0 24px;font-size:18px;font-weight:600;color:#fff;text-align:center;">Доступ к VMManager</p>
      
      <p style="margin:0 0 24px;font-size:14px;color:#ccc;text-align:center;">Данные для входа в панель управления серверами VMManager</p>
      
      <div style="background:#1a1a1a;border-radius:12px;padding:20px;margin-bottom:24px;">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">📧</span>Email
            </td>
            <td style="padding:10px 0;font-size:14px;color:#fff;text-align:right;font-family:monospace;">${data.vmEmail}</td>
          </tr>
          ${passwordRow}
        </table>
      </div>

      <p style="margin:0 0 16px;text-align:center;">
        <a href="${panelUrl}" style="display:inline-block;background:#fff;color:#000;text-decoration:none;padding:14px 28px;border-radius:10px;font-weight:600;font-size:14px;">Открыть VMManager</a>
      </p>
      
      <p style="margin:0;font-size:12px;color:#666;text-align:center;">Сохраните эти данные в надёжном месте</p>
    `

    await transporter.sendMail({
      from: smtp.from,
      to: email,
      subject: 'Доступ к VMManager — AyeroNode',
      html: getEmailTemplate(content),
    })

    console.log(`[Email] VmManager account credentials sent to ${email}`)
    return true
  } catch (error) {
    console.error('[Email] Ошибка отправки:', error)
    return false
  }

}

export async function sendServicePaymentConfirmationEmail(
  email: string,
  data: {
    userName: string
    serviceName: string
    amount: number
    period: number
    expiresAt: Date
    serviceType: string
  }
): Promise<boolean> {
  try {
    const smtp = await getSmtpSettings()
    if (!smtp) {
      console.error('[Email] SMTP не настроен')
      return false
    }

    const transporter = await createTransporter()
    
    const content = `
      <p style="margin:0 0 24px;font-size:18px;font-weight:600;color:#fff;text-align:center;">Оплата успешно подтверждена!</p>
      
      <p style="margin:0 0 24px;font-size:15px;color:#999;text-align:center;">Здравствуйте, ${data.userName}!</p>
      <p style="margin:0 0 24px;font-size:14px;color:#ccc;text-align:center;">Ваш платёж за <strong style="color:#fff;">${data.serviceName}</strong> успешно обработан.</p>
      
      <div style="background:#1a1a1a;border-radius:12px;padding:20px;margin-bottom:24px;">
        <p style="margin:0 0 16px;font-size:13px;color:#666;">Детали:</p>
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">💰</span>Сумма
            </td>
            <td style="padding:10px 0;font-size:14px;color:#fff;text-align:right;font-weight:500;">${data.amount} ₽</td>
          </tr>
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;border-top:1px solid #333;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">📅</span>Период
            </td>
            <td style="padding:10px 0;font-size:14px;color:#fff;text-align:right;border-top:1px solid #333;">${data.period} мес.</td>
          </tr>
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;border-top:1px solid #333;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">⏰</span>Дата истечения
            </td>
            <td style="padding:10px 0;font-size:14px;color:#fff;text-align:right;border-top:1px solid #333;">${data.expiresAt.toLocaleDateString('ru-RU')}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;font-size:13px;color:#666;border-top:1px solid #333;">
              <span style="display:inline-block;width:20px;text-align:center;margin-right:8px;">⚙️</span>Статус
            </td>
            <td style="padding:10px 0;font-size:14px;color:#3b82f6;text-align:right;font-weight:500;border-top:1px solid #333;">Установка</td>
          </tr>
        </table>
      </div>
      
      <p style="margin:0 0 16px;font-size:14px;color:#ccc;text-align:center;">Сервис будет готов в ближайшее время. Вы получите уведомление, когда он будет активирован.</p>
      
      <p style="margin:0;font-size:13px;color:#666;text-align:center;">С уважением, Команда AyeroNode</p>
    `

    await transporter.sendMail({
      from: smtp.from,
      to: email,
      subject: `Оплата ${data.serviceName} подтверждена — AyeroNode`,
      html: getEmailTemplate(content),
    })

    console.log(`[Email] Service payment confirmation sent to ${email}`)
    return true
  } catch (error) {
    console.error('[Email] Ошибка отправки:', error)
    return false
  }
}

/**
 * Отправка произвольного системного уведомления на Email
 */
export async function sendCustomNotificationEmail(
  to: string,
  title: string,
  message: string,
  linkText?: string,
  linkUrl?: string
): Promise<boolean> {
  try {
    const smtp = await getSmtpSettings()
    if (!smtp) {
      console.warn('[Email] SMTP не настроен для отправки уведомлений')
      return false
    }

    const transporter = await createTransporter()
    
    // Санитизируем входные данные для защиты от HTML-инъекций в письме
    const safeTitle = escapeHtml(title)
    const safeLinkText = linkText ? escapeHtml(linkText) : 'Перейти на сайт'
    const safeLinkUrl = linkUrl && /^https?:\/\//i.test(linkUrl) ? linkUrl : null

    // Форматируем переносы строк в абзацы
    const formattedMessage = message
      .split('\n')
      .map(p => escapeHtml(p.trim()))
      .filter(Boolean)
      .map(p => `<p style="margin:0 0 14px;font-size:14px;color:#d1d5db;line-height:1.6;">${p}</p>`)
      .join('')

    const content = `
      <h2 style="margin:0 0 18px;font-size:20px;font-weight:700;color:#ffffff;line-height:1.3;">${safeTitle}</h2>
      
      <div style="margin:0 0 24px;">
        ${formattedMessage || `<p style="margin:0 0 14px;font-size:14px;color:#d1d5db;line-height:1.6;">${escapeHtml(message)}</p>`}
      </div>
      
      ${safeLinkUrl ? `
        <div style="text-align:center;margin:32px 0 24px;">
          <a href="${safeLinkUrl}" style="background:#ffffff;color:#000000;padding:12px 28px;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px;display:inline-block;box-shadow:0 4px 12px rgba(255,255,255,0.15);">
            ${safeLinkText}
          </a>
        </div>
      ` : ''}
      
      <div style="margin-top:28px;padding-top:16px;border-top:1px solid #27272a;text-align:center;">
        <p style="margin:0;font-size:12px;color:#71717a;">Это автоматическое уведомление от хостинга AyeroNode.</p>
      </div>
    `

    await transporter.sendMail({
      from: smtp.from,
      to,
      subject: `${title} — AyeroNode`,
      html: getEmailTemplate(content),
    })

    console.log(`[Email] Custom notification sent to ${to}`)
    return true
  } catch (error) {
    console.error(`[Email] Failed to send notification to ${to}:`, error)
    return false
  }
}

function escapeHtml(text: string): string {
  if (!text) return ''
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

/**
 * Ответ службы поддержки клиенту на email
 */
export async function sendSupportReplyEmail(
  to: string,
  data: {
    subject: string
    replyText: string
    senderName?: string | null
    originalMessage?: string
    ticketId?: string
  }
): Promise<boolean> {
  try {
    const smtp = await getSmtpSettings()
    if (!smtp) {
      console.warn('[Email] SMTP не настроен для отправки ответа поддержки')
      return false
    }

    const transporter = await createTransporter()

    const safeSubject = escapeHtml(data.subject)
    const safeSenderName = data.senderName ? escapeHtml(data.senderName) : null
    const safeOriginal = data.originalMessage ? escapeHtml(data.originalMessage) : null

    const formattedReply = data.replyText
      .split('\n')
      .map(p => escapeHtml(p.trim()))
      .filter(Boolean)
      .map(p => `<p style="margin:0 0 14px;font-size:14px;color:#f3f4f6;line-height:1.6;">${p}</p>`)
      .join('')

    const quoteOriginal = safeOriginal ? `
      <div style="margin-top:24px;padding:16px;background:#18181b;border-left:3px solid #6366f1;border-radius:6px;">
        <p style="margin:0 0 8px;font-size:12px;font-weight:600;color:#9ca3af;">Ваше исходное обращение:</p>
        <p style="margin:0;font-size:13px;color:#9ca3af;line-height:1.5;white-space:pre-wrap;">${safeOriginal}</p>
      </div>
    ` : ''

    const content = `
      <div style="margin-bottom:20px;">
        <span style="display:inline-block;padding:4px 10px;background:rgba(99,102,241,0.15);border:1px solid rgba(99,102,241,0.3);color:#818cf8;border-radius:6px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;">
          Служба поддержки AyeroNode
        </span>
      </div>

      <h2 style="margin:0 0 16px;font-size:18px;font-weight:700;color:#ffffff;line-height:1.4;">
        Ответ на обращение: ${safeSubject}
      </h2>

      <p style="margin:0 0 16px;font-size:14px;color:#9ca3af;">
        Здравствуйте${safeSenderName ? `, ${safeSenderName}` : ''}! Специалист поддержки ответил на ваш запрос:
      </p>

      <div style="margin:0 0 20px;padding:16px 20px;background:#1f1f23;border-radius:12px;border:1px solid #27272a;">
        ${formattedReply}
      </div>

      ${quoteOriginal}

      <div style="margin-top:28px;padding-top:16px;border-top:1px solid #27272a;text-align:center;">
        <p style="margin:0 0 6px;font-size:12px;color:#9ca3af;">
          Вы можете продолжить переписку, просто ответив на это письмо.
        </p>
        <p style="margin:0;font-size:11px;color:#71717a;">
          AyeroNode • support@ayeronode.pw • Работаем 24/7
        </p>
      </div>
    `

    const replySubject = data.subject.toLowerCase().startsWith('re:') ? data.subject : `Re: ${data.subject}`

    await transporter.sendMail({
      from: `AyeroNode Support <${smtp.from.includes('<') ? smtp.from.split('<')[1].replace('>', '') : (smtp.from || 'support@ayeronode.pw')}>`,
      to,
      replyTo: 'support@ayeronode.pw',
      subject: `${replySubject} [AyeroNode #${data.ticketId?.slice(-6) || 'Help'}]`,
      html: getEmailTemplate(content),
    })

    console.log(`[Email] Support reply sent to ${to}`)
    return true
  } catch (error) {
    console.error(`[Email] Failed to send support reply to ${to}:`, error)
    return false
  }
}
