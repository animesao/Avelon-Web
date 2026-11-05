"use client"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { CustomSelect } from "@/components/admin/custom-select"
import { notify } from "@/lib/notify"
import { 
  Gift, Plus, Trash2, Edit, Save, X, Eye, EyeOff, 
  Copy, Check, Percent, Coins, Calendar, Search, ArrowUpDown, Tag
} from "lucide-react"

export interface PromoCode {
  id: string
  code: string
  type: 'DISCOUNT' | 'BALANCE'
  value: number
  maxUses: number | null
  usedCount: number
  minAmount: number | null
  expiresAt: string | null
  isActive: boolean
  createdAt: string
  _count: { usages: number }
}

interface AdminPromosTabProps {
  promos: PromoCode[]
  onRefresh: () => void
}

export function AdminPromosTab({ promos, onRefresh }: AdminPromosTabProps) {
  const [mounted, setMounted] = useState(false)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (showModal) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
    }
    return () => {
      document.body.style.overflow = ""
    }
  }, [showModal])
  const [editingPromo, setEditingPromo] = useState<PromoCode | null>(null)
  const [search, setSearch] = useState("")
  const [filterType, setFilterType] = useState<"ALL" | "DISCOUNT" | "BALANCE">("ALL")
  const [filterStatus, setFilterStatus] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL")
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  // Form state
  const [formCode, setFormCode] = useState("")
  const [formType, setFormType] = useState<'DISCOUNT' | 'BALANCE'>('DISCOUNT')
  const [formValue, setFormValue] = useState<number | string>(10)
  const [formMaxUses, setFormMaxUses] = useState<number | string>("")
  const [formMinAmount, setFormMinAmount] = useState<number | string>("")
  const [formExpiresAt, setFormExpiresAt] = useState("")
  const [formIsActive, setFormIsActive] = useState(true)

  const openCreateModal = () => {
    setEditingPromo(null)
    setFormCode("")
    setFormType("DISCOUNT")
    setFormValue(10)
    setFormMaxUses("")
    setFormMinAmount("")
    setFormExpiresAt("")
    setFormIsActive(true)
    setShowModal(true)
  }

  const openEditModal = (promo: PromoCode) => {
    setEditingPromo(promo)
    setFormCode(promo.code)
    setFormType(promo.type)
    setFormValue(promo.value)
    setFormMaxUses(promo.maxUses ?? "")
    setFormMinAmount(promo.minAmount ?? "")
    setFormExpiresAt(promo.expiresAt ? promo.expiresAt.substring(0, 10) : "")
    setFormIsActive(promo.isActive)
    setShowModal(true)
  }

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    notify.success(`Промокод ${text} скопирован`)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formCode.trim()) {
      notify.error("Введите код промокода")
      return
    }

    setLoading(true)
    try {
      const payload: any = {
        code: formCode.trim().toUpperCase(),
        type: formType,
        value: Number(formValue) || 0,
        maxUses: formMaxUses ? Number(formMaxUses) : null,
        minAmount: formMinAmount ? Number(formMinAmount) : null,
        expiresAt: formExpiresAt ? new Date(formExpiresAt).toISOString() : null,
        isActive: formIsActive,
      }

      if (editingPromo) {
        payload.id = editingPromo.id
      }

      const res = await fetch("/api/admin/promos", {
        method: editingPromo ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (res.ok) {
        notify.success(editingPromo ? "Промокод успешно обновлён" : "Промокод создан")
        setShowModal(false)
        onRefresh()
      } else {
        notify.error(data.error || "Не удалось сохранить промокод")
      }
    } catch {
      notify.error("Ошибка при сохранении")
    } finally {
      setLoading(false)
    }
  }

  const togglePromoStatus = async (promo: PromoCode) => {
    try {
      const res = await fetch("/api/admin/promos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: promo.id, isActive: !promo.isActive }),
      })
      if (res.ok) {
        notify.success(promo.isActive ? "Промокод деактивирован" : "Промокод активирован")
        onRefresh()
      } else {
        const d = await res.json()
        notify.error(d.error || "Ошибка изменения статуса")
      }
    } catch {
      notify.error("Ошибка сети")
    }
  }

  const deletePromo = async (id: string, code: string) => {
    if (!confirm(`Вы действительно хотите удалить промокод "${code}"?`)) return
    try {
      const res = await fetch(`/api/admin/promos?id=${id}`, { method: "DELETE" })
      if (res.ok) {
        notify.success(`Промокод ${code} удалён`)
        onRefresh()
      } else {
        const d = await res.json()
        notify.error(d.error || "Ошибка удаления")
      }
    } catch {
      notify.error("Ошибка сети")
    }
  }

  // Filter and search
  const filteredPromos = promos.filter((p) => {
    if (search && !p.code.toLowerCase().includes(search.toLowerCase())) return false
    if (filterType !== "ALL" && p.type !== filterType) return false
    if (filterStatus === "ACTIVE" && !p.isActive) return false
    if (filterStatus === "INACTIVE" && p.isActive) return false
    return true
  })

  // Quick stats
  const totalPromos = promos.length
  const activePromos = promos.filter((p) => p.isActive).length
  const totalUsages = promos.reduce((sum, p) => sum + (p._count?.usages ?? p.usedCount ?? 0), 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground flex items-center gap-2.5">
            <Gift className="size-6 text-purple-500" />
            Промокоды
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Создание скидочных купонов и промокодов для пополнения баланса
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 transition-all duration-200 hover:scale-105 active:scale-95 shadow-md shadow-foreground/5 cursor-pointer"
        >
          <Plus className="size-4" />
          Новый промокод
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-card/40 border border-border/60 backdrop-blur-sm flex items-center gap-3.5">
          <div className="size-11 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-500 shrink-0">
            <Gift className="size-5" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium">Всего промокодов</p>
            <p className="text-2xl font-bold text-foreground font-heading">{totalPromos}</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-card/40 border border-border/60 backdrop-blur-sm flex items-center gap-3.5">
          <div className="size-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 shrink-0">
            <Eye className="size-5" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium">Активных кодов</p>
            <p className="text-2xl font-bold text-emerald-500 font-heading">{activePromos}</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-card/40 border border-border/60 backdrop-blur-sm flex items-center gap-3.5">
          <div className="size-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500 shrink-0">
            <Tag className="size-5" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground font-medium">Всего использований</p>
            <p className="text-2xl font-bold text-blue-400 font-heading">{totalUsages}</p>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="p-4 rounded-2xl bg-card/30 border border-border/50 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder="Поиск по коду промокода..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-accent/40 border border-border/50 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/30 transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Type filters */}
          <div className="flex rounded-xl bg-accent/30 p-1 border border-border/40 text-xs">
            <button
              onClick={() => setFilterType("ALL")}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${filterType === "ALL" ? "bg-foreground text-background font-medium" : "text-muted-foreground hover:text-foreground"}`}
            >
              Все типы
            </button>
            <button
              onClick={() => setFilterType("DISCOUNT")}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${filterType === "DISCOUNT" ? "bg-foreground text-background font-medium" : "text-muted-foreground hover:text-foreground"}`}
            >
              Скидки (%)
            </button>
            <button
              onClick={() => setFilterType("BALANCE")}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${filterType === "BALANCE" ? "bg-foreground text-background font-medium" : "text-muted-foreground hover:text-foreground"}`}
            >
              Баланс (₽)
            </button>
          </div>

          {/* Status filters */}
          <div className="flex rounded-xl bg-accent/30 p-1 border border-border/40 text-xs">
            <button
              onClick={() => setFilterStatus("ALL")}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${filterStatus === "ALL" ? "bg-foreground text-background font-medium" : "text-muted-foreground hover:text-foreground"}`}
            >
              Все
            </button>
            <button
              onClick={() => setFilterStatus("ACTIVE")}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${filterStatus === "ACTIVE" ? "bg-emerald-500 text-white font-medium" : "text-muted-foreground hover:text-foreground"}`}
            >
              Активные
            </button>
            <button
              onClick={() => setFilterStatus("INACTIVE")}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${filterStatus === "INACTIVE" ? "bg-muted-foreground text-background font-medium" : "text-muted-foreground hover:text-foreground"}`}
            >
              Неактивные
            </button>
          </div>
        </div>
      </div>

      {/* Promos Grid */}
      {filteredPromos.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-card/20 border border-dashed border-border/60">
          <Gift className="size-10 mx-auto text-muted-foreground/40 mb-3" />
          <h3 className="text-base font-semibold text-foreground">Промокоды не найдены</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            {promos.length === 0
              ? "У вас пока нет созданных промокодов. Нажмите кнопку «Новый промокод», чтобы добавить первый."
              : "По заданным фильтрам ничего не найдено. Попробуйте сбросить фильтры."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPromos.map((promo) => {
            const usages = promo._count?.usages ?? promo.usedCount ?? 0
            const isExpired = promo.expiresAt && new Date(promo.expiresAt) < new Date()
            const isExhausted = promo.maxUses && usages >= promo.maxUses

            return (
              <div
                key={promo.id}
                className={`p-5 rounded-2xl border transition-all duration-200 flex flex-col justify-between ${
                  !promo.isActive || isExpired || isExhausted
                    ? "bg-card/20 border-border/40 opacity-70"
                    : "bg-card/40 border-border/70 hover:border-border hover:shadow-lg hover:shadow-black/5"
                }`}
              >
                <div>
                  {/* Top row: Code + Type badge */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <button
                      type="button"
                      onClick={() => handleCopy(promo.id, promo.code)}
                      className="group flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-accent/60 border border-border/60 hover:bg-accent hover:border-foreground/20 transition-colors cursor-pointer"
                      title="Нажмите, чтобы скопировать"
                    >
                      <span className="font-mono font-bold text-sm tracking-wider text-foreground">
                        {promo.code}
                      </span>
                      {copiedId === promo.id ? (
                        <Check className="size-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="size-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                      )}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          promo.type === "DISCOUNT"
                            ? "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                            : "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                        }`}
                      >
                        {promo.type === "DISCOUNT" ? `-${promo.value}%` : `+${promo.value} ₽`}
                      </span>

                      <span
                        className={`size-2.5 rounded-full ${
                          !promo.isActive
                            ? "bg-muted-foreground/50"
                            : isExpired || isExhausted
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                        }`}
                        title={
                          !promo.isActive
                            ? "Отключен"
                            : isExpired
                            ? "Истёк срок"
                            : isExhausted
                            ? "Исчерпан лимит"
                            : "Активен"
                        }
                      />
                    </div>
                  </div>

                  {/* Details */}
                  <div className="space-y-1.5 text-xs text-muted-foreground mb-4">
                    <div className="flex items-center justify-between">
                      <span>Использования:</span>
                      <span className="font-medium text-foreground">
                        {usages} {promo.maxUses ? `/ ${promo.maxUses}` : "(безлимит)"}
                      </span>
                    </div>

                    {promo.minAmount && promo.minAmount > 0 && (
                      <div className="flex items-center justify-between">
                        <span>Мин. заказ:</span>
                        <span className="font-medium text-foreground">{promo.minAmount} ₽</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <span>Срок действия:</span>
                      <span
                        className={`font-medium ${
                          isExpired ? "text-red-500 font-semibold" : "text-foreground"
                        }`}
                      >
                        {promo.expiresAt
                          ? new Date(promo.expiresAt).toLocaleDateString("ru-RU")
                          : "Бессрочный"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom action buttons */}
                <div className="pt-3 border-t border-border/40 flex items-center justify-between gap-1">
                  <button
                    onClick={() => togglePromoStatus(promo)}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      promo.isActive
                        ? "bg-accent/40 hover:bg-amber-500/10 hover:text-amber-500 text-muted-foreground"
                        : "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20"
                    }`}
                  >
                    {promo.isActive ? (
                      <>
                        <EyeOff className="size-3.5" />
                        <span>Отключить</span>
                      </>
                    ) : (
                      <>
                        <Eye className="size-3.5" />
                        <span>Включить</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => openEditModal(promo)}
                    className="size-8 rounded-lg bg-accent/40 hover:bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    title="Редактировать"
                  >
                    <Edit className="size-3.5" />
                  </button>

                  <button
                    onClick={() => deletePromo(promo.id, promo.code)}
                    className="size-8 rounded-lg bg-accent/40 hover:bg-red-500/10 flex items-center justify-center text-muted-foreground hover:text-red-500 transition-colors cursor-pointer"
                    title="Удалить"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal create / edit */}
      {mounted && showModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
          <div className="w-full max-w-md my-auto rounded-2xl bg-card border border-border shadow-2xl p-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Gift className="size-5 text-purple-500" />
                <h3 className="font-heading font-semibold text-lg text-foreground">
                  {editingPromo ? "Редактировать промокод" : "Новый промокод"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="size-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Код промокода <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="НАПРИМЕР: START2025"
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-sm font-mono font-bold tracking-wider text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-foreground/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Тип промокода
                  </label>
                  <CustomSelect
                    value={formType}
                    onChange={(val) => setFormType(val as any)}
                    options={[
                      { value: "DISCOUNT", label: "Скидка (%)", icon: <Percent className="size-3.5 text-purple-400" /> },
                      { value: "BALANCE", label: "Начисление на баланс (₽)", icon: <Coins className="size-3.5 text-amber-400" /> }
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    {formType === "DISCOUNT" ? "Размер скидки (%)" : "Сумма баланса (₽)"} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={formType === "DISCOUNT" ? "99" : "100000"}
                    step="1"
                    value={formValue}
                    onChange={(e) => setFormValue(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Лимит использований
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="∞ Безлимитно"
                    value={formMaxUses}
                    onChange={(e) => setFormMaxUses(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Мин. сумма заказа (₽)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Без минимума"
                    value={formMinAmount}
                    onChange={(e) => setFormMinAmount(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Дата окончания (необязательно)
                </label>
                <input
                  type="date"
                  value={formExpiresAt}
                  onChange={(e) => setFormExpiresAt(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                  className="size-4 rounded accent-primary cursor-pointer"
                />
                <label htmlFor="isActive" className="text-xs text-foreground cursor-pointer select-none">
                  Промокод активен и доступен для применения
                </label>
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {loading ? "Сохранение..." : editingPromo ? "Сохранить изменения" : "Создать промокод"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="py-2.5 px-4 rounded-xl bg-accent text-muted-foreground hover:text-foreground text-sm font-medium hover:bg-accent/80 transition-colors cursor-pointer"
                >
                  Отмена
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
