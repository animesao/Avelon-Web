"use client"

import { useEffect, useState } from "react"
import { notify } from "@/lib/notify"
import { CustomSelect } from "@/components/admin/custom-select"
import {
  RefreshCw, Plus, Trash2, Server, Cloud, KeyRound,
  CheckCircle2, Clock, Copy, MapPin, HardDrive, Cpu,
  CalendarPlus, Ban, Play, RotateCcw, Archive, Pencil
} from "lucide-react"

interface StockItem {
  id: string
  planId: string
  planName: string
  name: string | null
  ipAddress: string
  rootLogin: string
  osName: string | null
  location: string | null
  cpuModel: string | null
  cpuCores: number | null
  notes: string | null
  status: string
  assignedUserEmail: string | null
  assignedAt: string | null
  createdAt: string
  serverId: string | null
  serverName: string | null
  serverStatus: string | null
  expiresAt: string | null
  paidAmount: number | null
}

interface VdsPlanOption {
  id: string
  name: string
  price: number
  isActive: boolean
  vmPresetId?: number | null
}

export function AdminVdsStockTab() {
  const [plans, setPlans] = useState<VdsPlanOption[]>([])
  const [planId, setPlanId] = useState("")
  const [text, setText] = useState("")
  const [osName, setOsName] = useState("")
  const [location, setLocation] = useState("")
  const [cpuModel, setCpuModel] = useState("")
  const [cpuCores, setCpuCores] = useState("")
  const [stock, setStock] = useState<StockItem[]>([])
  const [stats, setStats] = useState({ total: 0, available: 0, assigned: 0, retired: 0 })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const [stockRes, plansRes] = await Promise.all([
        fetch("/api/admin/vds-stock", { cache: "no-store" }),
        fetch("/api/admin/plans", { cache: "no-store" }),
      ])
      if (stockRes.ok) {
        const data = await stockRes.json()
        setStock(Array.isArray(data.stock) ? data.stock : [])
        if (data.stats) setStats({ retired: 0, ...data.stats })
      }
      if (plansRes.ok) {
        const data = await plansRes.json()
        const list = Array.isArray(data) ? data : (Array.isArray(data.plans) ? data.plans : [])
        const vds = list.filter((p: any) => p.category === "VDS")
        setPlans(vds)
        const manualVds = vds.filter((p: any) => !p.vmPresetId)
        setPlanId(prev => (prev && manualVds.some((p: any) => p.id === prev)) ? prev : (manualVds[0]?.id || ""))
      }
    } catch (e) {
      console.error("[VDS Stock] load error:", e)
      setError("Не удалось загрузить склад")
    }
    setLoading(false)
  }

  useEffect(() => { void load() }, [])

  const addStock = async () => {
    if (!planId) { notify.error("Выберите тариф VDS"); return }
    if (!text.trim()) { notify.error("Вставьте данные VDS"); return }
    if (!cpuModel.trim() && !cpuCores.trim()) {
      notify.error("Укажите процессор (модель или количество vCPU)")
      return
    }
    if (cpuCores.trim() && (!Number.isFinite(Number(cpuCores.replace(",", "."))) || Number(cpuCores.replace(",", ".")) <= 0)) {
      notify.error("Некорректное количество vCPU")
      return
    }
    setSaving(true)
    setError(null)
    try {
      const res = await fetch("/api/admin/vds-stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, text, osName, location, cpuModel, cpuCores }),
      })
      const data = await res.json()
      if (!res.ok) {
        notify.error(data.error || "Не удалось добавить VDS")
      } else {
        notify.success(`Добавлено: ${data.created}${data.skipped ? `, пропущено: ${data.skipped}` : ""}`)
        if (Array.isArray(data.errors) && data.errors.length > 0) {
          setError(data.errors.join("\n"))
        }
        setText("")
        await load()
      }
    } catch (e) {
      console.error("[VDS Stock] add error:", e)
      notify.error("Ошибка сети")
    }
    setSaving(false)
  }

  const deleteItem = async (item: StockItem) => {
    if (!confirm(`Удалить ${item.ipAddress} со склада?`)) return
    setActionId(item.id)
    try {
      const res = await fetch("/api/admin/vds-stock", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        notify.success("Удалено со склада")
        await load()
      } else {
        notify.error(data.error || "Не удалось удалить")
      }
    } catch {
      notify.error("Ошибка сети")
    }
    setActionId(null)
  }

  const runAction = async (item: StockItem, action: "extend" | "suspend" | "unsuspend" | "delete" | "restore") => {
    let days: number | undefined

    if (action === "extend") {
      const raw = prompt(`На сколько дней продлить ${item.ipAddress}?`, "30")
      if (raw === null) return
      days = parseInt(raw, 10)
      if (!Number.isFinite(days) || days < 1) {
        notify.error("Укажите корректное количество дней")
        return
      }
    }

    if (action === "delete" && !confirm(`Удалить VDS ${item.ipAddress}? Клиент потеряет доступ, позиция останется в архиве.`)) return
    if (action === "suspend" && !confirm(`Заблокировать VDS ${item.ipAddress}?`)) return
    if (action === "restore" && !confirm(`Восстановить VDS ${item.ipAddress}?`)) return

    setActionId(item.id)
    try {
      const res = await fetch("/api/admin/vds-stock", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, action, days }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        notify.error(data.error || "Не удалось выполнить действие")
      } else {
        notify.success(
          action === "extend" ? `Продлено на ${data.days} дн.`
            : action === "suspend" ? "VDS заблокирован"
            : action === "unsuspend" ? "VDS разблокирован"
            : action === "restore" ? "VDS восстановлен"
            : "VDS удалён"
        )
        await load()
      }
    } catch {
      notify.error("Ошибка сети")
    }
    setActionId(null)
  }

  const editCpu = async (item: StockItem) => {
    const model = prompt(`Процессор для ${item.ipAddress} (модель):`, item.cpuModel || "")
    if (model === null) return
    const coresRaw = prompt(`Количество vCPU для ${item.ipAddress}:`, item.cpuCores ? String(item.cpuCores) : "")
    if (coresRaw === null) return

    const coresText = coresRaw.trim().replace(",", ".")
    const cores = coresText ? Number(coresText) : null
    if (coresText && (!Number.isFinite(cores) || (cores as number) <= 0)) {
      notify.error("Некорректное количество vCPU")
      return
    }
    if (!model.trim() && !cores) {
      notify.error("Укажите модель процессора или количество vCPU")
      return
    }

    setActionId(item.id)
    try {
      const res = await fetch("/api/admin/vds-stock", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, action: "update_cpu", cpuModel: model.trim(), cpuCores: cores }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        notify.error(data.error || "Не удалось обновить процессор")
      } else {
        notify.success("Процессор обновлён")
        await load()
      }
    } catch {
      notify.error("Ошибка сети")
    }
    setActionId(null)
  }

  const copy = (value: string, label: string) => {
    navigator.clipboard.writeText(value)
    notify.success(`${label} скопирован`)
  }

  const formatDate = (value: string | null) => {
    if (!value) return "—"
    return new Date(value).toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" })
  }

  const availablePlans = plans.filter(p => !p.vmPresetId)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">VDS склад</h1>
          <p className="text-sm text-muted-foreground">
            Готовые VDS для ручных тарифов: добавление, продление, блокировка и удаление
          </p>
        </div>
        <button
          onClick={() => void load()}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-card border border-border text-foreground text-sm hover:bg-accent transition-colors"
        >
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
          Обновить
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-border/80 bg-card/80 p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Server className="size-3.5" /> Всего</div>
          <p className="mt-1 text-2xl font-heading font-bold text-foreground">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
          <div className="flex items-center gap-2 text-xs text-emerald-500"><CheckCircle2 className="size-3.5" /> Свободно</div>
          <p className="mt-1 text-2xl font-heading font-bold text-emerald-500">{stats.available}</p>
        </div>
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4">
          <div className="flex items-center gap-2 text-xs text-amber-500"><Clock className="size-3.5" /> Выдано</div>
          <p className="mt-1 text-2xl font-heading font-bold text-amber-500">{stats.assigned}</p>
        </div>
        <div className="rounded-2xl border border-border/80 bg-card/80 p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Archive className="size-3.5" /> Архив</div>
          <p className="mt-1 text-2xl font-heading font-bold text-muted-foreground">{stats.retired}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-border/80 bg-card/80 p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Plus className="size-4 text-foreground" />
          <h2 className="font-heading font-semibold text-foreground">Добавить VDS на склад</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Тариф VDS</label>
            <CustomSelect
              size="md"
              options={availablePlans.map(p => ({ value: p.id, label: `${p.name} — ${p.price} ₽` }))}
              value={planId}
              onChange={setPlanId}
            />
            {plans.length > 0 && availablePlans.length === 0 && (
              <p className="text-[11px] text-amber-500">
                У всех VDS-тарифов задан пресет VMManager6. Для ручной выдачи создайте тариф без пресета.
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Процессор (модель)
            </label>
            <input
              value={cpuModel}
              onChange={e => setCpuModel(e.target.value)}
              placeholder="AMD Ryzen 9 5950X"
              className="w-full px-3 py-2.5 rounded-xl bg-accent/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              vCPU
            </label>
            <input
              type="number"
              min={0.5}
              step={0.5}
              value={cpuCores}
              onChange={e => setCpuCores(e.target.value)}
              placeholder="4"
              className="w-full px-3 py-2.5 rounded-xl bg-accent/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">ОС по умолчанию</label>
            <input
              value={osName}
              onChange={e => setOsName(e.target.value)}
              placeholder="Ubuntu 24.04"
              className="w-full px-3 py-2.5 rounded-xl bg-accent/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Локация</label>
            <input
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="Германия"
              className="w-full px-3 py-2.5 rounded-xl bg-accent/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Данные VDS — по одному серверу на строку
          </label>
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            rows={7}
            spellCheck={false}
            placeholder={"IP | логин | пароль | имя | ОС | локация | процессор | vCPU\n203.0.113.10 | root | MyStrongPass123 | vds-01 | Ubuntu 24.04 | Германия | AMD Ryzen 9 5950X | 4\n203.0.113.11 | root | AnotherPass456 | vds-02"}
            className="w-full px-3 py-3 rounded-xl bg-accent/50 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground/60 font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          <p className="text-[11px] text-muted-foreground">
            Формат: <span className="font-mono">IP | логин | пароль | имя | ОС | локация | процессор | vCPU</span>.
            Разделитель — <span className="font-mono">|</span>, <span className="font-mono">;</span> или табуляция.
            Обязательны IP, пароль и процессор (модель и/или vCPU). Логин по умолчанию <span className="font-mono">root</span>.
            Процессор и vCPU можно указать общими полями выше или отдельно для каждой строки.
          </p>
        </div>

        {error && (
          <pre className="whitespace-pre-wrap rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-[11px] text-amber-500 max-h-40 overflow-auto">{error}</pre>
        )}

        <div className="flex justify-end">
          <button
            onClick={() => void addStock()}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 disabled:opacity-50 transition-colors"
          >
            <Plus className="size-4" />
            {saving ? "Добавление..." : "Добавить на склад"}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border/80 bg-card/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-heading font-semibold text-foreground">Позиции склада</h2>
            <p className="text-[11px] text-muted-foreground">
              Блокировка меняет статус в биллинге — клиент видит VDS как «Приостановлен».
            </p>
          </div>
          <span className="text-xs text-muted-foreground">{stock.length} записей</span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">Загрузка...</div>
        ) : stock.length === 0 ? (
          <div className="p-10 text-center">
            <Cloud className="size-10 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-sm text-muted-foreground">Склад пуст. Добавьте первый VDS выше.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-accent/30">
                  <th className="px-4 py-3 text-left text-[11px] font-medium text-muted-foreground uppercase">IP</th>
                  <th className="px-4 py-3 text-left text-[11px] font-medium text-muted-foreground uppercase">Тариф</th>
                  <th className="px-4 py-3 text-left text-[11px] font-medium text-muted-foreground uppercase">Процессор</th>
                  <th className="px-4 py-3 text-left text-[11px] font-medium text-muted-foreground uppercase">Доступ</th>
                  <th className="px-4 py-3 text-left text-[11px] font-medium text-muted-foreground uppercase">ОС / локация</th>
                  <th className="px-4 py-3 text-left text-[11px] font-medium text-muted-foreground uppercase">Статус</th>
                  <th className="px-4 py-3 text-left text-[11px] font-medium text-muted-foreground uppercase">Клиент</th>
                  <th className="px-4 py-3 text-left text-[11px] font-medium text-muted-foreground uppercase">Оплачено до</th>
                  <th className="px-4 py-3 text-right text-[11px] font-medium text-muted-foreground uppercase">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {stock.map(item => {
                  const isBusy = actionId === item.id
                  const isAvailable = item.status === "AVAILABLE"
                  const isRetired = item.status === "RETIRED"
                  const isSuspended = item.serverStatus === "SUSPENDED"
                  const isDeleted = item.serverStatus === "DELETED"

                  return (
                    <tr key={item.id} className="hover:bg-accent/20 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-foreground">{item.ipAddress}</span>
                          <button onClick={() => copy(item.ipAddress, "IP")} className="text-muted-foreground hover:text-foreground" title="Скопировать IP">
                            <Copy className="size-3.5" />
                          </button>
                        </div>
                        {item.name && <p className="text-[11px] text-muted-foreground">{item.name}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-muted-foreground">{item.planName}</div>
                        {item.serverName && <p className="text-[11px] text-muted-foreground/70">{item.serverName}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-xs font-mono">
                          <Cpu className="size-3.5 text-muted-foreground" />
                          {item.cpuCores ? (
                            <span className="text-foreground">{item.cpuCores} vCPU</span>
                          ) : (
                            <span className="text-amber-500">не указан</span>
                          )}
                          <button
                            onClick={() => void editCpu(item)}
                            disabled={isBusy}
                            className="text-muted-foreground hover:text-foreground disabled:opacity-50"
                            title="Изменить процессор"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                        </div>
                        {item.cpuModel && <p className="text-[11px] text-muted-foreground mt-0.5">{item.cpuModel}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                          <KeyRound className="size-3.5" />
                          {item.rootLogin}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        <div>{item.osName || "—"}</div>
                        {item.location && (
                          <div className="flex items-center gap-1 mt-0.5"><MapPin className="size-3" /> {item.location}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {isAvailable ? (
                          <span className="inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-500">
                            <CheckCircle2 className="size-3" /> Свободен
                          </span>
                        ) : isRetired || isDeleted ? (
                          <span className="inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-full bg-zinc-500/10 text-muted-foreground">
                            <Archive className="size-3" /> Удалён
                          </span>
                        ) : isSuspended ? (
                          <span className="inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-full bg-red-500/10 text-red-400">
                            <Ban className="size-3" /> Заблокирован
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-full bg-amber-500/10 text-amber-500">
                            <Clock className="size-3" /> Выдан
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {item.assignedUserEmail || "—"}
                        {item.assignedAt && (
                          <div className="text-[11px] text-muted-foreground/70">{formatDate(item.assignedAt)}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {item.expiresAt ? (
                          <span className={isSuspended || isDeleted ? "text-muted-foreground" : "text-foreground font-mono"}>
                            {formatDate(item.expiresAt)}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          {isAvailable && (
                            <button
                              onClick={() => void deleteItem(item)}
                              disabled={isBusy}
                              className="size-8 rounded-lg hover:bg-red-500/15 text-muted-foreground hover:text-red-500 inline-flex items-center justify-center transition-colors disabled:opacity-50"
                              title="Удалить со склада"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          )}

                          {!isAvailable && !isRetired && !isDeleted && (
                            <>
                              <button
                                onClick={() => void runAction(item, "extend")}
                                disabled={isBusy}
                                className="size-8 rounded-lg hover:bg-emerald-500/15 text-muted-foreground hover:text-emerald-500 inline-flex items-center justify-center transition-colors disabled:opacity-50"
                                title="Продлить"
                              >
                                <CalendarPlus className="size-4" />
                              </button>
                              {isSuspended ? (
                                <button
                                  onClick={() => void runAction(item, "unsuspend")}
                                  disabled={isBusy}
                                  className="size-8 rounded-lg hover:bg-blue-500/15 text-muted-foreground hover:text-blue-500 inline-flex items-center justify-center transition-colors disabled:opacity-50"
                                  title="Разблокировать"
                                >
                                  <Play className="size-4" />
                                </button>
                              ) : (
                                <button
                                  onClick={() => void runAction(item, "suspend")}
                                  disabled={isBusy}
                                  className="size-8 rounded-lg hover:bg-amber-500/15 text-muted-foreground hover:text-amber-500 inline-flex items-center justify-center transition-colors disabled:opacity-50"
                                  title="Заблокировать"
                                >
                                  <Ban className="size-4" />
                                </button>
                              )}
                              <button
                                onClick={() => void runAction(item, "delete")}
                                disabled={isBusy}
                                className="size-8 rounded-lg hover:bg-red-500/15 text-muted-foreground hover:text-red-500 inline-flex items-center justify-center transition-colors disabled:opacity-50"
                                title="Удалить VDS"
                              >
                                <Trash2 className="size-4" />
                              </button>
                            </>
                          )}

                          {(isRetired || isDeleted) && (
                            <button
                              onClick={() => void runAction(item, "restore")}
                              disabled={isBusy}
                              className="size-8 rounded-lg hover:bg-blue-500/15 text-muted-foreground hover:text-blue-500 inline-flex items-center justify-center transition-colors disabled:opacity-50"
                              title="Восстановить"
                            >
                              <RotateCcw className="size-4" />
                            </button>
                          )}

                          {!isAvailable && !isRetired && !isDeleted && (
                            <span className="text-[10px] text-muted-foreground/60 ml-1">
                              {item.paidAmount ? `${item.paidAmount} ₽` : ""}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
