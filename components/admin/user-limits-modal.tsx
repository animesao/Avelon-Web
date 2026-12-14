"use client"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { 
  X, Sliders, Plus, Trash2, Check, RefreshCw, 
  Server, Shield, AlertCircle, Sparkles, Tag, Layers
} from "lucide-react"
import { CustomSelect } from "./custom-select"
import { notify } from "@/lib/notify"

interface PlanOption {
  id: string
  name: string
  price: number
  isFree?: boolean
  category?: string
}

interface UserPlanLimitItem {
  id: string
  planId: string
  planName: string
  isFree?: boolean
  category?: string
  price?: number
  maxCount: number
  currentCount: number
  updatedAt: string
}

interface UserLimitsData {
  moduleEnabled: boolean
  accountLimits: {
    maxServers: number | null
    effectiveMaxServers: number
    currentTotalServers: number
    maxFreeServers: number | null
    effectiveMaxFreeServers: number
    currentFreeServers: number
    maxVds: number | null
  }
  planLimits: UserPlanLimitItem[]
}

interface UserLimitsModalProps {
  user: {
    id: string
    email: string
    name: string | null
  } | null
  plans: PlanOption[]
  onClose: () => void
}

export function UserLimitsModal({ user, plans, onClose }: UserLimitsModalProps) {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<UserLimitsData | null>(null)
  const [selectedPlanId, setSelectedPlanId] = useState("")
  const [planLimitCount, setPlanLimitCount] = useState("1")
  const [isAddingPlan, setIsAddingPlan] = useState(false)
  
  // Общие лимиты
  const [maxFreeInput, setMaxFreeInput] = useState("")
  const [maxServersInput, setMaxServersInput] = useState("")
  const [isSavingGeneral, setIsSavingGeneral] = useState(false)

  const loadLimits = async () => {
    if (!user) return
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/users/${user.id}/limits`)
      if (res.ok) {
        const json = await res.json()
        setData(json)
        setMaxFreeInput(
          json.accountLimits.maxFreeServers !== null && json.accountLimits.maxFreeServers !== undefined
            ? String(json.accountLimits.maxFreeServers)
            : ""
        )
        setMaxServersInput(
          json.accountLimits.maxServers !== null && json.accountLimits.maxServers !== undefined
            ? String(json.accountLimits.maxServers)
            : ""
        )
      } else {
        notify.error("Не удалось загрузить лимиты пользователя")
      }
    } catch (e) {
      console.error(e)
      notify.error("Ошибка при загрузке лимитов")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLimits()
  }, [user?.id])

  if (!user) return null

  const handleAddPlanLimit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPlanId) {
      notify.error("Выберите тариф")
      return
    }
    const count = parseInt(planLimitCount, 10)
    if (isNaN(count) || count < 0) {
      notify.error("Укажите корректный лимит серверов (0 или больше)")
      return
    }

    setIsAddingPlan(true)
    try {
      const res = await fetch(`/api/admin/users/${user.id}/limits/plans`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: selectedPlanId,
          maxCount: count,
        }),
      })

      if (res.ok) {
        notify.success("Лимит на тариф установлен")
        setSelectedPlanId("")
        setPlanLimitCount("1")
        await loadLimits()
      } else {
        const err = await res.json()
        notify.error(err.error || "Ошибка сохранения лимита")
      }
    } catch {
      notify.error("Не удалось сохранить лимит тарифа")
    } finally {
      setIsAddingPlan(false)
    }
  }

  const handleDeletePlanLimit = async (planId: string) => {
    try {
      const res = await fetch(`/api/admin/users/${user.id}/limits/plans?planId=${planId}`, {
        method: "DELETE",
      })

      if (res.ok) {
        notify.success("Лимит тарифа сброшен к стандартному")
        await loadLimits()
      } else {
        notify.error("Ошибка удаления лимита")
      }
    } catch {
      notify.error("Не удалось удалить лимит")
    }
  }

  const handleSaveGeneralLimits = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSavingGeneral(true)
    try {
      const res = await fetch(`/api/admin/users/${user.id}/limits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maxFreeServers: maxFreeInput.trim() === "" ? null : parseInt(maxFreeInput, 10),
          maxServers: maxServersInput.trim() === "" ? null : parseInt(maxServersInput, 10),
        }),
      })

      if (res.ok) {
        notify.success("Общие лимиты аккаунта сохранены")
        await loadLimits()
      } else {
        const err = await res.json()
        notify.error(err.error || "Ошибка сохранения лимитов")
      }
    } catch {
      notify.error("Не удалось сохранить общие лимиты")
    } finally {
      setIsSavingGeneral(false)
    }
  }

  const planOptions = plans.map((p) => ({
    value: p.id,
    label: p.name,
    sublabel: p.isFree ? "Бесплатный" : `${p.price} ₽/мес • ${p.category || 'Игровой'}`,
  }))

  return typeof document !== "undefined" && createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl my-auto rounded-3xl border border-border shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
        style={{ backgroundColor: "#0d0f17", color: "#f4f4f5" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Шапка модального окна */}
        <div className="flex items-center justify-between p-5 border-b border-border bg-muted">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-primary/10 border border-primary/20 text-primary">
              <Sliders className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-card-foreground">
                  Лимиты аккаунта: {user.name || user.email}
                </h3>
              </div>
              <p className="text-xs text-muted-foreground font-mono mt-0.5">
                {user.email} • UID: {user.id}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="size-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Тело модалки */}
        <div className="p-5 space-y-6 max-h-[75vh] overflow-y-auto [scrollbar-width:thin]">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-muted-foreground">
              <RefreshCw className="size-6 animate-spin text-primary" />
              <span className="text-xs">Загрузка лимитов...</span>
            </div>
          ) : !data ? (
            <div className="py-8 text-center text-muted-foreground text-xs">
              Не удалось загрузить данные
            </div>
          ) : (
            <>
              {/* Сводка использования */}
              <div className="grid grid-cols-2 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-muted border border-border space-y-1">
                  <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Server className="size-3.5 text-blue-400" />
                    Всего серверов
                  </div>
                  <div className="text-lg font-bold text-card-foreground flex items-baseline gap-1.5">
                    {data.accountLimits.currentTotalServers}
                    <span className="text-xs font-normal text-muted-foreground">
                      / {data.accountLimits.effectiveMaxServers > 0 ? `${data.accountLimits.effectiveMaxServers} макс.` : "безлимит"}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-muted border border-border space-y-1">
                  <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="size-3.5 text-amber-400" />
                    Бесплатные тарифы
                  </div>
                  <div className="text-lg font-bold text-card-foreground flex items-baseline gap-1.5">
                    {data.accountLimits.currentFreeServers}
                    <span className="text-xs font-normal text-muted-foreground">
                      / {data.accountLimits.effectiveMaxFreeServers} макс.
                    </span>
                  </div>
                </div>
              </div>

              {/* Раздел 1: Персональные лимиты на тарифы */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-card-foreground flex items-center gap-2">
                      <Tag className="size-4 text-primary" />
                      Персональные квоты на тарифы
                    </h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Разрешить пользователю заказать определенное количество серверов любого тарифа
                    </p>
                  </div>
                </div>

                {/* Список текущих персональных лимитов */}
                {data.planLimits.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-muted border border-dashed border-border text-center text-xs text-muted-foreground">
                    Персональных лимитов на тарифы пока нет. Действуют стандартные правила системы.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {data.planLimits.map((pl) => (
                      <div
                        key={pl.id}
                        className="flex items-center justify-between p-3 rounded-2xl bg-muted border border-border hover:border-border transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-xl text-xs font-semibold ${
                            pl.isFree 
                              ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" 
                              : "bg-primary/10 text-primary border border-primary/20"
                          }`}>
                            {pl.isFree ? "Free" : `${pl.price} ₽`}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-card-foreground flex items-center gap-2">
                              {pl.planName}
                              {pl.category && (
                                <span className="text-[10px] text-muted-foreground font-normal">
                                  ({pl.category})
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-muted-foreground mt-0.5">
                              Лимит: <span className="text-card-foreground font-medium">{pl.maxCount} шт</span> • Активно сейчас: <span className="text-primary font-medium">{pl.currentCount} шт</span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeletePlanLimit(pl.planId)}
                          className="size-8 rounded-xl hover:bg-rose-500/20 text-card-foreground hover:text-rose-400 flex items-center justify-center transition-colors"
                          title="Сбросить лимит тарифа"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Форма добавления/изменения лимита на тариф */}
                <form
                  onSubmit={handleAddPlanLimit}
                  className="p-3.5 rounded-2xl bg-muted border border-border space-y-3"
                >
                  <div className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                    <Plus className="size-3.5 text-primary" />
                    Выдать или изменить лимит на тариф
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="sm:col-span-2">
                      <CustomSelect
                        value={selectedPlanId}
                        onChange={setSelectedPlanId}
                        options={planOptions}
                        placeholder="Выберите тариф..."
                        searchable={true}
                        clearable={true}
                      />
                    </div>

                    <div>
                      <input
                        type="number"
                        min="0"
                        max="1000"
                        placeholder="Лимит (шт)"
                        value={planLimitCount}
                        onChange={(e) => setPlanLimitCount(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-muted border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isAddingPlan || !selectedPlanId}
                      className="px-3.5 py-1.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold transition-all disabled:opacity-50 flex items-center gap-1.5 shadow-sm"
                    >
                      {isAddingPlan ? <RefreshCw className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
                      <span>Установить квоту</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Раздел 2: Общие ограничения аккаунта */}
              <div className="space-y-3 pt-3 border-t border-border">
                <div>
                  <h4 className="text-sm font-semibold text-card-foreground flex items-center gap-2">
                    <Layers className="size-4 text-blue-400" />
                    Общие ограничения аккаунта
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Индивидуальные ограничения для данного пользователя (переопределяют глобальные настройки)
                  </p>
                </div>

                <form onSubmit={handleSaveGeneralLimits} className="space-y-3 p-3.5 rounded-2xl bg-muted border border-border">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">
                        Лимит бесплатных тарифов
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="По умолч. (1)"
                        value={maxFreeInput}
                        onChange={(e) => setMaxFreeInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-muted border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                      />
                      <span className="text-[10px] text-muted-foreground mt-1 block">
                        Пусто = по умолчанию ({data.accountLimits.effectiveMaxFreeServers} шт)
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-muted-foreground mb-1">
                        Макс. серверов на аккаунте
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="1000"
                        placeholder="Безлимит"
                        value={maxServersInput}
                        onChange={(e) => setMaxServersInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-muted border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                      />
                      <span className="text-[10px] text-muted-foreground mt-1 block">
                        Пусто или 0 = без ограничений
                      </span>
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={isSavingGeneral}
                      className="px-4 py-2 rounded-xl bg-muted hover:bg-accent text-foreground text-xs font-semibold transition-all disabled:opacity-50 flex items-center gap-1.5"
                    >
                      {isSavingGeneral ? <RefreshCw className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
                      <span>Сохранить общие лимиты</span>
                    </button>
                  </div>
                </form>
              </div>
            </>
          )}
        </div>

        {/* Подвал */}
        <div className="p-4 border-t border-border bg-muted flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition-colors"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
