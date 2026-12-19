"use client"

import { useEffect, useMemo, useState } from "react"
import {
  Ban,
  CalendarDays,
  CheckCircle,
  CreditCard,
  Edit,
  History,
  Loader2,
  Mail,
  RefreshCw,
  Server,
  Shield,
  ShieldCheck,
  Sliders,
  Wallet,
  X,
  XCircle,
} from "lucide-react"
import { notify } from "@/lib/notify"

interface CardUser {
  id: string
  email: string
  name: string | null
  role: string
  balance: number
  isBanned?: boolean
  banReason?: string | null
}

interface AdminUserCardProps {
  user: CardUser
  onClose: () => void
  onChanged?: () => void
  onOpenLimits?: (user: any) => void
  onEdit?: (user: any) => void
}

interface ServiceItem {
  id: string
  type: "GAME" | "VDS" | "DEDICATED" | "DOMAIN" | "STORAGEBOX"
  name: string
  status: string
  expiresAt: string | null
  createdAt: string
  ipAddress?: string | null
  plan: { name: string; price: number } | null
}

interface DetailsResponse {
  user: CardUser & {
    emailVerified: boolean
    pterodactylId: number | null
    createdAt: string
    _count: {
      servers: number
      vdsServers: number
      dedicatedServers: number
      domains: number
      storageBoxes: number
    }
  }
  services: {
    servers: ServiceItem[]
    vdsServers: ServiceItem[]
    dedicatedServers: ServiceItem[]
    domains: ServiceItem[]
    storageBoxes: ServiceItem[]
  }
  transactions: {
    id: string
    type: string
    amount: number
    description: string
    status: string
    method: string
    createdAt: string
  }[]
  logs: { id: string; action: string; description: string; createdAt: string }[]
}

const TYPE_LABELS: Record<ServiceItem["type"], string> = {
  GAME: "Игровой",
  VDS: "VDS",
  DEDICATED: "Дедик",
  DOMAIN: "Домен",
  STORAGEBOX: "StorageBox",
}

const TYPE_STYLES: Record<ServiceItem["type"], string> = {
  GAME: "bg-violet-500/15 text-violet-500 border-violet-500/25",
  VDS: "bg-sky-500/15 text-sky-500 border-sky-500/25",
  DEDICATED: "bg-amber-500/15 text-amber-500 border-amber-500/25",
  DOMAIN: "bg-emerald-500/15 text-emerald-500 border-emerald-500/25",
  STORAGEBOX: "bg-cyan-500/15 text-cyan-500 border-cyan-500/25",
}

const STATUS_LABELS: Record<string, string> = {
  UNPAID: "Не оплачен",
  PENDING: "Ожидает",
  INSTALLING: "Установка",
  READY: "Готов",
  ACTIVE: "Активен",
  SUSPENDED: "Приостановлен",
  GRACE_PERIOD: "Льготный период",
  OFF: "Выключен",
  RESTARTING: "Перезагрузка",
  DELETED: "Удален",
}

const TRANSACTION_LABELS: Record<string, string> = {
  DEPOSIT: "Пополнение",
  PAYMENT: "Оплата",
  REFUND: "Возврат",
  BONUS: "Бонус",
  WITHDRAWAL: "Списание",
}

const DAY_MS = 24 * 60 * 60 * 1000

function formatDate(value: string | null | undefined) {
  if (!value) return "—"
  return new Date(value).toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function daysLeft(value: string | null) {
  if (!value) return null
  return Math.ceil((new Date(value).getTime() - Date.now()) / DAY_MS)
}

export function AdminUserCard({ user, onClose, onChanged, onOpenLimits, onEdit }: AdminUserCardProps) {
  const [data, setData] = useState<DetailsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/users/${user.id}/details`, { cache: "no-store" })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || "Ошибка загрузки")
      setData(json)
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Не удалось загрузить карточку")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [user.id])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  const services = useMemo(() => {
    if (!data) return [] as ServiceItem[]
    return [
      ...data.services.servers,
      ...data.services.vdsServers,
      ...data.services.dedicatedServers,
      ...data.services.domains,
      ...data.services.storageBoxes,
    ]
  }, [data])

  const activeServices = services.filter((s) => s.status === "ACTIVE" || s.status === "READY")
  const monthlyTotal = services.reduce((sum, s) => sum + (s.plan?.price ?? 0), 0)
  const profile = data?.user

  const toggleBan = async () => {
    if (!profile || profile.role === "ADMIN") return
    const next = !profile.isBanned
    let reason = profile.banReason || ""
    if (next) {
      const input = prompt(`Причина блокировки ${profile.email}:`, reason)
      if (input === null) return
      reason = input.trim()
      if (!confirm(`Заблокировать пользователя ${profile.email}?`)) return
    } else if (!confirm(`Разблокировать пользователя ${profile.email}?`)) {
      return
    }

    setBusy(true)
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: profile.id,
          isBanned: next,
          banReason: next ? reason : null,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error || "Не удалось изменить блокировку")
      notify.success(next ? "Пользователь заблокирован" : "Пользователь разблокирован")
      await load()
      onChanged?.()
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Ошибка")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex justify-end">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div className="relative h-full w-full max-w-2xl bg-background border-l border-border shadow-2xl overflow-y-auto animate-in slide-in-from-right duration-200">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 border-b border-border bg-background/95 backdrop-blur-xl">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-10 rounded-xl bg-accent border border-border flex items-center justify-center shrink-0">
              {user.role === "ADMIN" ? (
                <Shield className="size-5 text-red-500" />
              ) : (
                <span className="text-sm font-bold text-foreground">
                  {(user.name || user.email).slice(0, 1).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="font-heading text-base font-bold text-foreground truncate">
                  {user.name || user.email}
                </h2>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${
                    user.role === "ADMIN" ? "bg-red-500/15 text-red-500" : "bg-emerald-500/15 text-emerald-500"
                  }`}
                >
                  {user.role}
                </span>
                {user.isBanned && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-500 font-bold shrink-0">
                    BAN
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={load}
              disabled={loading}
              className="size-8 rounded-lg hover:bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-50"
              title="Обновить"
            >
              <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={onClose}
              className="size-8 rounded-lg hover:bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground"
              title="Закрыть"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {loading && !data ? (
          <div className="py-24 flex flex-col items-center text-muted-foreground">
            <Loader2 className="size-8 animate-spin mb-3" />
            <p className="text-sm">Загрузка карточки...</p>
          </div>
        ) : !profile ? (
          <div className="py-24 text-center text-muted-foreground">
            <XCircle className="size-12 mx-auto mb-3 opacity-40" />
            <p className="text-sm">Не удалось загрузить данные клиента</p>
          </div>
        ) : (
          <div className="p-5 space-y-5">
            {profile.isBanned && (
              <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3">
                <p className="text-xs font-semibold text-red-500 mb-1">Аккаунт заблокирован</p>
                <p className="text-xs text-red-500/80">{profile.banReason || "Причина не указана"}</p>
              </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl border border-border bg-card p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mb-1">
                  <Wallet className="size-3.5" /> Баланс
                </div>
                <p className="text-lg font-bold text-foreground">{profile.balance.toFixed(2)} ₽</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mb-1">
                  <Server className="size-3.5" /> Услуги
                </div>
                <p className="text-lg font-bold text-foreground">
                  {activeServices.length}
                  <span className="text-xs text-muted-foreground font-normal"> / {services.length}</span>
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mb-1">
                  <CreditCard className="size-3.5" /> Тарифы
                </div>
                <p className="text-lg font-bold text-foreground">{monthlyTotal.toLocaleString("ru-RU")} ₽</p>
              </div>
              <div className="rounded-xl border border-border bg-card p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mb-1">
                  <CalendarDays className="size-3.5" /> Регистрация
                </div>
                <p className="text-sm font-bold text-foreground">{formatDate(profile.createdAt)}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mr-auto">
                <Mail className="size-3.5" />
                {profile.emailVerified ? (
                  <span className="flex items-center gap-1 text-emerald-500">
                    <CheckCircle className="size-3.5" /> Email подтвержден
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-red-500">
                    <XCircle className="size-3.5" /> Email не подтвержден
                  </span>
                )}
              </div>
              {onEdit && (
                <button
                  onClick={() => {
                    onEdit(profile)
                    onClose()
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-xs font-medium text-foreground hover:bg-accent/70 transition-all"
                >
                  <Edit className="size-3.5" /> Изменить
                </button>
              )}
              {onOpenLimits && (
                <button
                  onClick={() => {
                    onOpenLimits(profile)
                    onClose()
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-xs font-medium text-foreground hover:bg-accent/70 transition-all"
                >
                  <Sliders className="size-3.5" /> Лимиты
                </button>
              )}
              {profile.role !== "ADMIN" && (
                <button
                  onClick={toggleBan}
                  disabled={busy}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all disabled:opacity-50 ${
                    profile.isBanned
                      ? "bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25"
                      : "bg-red-500/15 text-red-500 hover:bg-red-500/25"
                  }`}
                >
                  {profile.isBanned ? <ShieldCheck className="size-3.5" /> : <Ban className="size-3.5" />}
                  {profile.isBanned ? "Разблокировать" : "Заблокировать"}
                </button>
              )}
            </div>

            <section>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-foreground">Услуги</h3>
                <span className="text-xs text-muted-foreground">{services.length}</span>
              </div>
              {services.length === 0 ? (
                <div className="rounded-xl border border-border bg-card px-4 py-8 text-center text-xs text-muted-foreground">
                  У клиента нет активных услуг
                </div>
              ) : (
                <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
                  {services.map((service) => {
                    const left = daysLeft(service.expiresAt)
                    return (
                      <div
                        key={`${service.type}:${service.id}`}
                        className="flex items-center gap-3 px-4 py-2.5"
                      >
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold uppercase shrink-0 ${TYPE_STYLES[service.type]}`}
                        >
                          {TYPE_LABELS[service.type]}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-foreground truncate">{service.name}</p>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {service.plan?.name || "Без тарифа"}
                            {service.ipAddress ? ` • ${service.ipAddress}` : ""}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[11px] font-medium text-foreground">
                            {STATUS_LABELS[service.status] || service.status}
                          </p>
                          <p
                            className={`text-[10px] ${
                              left !== null && left < 0
                                ? "text-red-500"
                                : left !== null && left <= 7
                                  ? "text-amber-500"
                                  : "text-muted-foreground"
                            }`}
                          >
                            {left === null
                              ? "Без срока"
                              : left < 0
                                ? `Просрочено на ${Math.abs(left)} дн.`
                                : `${formatDate(service.expiresAt)} (${left} дн.)`}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            <section>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-foreground">Последние платежи</h3>
                <span className="text-xs text-muted-foreground">{data?.transactions.length ?? 0}</span>
              </div>
              {!data || data.transactions.length === 0 ? (
                <div className="rounded-xl border border-border bg-card px-4 py-8 text-center text-xs text-muted-foreground">
                  Платежей нет
                </div>
              ) : (
                <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
                  {data.transactions.slice(0, 10).map((transaction) => (
                    <div key={transaction.id} className="flex items-center gap-3 px-4 py-2.5">
                      <div
                        className={`size-7 rounded-lg flex items-center justify-center shrink-0 ${
                          transaction.amount >= 0
                            ? "bg-emerald-500/10 text-emerald-500"
                            : "bg-red-500/10 text-red-500"
                        }`}
                      >
                        <Wallet className="size-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">
                          {transaction.description || TRANSACTION_LABELS[transaction.type] || transaction.type}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {formatDateTime(transaction.createdAt)} • {transaction.method}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold shrink-0 ${
                          transaction.amount >= 0 ? "text-emerald-500" : "text-red-500"
                        }`}
                      >
                        {transaction.amount >= 0 ? "+" : ""}
                        {transaction.amount.toFixed(2)} ₽
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {data && data.logs.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-2">
                  <History className="size-3.5 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-foreground">История действий</h3>
                </div>
                <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
                  {data.logs.slice(0, 8).map((log) => (
                    <div key={log.id} className="px-4 py-2">
                      <p className="text-[11px] text-foreground">{log.description}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {formatDateTime(log.createdAt)} • {log.action}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
