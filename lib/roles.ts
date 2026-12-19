export type UserRole = 'USER' | 'SUPPORT' | 'CURATOR' | 'ADMIN'

export const STAFF_ROLES = ['SUPPORT', 'CURATOR', 'ADMIN'] as const
export const MANAGER_ROLES = ['CURATOR', 'ADMIN'] as const

export function isStaffRole(role: string | undefined | null): boolean {
  return !!role && (STAFF_ROLES as readonly string[]).includes(role)
}

export function isManagerRole(role: string | undefined | null): boolean {
  return !!role && (MANAGER_ROLES as readonly string[]).includes(role)
}

export const ROLE_LABELS: Record<string, string> = {
  USER: 'Пользователь',
  SUPPORT: 'Саппорт',
  CURATOR: 'Куратор',
  ADMIN: 'Администратор',
}

export function roleLabel(role: string | undefined | null): string {
  return ROLE_LABELS[role || 'USER'] || role || 'Пользователь'
}
