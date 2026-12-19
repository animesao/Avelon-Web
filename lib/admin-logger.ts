import { prisma } from '@/lib/db'
import { headers } from 'next/headers'

export type AdminLogAction = 
  | 'USER_LOGIN'
  | 'USER_LOGOUT' 
  | 'USER_REGISTER'
  | 'BALANCE_ADD'
  | 'BALANCE_SUBTRACT'
  | 'SERVER_CREATE'
  | 'SERVER_DELETE'
  | 'SERVER_SUSPEND'
  | 'SERVER_UNSUSPEND'
  | 'VDS_CREATE'
  | 'VDS_DELETE'
  | 'VDS_SUSPEND'
  | 'VDS_UNSUSPEND'
  | 'DEDICATED_CREATE'
  | 'DEDICATED_DELETE'
  | 'DEDICATED_SUSPEND'
  | 'DEDICATED_UNSUSPEND'
  | 'DOMAIN_CREATE'
  | 'DOMAIN_DELETE'
  | 'DOMAIN_SUSPEND'
  | 'DOMAIN_UNSUSPEND'
  | 'STORAGEBOX_CREATE'
  | 'STORAGEBOX_DELETE'
  | 'STORAGEBOX_SUSPEND'
  | 'STORAGEBOX_UNSUSPEND'
  | 'ADMIN_LOGIN'
  | 'ADMIN_LOGOUT'
  | 'SETTINGS_UPDATE'
  | 'PLAN_CREATE'
  | 'PLAN_UPDATE'
  | 'PLAN_DELETE'
  | 'USER_UPDATE'
  | 'USER_DELETE'
  | 'LOCATION_CREATE'
  | 'LOCATION_UPDATE'
  | 'LOCATION_DELETE'
  | 'PTERODACTYL_ACCOUNT_CREATE'
  | 'PTERODACTYL_ACCOUNT_LINK'
  | 'PTERODACTYL_PASSWORD_RESET'
  | 'PTERODACTYL_ACCOUNT_DELETE'
  | 'PTERODACTYL_ACTION_FAILED'

interface LogParams {
  action: AdminLogAction
  description: string
  userId?: string
  adminId?: string
  metadata?: Record<string, any>
  ipAddress?: string
  userAgent?: string
}

export async function logAdminAction({
  action,
  description,
  userId,
  adminId,
  metadata,
  ipAddress,
  userAgent
}: LogParams) {
  try {
    if (!ipAddress || !userAgent) {
      try {
        const headersList = await headers()
        ipAddress = ipAddress || headersList.get('x-forwarded-for') || headersList.get('x-real-ip') || 'unknown'
        userAgent = userAgent || headersList.get('user-agent') || 'unknown'
      } catch {
        ipAddress = ipAddress || 'unknown'
        userAgent = userAgent || 'unknown'
      }
    }

    await prisma.adminLog.create({
      data: {
        action,
        description,
        userId,
        adminId,
        metadata: metadata ? JSON.stringify(metadata) : null,
        ipAddress,
        userAgent
      }
    })
  } catch (error) {
    console.error('Failed to log admin action:', error)
  }
}

export const adminLogger = {
  userLogin: (userId: string, ipAddress?: string, userAgent?: string) =>
    logAdminAction({
      action: 'USER_LOGIN',
      description: 'Пользователь вошел в систему',
      userId,
      ipAddress,
      userAgent
    }),

  userRegister: (userId: string, email: string, ipAddress?: string, userAgent?: string) =>
    logAdminAction({
      action: 'USER_REGISTER',
      description: `Зарегистрирован новый пользователь: ${email}`,
      userId,
      ipAddress,
      userAgent
    }),

  balanceAdd: (userId: string, adminId: string, amount: number, reason: string) =>
    logAdminAction({
      action: 'BALANCE_ADD',
      description: `Пополнен баланс на ${amount} ₽. Причина: ${reason}`,
      userId,
      adminId,
      metadata: { amount, reason }
    }),

  balanceSubtract: (userId: string, adminId: string, amount: number, reason: string) =>
    logAdminAction({
      action: 'BALANCE_SUBTRACT',
      description: `Списан баланс на ${amount} ₽. Причина: ${reason}`,
      userId,
      adminId,
      metadata: { amount, reason }
    }),

  planCreate: (adminId: string, planName: string, price: number) =>
    logAdminAction({
      action: 'PLAN_CREATE',
      description: `Создан новый тариф "${planName}" за ${price} ₽`,
      adminId,
      metadata: { planName, price }
    }),

  planUpdate: (adminId: string, planName: string, changes: Record<string, any>) =>
    logAdminAction({
      action: 'PLAN_UPDATE',
      description: `Обновлен тариф "${planName}"`,
      adminId,
      metadata: { planName, changes }
    }),

  planDelete: (adminId: string, planName: string) =>
    logAdminAction({
      action: 'PLAN_DELETE',
      description: `Удален тариф "${planName}"`,
      adminId,
      metadata: { planName }
    }),

  serverCreate: (userId: string, serverId: string, serverName: string, planName: string) =>
    logAdminAction({
      action: 'SERVER_CREATE',
      description: `Создан сервер "${serverName}" (план: ${planName})`,
      userId,
      metadata: { serverId, serverName, planName }
    }),

  serverDelete: (userId: string, adminId: string, serverId: string, serverName: string) =>
    logAdminAction({
      action: 'SERVER_DELETE',
      description: `Удален сервер "${serverName}"`,
      userId,
      adminId,
      metadata: { serverId, serverName }
    }),

  vdsCreate: (userId: string, vdsId: string, vdsName: string, planName: string) =>
    logAdminAction({
      action: 'VDS_CREATE',
      description: `Создан VDS "${vdsName}" (план: ${planName})`,
      userId,
      metadata: { vdsId, vdsName, planName }
    }),

  adminLogin: (adminId: string, ipAddress?: string, userAgent?: string) =>
    logAdminAction({
      action: 'ADMIN_LOGIN',
      description: 'Администратор вошел в систему',
      adminId,
      ipAddress,
      userAgent
    }),

  settingsUpdate: (adminId: string, setting: string, oldValue: any, newValue: any) =>
    logAdminAction({
      action: 'SETTINGS_UPDATE',
      description: `Изменена настройка "${setting}"`,
      adminId,
      metadata: { setting, oldValue, newValue }
    }),

  locationCreate: (adminId: string, locationName: string, countryCode: string) =>
    logAdminAction({
      action: 'LOCATION_CREATE',
      description: `Создана локация "${locationName}" (${countryCode.toUpperCase()})`,
      adminId,
      metadata: { locationName, countryCode }
    }),

  locationUpdate: (adminId: string, locationName: string, changes: Record<string, any>) =>
    logAdminAction({
      action: 'LOCATION_UPDATE',
      description: `Обновлена локация "${locationName}"`,
      adminId,
      metadata: { locationName, changes }
    }),

  locationDelete: (adminId: string, locationName: string) =>
    logAdminAction({
      action: 'LOCATION_DELETE',
      description: `Удалена локация "${locationName}"`,
      adminId,
      metadata: { locationName }
    }),

  serverSuspend: (adminId: string, serverId: string, serverName: string, userId?: string) =>
    logAdminAction({
      action: 'SERVER_SUSPEND',
      description: `Приостановлен сервер "${serverName}"`,
      adminId,
      userId,
      metadata: { serverId, serverName }
    }),

  serverUnsuspend: (adminId: string, serverId: string, serverName: string, userId?: string) =>
    logAdminAction({
      action: 'SERVER_UNSUSPEND',
      description: `Возобновлен сервер "${serverName}"`,
      adminId,
      userId,
      metadata: { serverId, serverName }
    }),

  serverTransfer: (adminId: string, serverId: string, serverName: string, fromNode: string, toNode: string, userId?: string) =>
    logAdminAction({
      action: 'SETTINGS_UPDATE',
      description: `Перенос сервера "${serverName}" с ноды "${fromNode}" на ноду "${toNode}"`,
      adminId,
      userId,
      metadata: { serverId, serverName, fromNode, toNode }
    }),

  vdsDelete: (adminId: string, vdsId: string, vdsName: string, userId?: string) =>
    logAdminAction({
      action: 'VDS_DELETE',
      description: `Удален VDS сервер "${vdsName}"`,
      adminId,
      userId,
      metadata: { vdsId, vdsName }
    }),

  userDelete: (adminId: string, deletedUserId: string, email: string) =>
    logAdminAction({
      action: 'USER_DELETE',
      description: `Удален пользователь: ${email} (${deletedUserId})`,
      adminId,
      metadata: { deletedUserId, email }
    }),

  userUpdate: (adminId: string, targetUserId: string, changes: Record<string, any>) =>
    logAdminAction({
      action: 'USER_UPDATE',
      description: `Обновлены данные пользователя ${targetUserId}`,
      adminId,
      userId: targetUserId,
      metadata: { targetUserId, changes }
    }),

  userSelfDelete: (userId: string, email: string, metadata?: Record<string, any>) =>
    logAdminAction({
      action: 'USER_DELETE',
      description: `Пользователь самостоятельно удалил аккаунт: ${email} (${userId})`,
      userId,
      metadata: { userId, email, selfDelete: true, ...metadata }
    }),

  pterodactylAccountCreate: (userId: string, email: string, pterodactylId: number, username: string) =>
    logAdminAction({
      action: 'PTERODACTYL_ACCOUNT_CREATE',
      description: `Создан аккаунт Pterodactyl: ${username} (${email}, panel ID: ${pterodactylId})`,
      userId,
      metadata: { pterodactylId, email, username }
    }),

  pterodactylAccountLink: (userId: string, email: string, pterodactylId: number, username: string) =>
    logAdminAction({
      action: 'PTERODACTYL_ACCOUNT_LINK',
      description: `Привязан существующий аккаунт Pterodactyl: ${username} (${email}, panel ID: ${pterodactylId})`,
      userId,
      metadata: { pterodactylId, email, username }
    }),

  pterodactylPasswordReset: (userId: string, email: string, pterodactylId: number) =>
    logAdminAction({
      action: 'PTERODACTYL_PASSWORD_RESET',
      description: `Сброшен пароль от панели Pterodactyl: ${email} (panel ID: ${pterodactylId})`,
      userId,
      metadata: { pterodactylId, email }
    }),

  pterodactylAccountDelete: (userId: string, email: string, pterodactylId: number, metadata?: Record<string, any>) =>
    logAdminAction({
      action: 'PTERODACTYL_ACCOUNT_DELETE',
      description: `Удалён аккаунт Pterodactyl: ${email} (panel ID: ${pterodactylId})`,
      userId,
      metadata: { pterodactylId, email, ...metadata }
    }),

  pterodactylActionFailed: (
    userId: string | undefined,
    email: string,
    operation: string,
    reason: string,
    metadata?: Record<string, any>
  ) =>
    logAdminAction({
      action: 'PTERODACTYL_ACTION_FAILED',
      description: `Ошибка операции Pterodactyl (${operation}) для ${email}: ${reason}`,
      userId,
      metadata: { operation, email, reason, ...metadata }
    })
}
