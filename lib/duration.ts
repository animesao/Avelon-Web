export type DurationUnit = 'SECONDS' | 'MINUTES' | 'HOURS' | 'DAYS' | 'MONTHS' | 'YEARS'

export const DURATION_UNITS: { key: DurationUnit; label: string; short: string; multiplierMs: number }[] = [
  { key: 'SECONDS', label: 'Секунд(ы)', short: 'сек.', multiplierMs: 1000 },
  { key: 'MINUTES', label: 'Минут(ы)', short: 'мин.', multiplierMs: 60 * 1000 },
  { key: 'HOURS', label: 'Час(ов)', short: 'ч.', multiplierMs: 60 * 60 * 1000 },
  { key: 'DAYS', label: 'Дней', short: 'дн.', multiplierMs: 24 * 60 * 60 * 1000 },
  { key: 'MONTHS', label: 'Месяц(ев)', short: 'мес.', multiplierMs: 30 * 24 * 60 * 60 * 1000 },
  { key: 'YEARS', label: 'Год(а/лет)', short: 'г.', multiplierMs: 365 * 24 * 60 * 60 * 1000 },
]

export function durationToMs(value: number, unit?: string | null): number {
  const safeValue = Math.max(1, Number(value) || 30)
  const safeUnit = (unit || 'DAYS').toUpperCase() as DurationUnit
  const found = DURATION_UNITS.find(u => u.key === safeUnit)
  return safeValue * (found ? found.multiplierMs : 24 * 60 * 60 * 1000)
}

export function formatDurationRu(value?: number | null, unit?: string | null): string {
  const safeVal = Math.max(1, Number(value) || 30)
  const safeUnit = (unit || 'DAYS').toUpperCase() as DurationUnit

  switch (safeUnit) {
    case 'SECONDS':
      return `${safeVal} сек.`
    case 'MINUTES':
      return `${safeVal} мин.`
    case 'HOURS':
      return `${safeVal} ч.`
    case 'DAYS':
      return safeVal === 30 ? '1 месяц (30 дней)' : `${safeVal} дн.`
    case 'MONTHS':
      return `${safeVal} мес.`
    case 'YEARS':
      return `${safeVal} г.`
    default:
      return `${safeVal} дн.`
  }
}
