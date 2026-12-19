"use client"

import { useEffect, useMemo, useState } from "react"
import {
  AlertTriangle,
  CalendarClock,
  CheckSquare,
  Loader2,
  RefreshCw,
  Search,
  ShieldOff,
  Square,
  Trash2,
  Timer,
  User,
} from "lucide-react"
import { notify } from "@/lib/notify"

type ServiceType = "GAME" | "VDS" | "DEDICATED" | "DOMAIN" | "STORAGEBOX"

interface ExpiringItem {
  id: string
  type: ServiceType
  name: string
  status: string
  expiresAt: string | null
  price: number
  planName: string | null
  userId: string | null
  userEmail: string
  userName: string | null
}

const TYPE_LABELS: Record<ServiceType, string> = {
  GAME: "Игровой",
  VDS: "VDS",
  DEDICATED: "Дедик",
  DOMAIN: "Домен",
  STORAGEBOX: "StorageBox",
}

const TYPE_STYLES: Record<ServiceType, string> = {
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
}

const DAY_MS = 24 * 60 * 60 * 1000

function keyOf(item: ExpiringItem) {
  return `${item.type}:${item.id}`
}

function daysLeft(item: ExpiringItem): number | null {
  if (!item.expiresAt) return null
  return Math.ceil((new Date(item.expiresAt).getTime() - Date.now()) / DAY_MS)
}

function formatDate(value: string | null) {
  if (!value) return "—"
  return new Date(value).toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

export function AdminExpiringTab() {
  const [items, setItems] = useState<ExpiringItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<"expired" | "3" | "7" | "30" | "all">("7")
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/expiring", { cache: "no-store" })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error || "Ошибка загрузки")
      setItems(Array.isArray(data.items) ? data.items : [])
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Не удалось загрузить сроки")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const stats = useMemo(() => {
    const now = Date.now()
    let expired = 0
    let in3 = 0
    let in7 = 0
    let in30 = 0
    for (const item of items) {
      if (!item.expiresAt) continue
      const diff = new Date(item.expiresAt).getTime() - now
      if (diff < 0) expired += 1
      else {
        if (diff <= 3 * DAY_MS) in3 += 1
        if (diff <= 7 * DAY_MS) in7 += 1
        if (diff <= 30 * DAY_MS) in30 += 1
      }
    }
    return { expired, in3, in7, in30 }
  }, [items])

  const filtered = useMemo(() => {
    const now = Date.now()
    const query = search.trim().toLowerCase()
    return items.filter((item) => {
      if (query) {
        const haystack = `${item.name} ${item.userEmail} ${item.userName || ""} ${item.planName || ""}`.toLowerCase()
        if (!haystack.includes(query)) return false
      }
      if (filter === "all") return true
      if (!item.expiresAt) return false
      const diff = new Date(item.expiresAt).getTime() - now
      if (filter === "expired") return diff < 0
      return diff >= 0 && diff <= Number(filter) * DAY_MS
    })
  }, [items, search, filter])

  const allSelected = filtered.length > 0 && filtered.every((item) => selected.has(keyOf(item)))

  const toggleAll = () => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (allSelected) {
        for (const item of filtered) next.delete(keyOf(item))
      } else {
        for (const item of filtered) next.add(keyOf(item))
      }
      return next
    })
  }

  const toggleOne = (item: ExpiringItem) => {
    setSelected((prev) => {
      const next = new Set(prev)
      const key = keyOf(item)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const apply = async (action: "extend" | "suspend" | "delete", targets: ExpiringItem[], days = 30) => {
    if (targets.length === 0) return
    if (action === "delete") {
      if (!confirm(`Удалить выбранные услуги (${targets.length})? Они будут помечены как DELETED.`)) return
    }
    if (action === "suspend") {
      if (!confirm(`Приостановить выбранные услуги (${targets.length})?`)) return
    }

    setBusy(true)
    try {
      const res = await fetch("/api/admin/expiring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          days,
          items: targets.map((item) => ({ type: item.type, id: item.id })),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error || "Ошибка выполнения")

      const failed = Array.isArray(data.failed) ? data.failed.length : 0
      if (data.updated > 0) {
        const label =
          action === "extend"
            ? `Продлено на ${days} дн.: ${data.updated}`
            : action === "suspend"
              ? `Приостановлено: ${data.updated}`
              : `Удалено: ${data.updated}`
        notify.success(label)
      }
      if (failed > 0) notify.error(`Не удалось обработать: ${failed}`)

      setSelected(new Set())
      await load()
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Не удалось выполнить действие")
    } finally {
      setBusy(false)
    }
  }

  const selectedItems = items.filter((item) => selected.has(keyOf(item)))

  const summary = [
    { label: "Просрочено", value: stats.expired, tone: "text-red-500", filter: "expired" as const },
    { label: "До 3 дней", value: stats.in3, tone: "text-orange-500", filter: "3" as const },
    { label: "До 7 дней", value: stats.in7, tone: "text-amber-500", filter: "7" as const },
    { label: "До 30 дней", value: stats.in30, tone: "text-sky-500", filter: "30" as const },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">Сроки услуг</h1>
          <p className="text-sm text-muted-foreground">
            Игровые серверы, VDS, дедики, домены и StorageBox в одном списке
          </p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="size-9 rounded-xl bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
          title="Обновить"
        >
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {summary.map((card) => (
          <button
            key={card.label}
            onClick={() => setFilter(card.filter)}
            className={`rounded-2xl border p-4 text-left transition-all ${
              filter === card.filter
                ? "border-foreground/30 bg-accent/60"
                : "border-border bg-card hover:border-primary/30"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground font-medium">{card.label}</span>
              <CalendarClock className={`size-4 ${card.tone}`} />
            </div>
            <p className={`text-2xl font-bold ${card.tone}`}>{card.value}</p>
          </button>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="size-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Поиск по услуге, клиенту или тарифу..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-accent/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:bg-accent focus:ring-2 focus:ring-primary/50 transition-all"
          />
        </div>
        <div className="flex items-center gap-1 rounded-xl bg-accent/50 p-1 overflow-x-auto">
          {(
            [
              ["expired", "Просроченные"],
              ["3", "3 дня"],
              ["7", "7 дней"],
              ["30", "30 дней"],
              ["all", "Все"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                filter === value ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={toggleAll}
          className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-card text-xs font-medium text-muted-foreground hover:text-foreground transition-all"
        >
          {allSelected ? <CheckSquare className="size-4" /> : <Square className="size-4" />}
          {allSelected ? "Снять всё" : "Выбрать всё"}
        </button>
        <span className="text-xs text-muted-foreground">Выбрано: {selectedItems.length}</span>
        <div className="flex-1" />
        <button
          onClick={() => apply("extend", selectedItems, 30)}
          disabled={busy || selectedItems.length === 0}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 text-emerald-500 text-xs font-semibold hover:bg-emerald-500/25 disabled:opacity-40 transition-all"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Timer className="size-4" />}
          Продлить на 30 дней
        </button>
        <button
          onClick={() => apply("suspend", selectedItems)}
          disabled={busy || selectedItems.length === 0}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 text-amber-500 text-xs font-semibold hover:bg-amber-500/25 disabled:opacity-40 transition-all"
        >
          <ShieldOff className="size-4" />
          Приостановить
        </button>
        <button
          onClick={() => apply("delete", selectedItems)}
          disabled={busy || selectedItems.length === 0}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/15 text-red-500 text-xs font-semibold hover:bg-red-500/25 disabled:opacity-40 transition-all"
        >
          <Trash2 className="size-4" />
          Удалить
        </button>
      </div>

      <div className="rounded-2xl border border-border/80 bg-card/80 overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center text-muted-foreground">
            <Loader2 className="size-7 animate-spin mb-3" />
            <p className="text-sm">Загрузка услуг...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            <CalendarClock className="size-12 mx-auto mb-3 opacity-40" />
            <p className="text-sm">В выбранном периоде услуг нет</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filtered.map((item) => {
              const left = daysLeft(item)
              const isSelected = selected.has(keyOf(item))
              const expired = left !== null && left < 0
              return (
                <div
                  key={keyOf(item)}
                  className={`flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-3 transition-colors ${
                    isSelected ? "bg-primary/5" : "hover:bg-accent/40"
                  }`}
                >
                  <button
                    onClick={() => toggleOne(item)}
                    className="flex items-center justify-center size-8 shrink-0 text-muted-foreground hover:text-foreground"
                    title="Выбрать"
                  >
                    {isSelected ? <CheckSquare className="size-4 text-primary" /> : <Square className="size-4" />}
                  </button>

                  <div className="flex-1 min-w-0 grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_110px_130px] gap-2 sm:gap-4 items-center">
                    <div className="min-w-0 flex items-center gap-2">
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold uppercase shrink-0 ${TYPE_STYLES[item.type]}`}
                      >
                        {TYPE_LABELS[item.type]}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{item.planName || "Без тарифа"}</p>
                      </div>
                    </div>

                    <div className="min-w-0 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <User className="size-3.5 shrink-0" />
                      <span className="truncate">{item.userEmail}</span>
                    </div>

                    <div>
                      <span className="text-[11px] px-2 py-0.5 rounded-md bg-accent text-muted-foreground font-medium">
                        {STATUS_LABELS[item.status] || item.status}
                      </span>
                    </div>

                    <div className="text-right sm:text-left">
                      <p className={`text-xs font-semibold ${expired ? "text-red-500" : left !== null && left <= 7 ? "text-amber-500" : "text-foreground"}`}>
                        {expired
                          ? `Просрочено на ${Math.abs(left!)} дн.`
                          : left === null
                            ? "Без срока"
                            : `Осталось ${left} дн.`}
                      </p>
                      <p className="text-[11px] text-muted-foreground">{formatDate(item.expiresAt)}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 sm:pl-2 shrink-0">
                    <button
                      onClick={() => apply("extend", [item], 30)}
                      disabled={busy}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-500 text-[11px] font-semibold hover:bg-emerald-500/20 disabled:opacity-40 transition-all"
                      title="Продлить на 30 дней"
                    >
                      +30 дн.
                    </button>
                    {expired && <AlertTriangle className="size-3.5 text-red-500" />}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
