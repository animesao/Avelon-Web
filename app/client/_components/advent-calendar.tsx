"use client"

import { useEffect, useMemo, useState } from "react"
import { CalendarDays, Check, Gift, Loader2, Lock, ChevronRight } from "lucide-react"
import { notify } from "@/lib/notify"

interface AdventClaim {
  day: number
  amount: number
  createdAt?: string
}

interface AdventData {
  year: number
  month: number
  today: number
  isDecember: boolean
  daysInMonth: number
  claimed: AdventClaim[]
  claimedDays: number[]
  canClaimToday: boolean
  totalClaimed: number
}

interface AdventCalendarProps {
  onClaimed?: () => void | Promise<void>
}

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]

export function AdventCalendar({ onClaimed }: AdventCalendarProps) {
  const [data, setData] = useState<AdventData | null>(null)
  const [loading, setLoading] = useState(true)
  const [claiming, setClaiming] = useState(false)

  const load = async () => {
    try {
      const res = await fetch("/api/user/advent", { cache: "no-store" })
      if (res.ok) setData(await res.json())
    } catch {}
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const claim = async () => {
    if (!data?.canClaimToday || claiming) return
    setClaiming(true)
    try {
      const res = await fetch("/api/user/advent", { method: "POST" })
      const result = await res.json().catch(() => ({}))
      if (res.ok) {
        notify.success(`Подарок ${result.amount} ₽ зачислен на баланс`)
        await load()
        await onClaimed?.()
      } else {
        notify.error(result.error || "Не удалось получить подарок")
      }
    } catch {
      notify.error("Ошибка сети")
    }
    setClaiming(false)
  }

  const claimedMap = useMemo(() => new Map((data?.claimed || []).map((i) => [i.day, i.amount])), [data])
  const daysInMonth = data?.daysInMonth || 31
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  const claimedCount = data?.claimedDays?.length || 0
  const progress = Math.round((claimedCount / daysInMonth) * 100)

  // December 2026 starts on Tuesday? We'll compute based on year/month when possible.
  const leadingEmpty = useMemo(() => {
    const year = data?.year || new Date().getFullYear()
    const month = (data?.month || 12) - 1
    const first = new Date(year, month, 1)
    const js = first.getDay() // 0 Sun
    return (js + 6) % 7 // Monday-based
  }, [data?.year, data?.month])

  const todayAmount = data?.today ? claimedMap.get(data.today) : undefined

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      <div className="p-5 sm:p-6 border-b border-border bg-gradient-to-r from-amber-500/10 via-transparent to-emerald-500/10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-2xl bg-amber-500/15 border border-amber-500/20 flex items-center justify-center text-amber-500">
              <CalendarDays className="size-5" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Декабрь {data?.year || 2026}</p>
              <h3 className="font-heading text-xl font-bold text-foreground mt-0.5">Адвент-календарь</h3>
              <p className="text-sm text-muted-foreground mt-1">Открывай подарок каждый день и получай бонус на баланс.</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="min-w-[140px]">
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                <span>Прогресс</span>
                <span className="text-foreground font-medium">{claimedCount}/{daysInMonth}</span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-background/70 border border-border text-right">
              <div className="text-[11px] text-muted-foreground">Получено</div>
              <div className="font-heading text-lg font-bold text-foreground">{data?.totalClaimed || 0} ₽</div>
            </div>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {loading ? (
          <div className="py-14 flex items-center justify-center text-muted-foreground"><Loader2 className="size-5 animate-spin" /></div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_280px] gap-6">
            <div>
              <div className="grid grid-cols-7 gap-2 mb-2">
                {WEEKDAYS.map((d) => (
                  <div key={d} className="text-center text-[11px] font-medium text-muted-foreground py-1">{d}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: leadingEmpty }).map((_, i) => (
                  <div key={`e-${i}`} className="min-h-[72px] sm:min-h-[84px] rounded-xl border border-transparent" />
                ))}
                {days.map((day) => {
                  const amount = claimedMap.get(day)
                  const isClaimed = typeof amount === "number"
                  const isToday = !!data?.isDecember && data.today === day
                  const isFuture = !!data?.isDecember && day > data.today
                  const isMissed = !!data?.isDecember && day < data.today && !isClaimed
                  const isLocked = !data?.isDecember

                  let cls = "bg-muted/20 border-border text-muted-foreground"
                  if (isClaimed) cls = "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                  else if (isToday) cls = "bg-amber-500/10 border-amber-500/40 text-amber-300 ring-1 ring-amber-500/30"
                  else if (isFuture) cls = "bg-background border-border/70 text-muted-foreground"
                  else if (isMissed || isLocked) cls = "bg-muted/10 border-border/50 text-muted-foreground/50"

                  return (
                    <div key={day} className={`min-h-[72px] sm:min-h-[84px] rounded-xl border p-2 sm:p-2.5 flex flex-col justify-between ${cls}`}>
                      <div className="flex items-start justify-between gap-1">
                        <span className="text-xs font-mono">{day}</span>
                        {isClaimed ? <Check className="size-3.5" /> : isToday ? <Gift className="size-3.5" /> : (isFuture || isMissed || isLocked) ? <Lock className="size-3 opacity-50" /> : null}
                      </div>
                      <div>
                        {isClaimed ? (
                          <div className="font-heading text-base sm:text-lg font-bold leading-none">+{amount} ₽</div>
                        ) : isToday ? (
                          <div className="text-[11px] sm:text-xs font-semibold leading-tight">Подарок<br/>доступен</div>
                        ) : isFuture ? (
                          <div className="text-[11px] leading-tight opacity-70">Скоро</div>
                        ) : isMissed ? (
                          <div className="text-[11px] leading-tight opacity-60">Пропущен</div>
                        ) : (
                          <div className="text-[11px] leading-tight opacity-60">Закрыто</div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-muted/20 p-4 sm:p-5 flex flex-col justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Сегодня</p>
                <div className="mt-2 font-heading text-3xl font-bold text-foreground">
                  {data?.isDecember ? `${data.today} декабря` : "—"}
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  {!data?.isDecember
                    ? "Календарь откроется 1 декабря."
                    : data?.canClaimToday
                      ? "Нажми кнопку, чтобы открыть сегодняшний подарок."
                      : todayAmount
                        ? `Подарок за сегодня уже получен: +${todayAmount} ₽.`
                        : "Сегодняшний подарок недоступен."}
                </p>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl border border-border bg-background/60 p-3 text-sm">
                  <div className="flex items-center justify-between text-muted-foreground"><span>Открыто дней</span><span className="text-foreground font-medium">{claimedCount}</span></div>
                  <div className="flex items-center justify-between text-muted-foreground mt-2"><span>Всего получено</span><span className="text-foreground font-medium">{data?.totalClaimed || 0} ₽</span></div>
                </div>

                <button
                  type="button"
                  onClick={claim}
                  disabled={!data?.canClaimToday || claiming}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-foreground px-4 py-3 text-sm font-semibold text-background hover:bg-foreground/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {claiming ? <Loader2 className="size-4 animate-spin" /> : <Gift className="size-4" />}
                  {data?.canClaimToday ? "Открыть подарок" : todayAmount ? "Уже получено" : "Недоступно"}
                  {!claiming && data?.canClaimToday && <ChevronRight className="size-4" />}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
