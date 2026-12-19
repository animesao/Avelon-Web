"use client"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { notify } from "@/lib/notify"
import { CustomSelect } from "./custom-select"
import { Plan, Egg, PromoCode } from "./types"
import { 
  Plus, Trash2, Edit, Save, Eye, EyeOff, Gift, Sliders, Layers, Sparkles,
  ImageIcon, Upload, RotateCcw, Loader2
} from "lucide-react"

interface SettingsTabProps {
  plans: Plan[]
  eggs: Egg[]
  promos: PromoCode[]
  globalDiscount: number
  snowEnabled: boolean
  maintenanceMode: boolean
  serverCreationDisabled: boolean
  onLoadPlans: () => void
  onLoadPromos: () => void
}

export function SettingsTab({
  plans, eggs, promos, globalDiscount: initialDiscount, snowEnabled: initialSnow,
  maintenanceMode: initialMaintenance, serverCreationDisabled: initialServerDisabled,
  onLoadPlans, onLoadPromos
}: SettingsTabProps) {
  const [showNewPromo, setShowNewPromo] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [editingPromo, setEditingPromo] = useState<PromoCode | null>(null)
  const [editingPromoType, setEditingPromoType] = useState<string>("DISCOUNT")

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (editingPromo) {
      setEditingPromoType(editingPromo.type)
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
    }
    return () => {
      document.body.style.overflow = ""
    }
  }, [editingPromo])
  const [discount, setDiscount] = useState(initialDiscount)
  const [snow, setSnow] = useState(initialSnow)
  const [maintenance, setMaintenance] = useState(initialMaintenance)
  const [serverDisabled, setServerDisabled] = useState(initialServerDisabled)
  const [selectedBulkEgg, setSelectedBulkEgg] = useState("")
  const [selectedRemoveEgg, setSelectedRemoveEgg] = useState("")
  const [newPromoType, setNewPromoType] = useState<'DISCOUNT' | 'BALANCE'>('DISCOUNT')
  const [heroImages, setHeroImages] = useState({ background: '/new.jpg', characters: '/rig123.png' })
  const [heroCharactersEnabled, setHeroCharactersEnabled] = useState(true)
  const [heroStatsEnabled, setHeroStatsEnabled] = useState(true)
  const [heroUploading, setHeroUploading] = useState<'background' | 'characters' | null>(null)
  const [heroResetting, setHeroResetting] = useState<'background' | 'characters' | null>(null)

  const [limitsEnabled, setLimitsEnabled] = useState(true)
  const [defaultFreeLimit, setDefaultFreeLimit] = useState(1)
  const [defaultTotalLimit, setDefaultTotalLimit] = useState(0)

  useEffect(() => {
    fetch('/api/admin/settings')
      .then((r) => r.json())
      .then((settings) => {
        if (Array.isArray(settings)) {
          const lim = settings.find((s: { key: string }) => s.key === 'limitsModuleEnabled')
          if (lim) setLimitsEnabled(lim.value !== 'false')
          const free = settings.find((s: { key: string }) => s.key === 'defaultFreeServersLimit')
          if (free) setDefaultFreeLimit(parseInt(free.value, 10) || 1)
          const tot = settings.find((s: { key: string }) => s.key === 'defaultTotalServersLimit')
          if (tot) setDefaultTotalLimit(parseInt(tot.value, 10) || 0)
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetch('/api/settings/hero', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setHeroImages({
            background: data.background || '/new.jpg',
            characters: data.characters || '/rig123.png',
          })
          if (typeof data.charactersEnabled === 'boolean') {
            setHeroCharactersEnabled(data.charactersEnabled)
          }
          if (typeof data.statsEnabled === 'boolean') {
            setHeroStatsEnabled(data.statsEnabled)
          }
        }
      })
      .catch(() => {})
  }, [])

  const uploadHeroImage = async (slot: 'background' | 'characters', file: File) => {
    setHeroUploading(slot)
    try {
      const formData = new FormData()
      formData.append('slot', slot)
      formData.append('file', file)
      const r = await fetch('/api/admin/hero-image', { method: 'POST', body: formData })
      const data = await r.json().catch(() => ({}))
      if (r.ok && data.url) {
        setHeroImages((prev) => ({ ...prev, [slot]: data.url }))
        notify.success(slot === 'background' ? 'Фон главной страницы обновлён' : 'Персонажи на главной обновлены')
      } else {
        notify.error(data.error || 'Не удалось загрузить изображение')
      }
    } catch {
      notify.error('Ошибка сети')
    }
    setHeroUploading(null)
  }

  const resetHeroImage = async (slot: 'background' | 'characters') => {
    if (!confirm('Вернуть стандартное изображение?')) return
    setHeroResetting(slot)
    try {
      const r = await fetch(`/api/admin/hero-image?slot=${slot}`, { method: 'DELETE' })
      const data = await r.json().catch(() => ({}))
      if (r.ok) {
        setHeroImages((prev) => ({
          ...prev,
          [slot]: data.url || (slot === 'background' ? '/new.jpg' : '/rig123.png'),
        }))
        notify.success('Стандартное изображение восстановлено')
      } else {
        notify.error(data.error || 'Не удалось сбросить изображение')
      }
    } catch {
      notify.error('Ошибка сети')
    }
    setHeroResetting(null)
  }

  const saveHeroCharactersEnabled = async (enabled: boolean) => {
    setHeroCharactersEnabled(enabled)
    try {
      const r = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'heroCharactersEnabled', value: String(enabled) }),
      })
      if (!r.ok) throw new Error()
      notify.success(enabled ? 'Персонажи включены' : 'Персонажи скрыты')
    } catch {
      setHeroCharactersEnabled(!enabled)
      notify.error('Не удалось сохранить настройку')
    }
  }

  const saveHeroStatsEnabled = async (enabled: boolean) => {
    setHeroStatsEnabled(enabled)
    try {
      const r = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'heroStatsEnabled', value: String(enabled) }),
      })
      if (!r.ok) throw new Error()
      notify.success(enabled ? 'Статистика включена' : 'Статистика скрыта')
    } catch {
      setHeroStatsEnabled(!enabled)
      notify.error('Не удалось сохранить настройку')
    }
  }

  const saveLimitsEnabled = async (enabled: boolean) => {
    try {
      const r = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'limitsModuleEnabled', value: enabled.toString() }),
      })
      if (r.ok) {
        setLimitsEnabled(enabled)
        notify.success(enabled ? 'Модуль лимитов включён' : 'Модуль лимитов выключен')
      }
    } catch {}
  }

  const saveDefaultFreeLimit = async (val: number) => {
    try {
      const r = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'defaultFreeServersLimit', value: val.toString() }),
      })
      if (r.ok) {
        setDefaultFreeLimit(val)
        notify.success('Лимит бесплатных тарифов сохранён')
      }
    } catch {}
  }

  const saveDefaultTotalLimit = async (val: number) => {
    try {
      const r = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'defaultTotalServersLimit', value: val.toString() }),
      })
      if (r.ok) {
        setDefaultTotalLimit(val)
        notify.success('Общий лимит серверов сохранён')
      }
    } catch {}
  }

  const saveGlobalDiscount = async (value: number) => {
    try {
      const r = await fetch('/api/admin/settings', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ key: 'globalDiscount', value: value.toString() }) 
      })
      if (r.ok) { setDiscount(value); notify.success('Скидка сохранена') }
    } catch {}
  }

  const saveSnowEnabled = async (enabled: boolean) => {
    try {
      const r = await fetch('/api/admin/settings', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ key: 'snowEnabled', value: enabled.toString() }) 
      })
      if (r.ok) { setSnow(enabled); notify.success(enabled ? 'Снег включён' : 'Снег выключен') }
    } catch {}
  }

  const saveMaintenanceMode = async (enabled: boolean) => {
    try {
      const r = await fetch('/api/admin/settings', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ key: 'maintenanceMode', value: enabled.toString() }) 
      })
      if (r.ok) { setMaintenance(enabled); notify.success(enabled ? 'Технические работы включены' : 'Технические работы выключены') }
    } catch {}
  }

  const saveServerCreationDisabled = async (disabled: boolean) => {
    try {
      const r = await fetch('/api/admin/settings', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ key: 'serverCreationDisabled', value: disabled.toString() }) 
      })
      if (r.ok) { setServerDisabled(disabled); notify.success(disabled ? 'Создание серверов отключено' : 'Создание серверов включено') }
    } catch {}
  }

  const savePromo = async (promo: Partial<PromoCode>) => {
    try {
      const r = await fetch('/api/admin/promos', { 
        method: promo.id ? 'PATCH' : 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(promo) 
      })
      if (r.ok) { 
        onLoadPromos()
        setShowNewPromo(false)
        setEditingPromo(null)
        notify.success(promo.id ? 'Промокод обновлён' : 'Промокод создан') 
      } else { 
        const d = await r.json()
        notify.error(d.error || 'Ошибка') 
      }
    } catch {}
  }

  const deletePromo = async (id: string) => {
    if (!confirm('Удалить промокод?')) return
    try {
      const r = await fetch(`/api/admin/promos?id=${id}`, { method: 'DELETE' })
      if (r.ok) { onLoadPromos(); notify.success('Промокод удалён') }
    } catch {}
  }

  const addEggToPlans = async () => {
    if (!selectedBulkEgg) { notify.error('Выберите ядро'); return }
    const checkboxes = document.querySelectorAll<HTMLInputElement>('input[name="bulk-plan-checkbox"]:checked')
    const selectedPlanIds = Array.from(checkboxes).map(cb => cb.value)
    if (selectedPlanIds.length === 0) { notify.error('Выберите хотя бы один тариф'); return }
    
    let successCount = 0
    for (const planId of selectedPlanIds) {
      const plan = plans.find(p => p.id === planId)
      if (!plan) continue
      const currentEggIds = plan.eggOptions?.map(opt => opt.eggId) || []
      if (currentEggIds.includes(selectedBulkEgg)) continue
      const newEggIds = [...currentEggIds, selectedBulkEgg]
      try {
        const r = await fetch('/api/admin/plans', { 
          method: 'PATCH', 
          headers: { 'Content-Type': 'application/json' }, 
          body: JSON.stringify({ id: planId, allowedEggIds: newEggIds }) 
        })
        if (r.ok) successCount++
      } catch {}
    }
    onLoadPlans()
    if (successCount > 0) notify.success(`Ядро добавлено к ${successCount} тарифам`)
  }

  const removeEggFromPlans = async () => {
    if (!selectedRemoveEgg) { notify.error('Выберите ядро'); return }
    let successCount = 0
    for (const plan of plans) {
      const currentEggIds = plan.eggOptions?.map(opt => opt.eggId) || []
      if (!currentEggIds.includes(selectedRemoveEgg)) continue
      const newEggIds = currentEggIds.filter(id => id !== selectedRemoveEgg)
      try {
        const r = await fetch('/api/admin/plans', { 
          method: 'PATCH', 
          headers: { 'Content-Type': 'application/json' }, 
          body: JSON.stringify({ id: plan.id, allowedEggIds: newEggIds }) 
        })
        if (r.ok) successCount++
      } catch {}
    }
    onLoadPlans()
    if (successCount > 0) notify.success(`Ядро удалено из ${successCount} тарифов`)
    else notify.info('Это ядро не было привязано ни к одному тарифу')
  }

  const eggOptions = eggs.filter(e => e.isActive).map(egg => ({
    value: egg.id,
    label: egg.name,
    sublabel: egg.nestName || undefined
  }))

  const allEggOptions = eggs.map(egg => ({
    value: egg.id,
    label: egg.name,
    sublabel: egg.nestName || undefined
  }))

  const hasMinecraftPlans = plans.some(p => p.category !== 'VDS')

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold text-foreground">Настройки</h1>

      {/* Изображения главной страницы */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary">
            <ImageIcon className="size-5" />
          </div>
          <div>
            <h3 className="font-medium text-foreground">Главная страница</h3>
            <p className="text-sm text-muted-foreground">
              Фон, персонажи и статистика в главном блоке
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between p-3 rounded-xl bg-accent/50 border border-border">
          <div>
            <p className="text-sm text-foreground">Показывать статистику</p>
            <p className="text-xs text-muted-foreground">Блок «клиенты / серверы / uptime / поддержка» на главной</p>
          </div>
          <button
            onClick={() => saveHeroStatsEnabled(!heroStatsEnabled)}
            className={`relative w-12 h-6 rounded-full transition-colors ${heroStatsEnabled ? 'bg-primary' : 'bg-muted'}`}
          >
            <span className={`absolute top-1 size-4 rounded-full bg-primary-foreground transition-transform shadow-sm ${heroStatsEnabled ? 'left-7' : 'left-1'}`} />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          {([
            {
              slot: "background" as const,
              title: "Фон",
              badge: "JPG / WEBP / PNG",
              hint: "Горизонтальное изображение, рекомендуется 1320×528. Недостающие края обрезаются по центру.",
              previewClass: "object-cover",
            },
            {
              slot: "characters" as const,
              title: "Персонажи (2 игрока)",
              badge: "PNG",
              hint: "Лучше PNG с прозрачным фоном, ширина от 1000 px. Изображение ставится справа.",
              previewClass: "object-contain",
            },
          ]).map((item) => {
            const uploading = heroUploading === item.slot
            const resetting = heroResetting === item.slot

            return (
              <div key={item.slot} className="rounded-xl border border-border bg-accent/30 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-foreground">{item.title}</p>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-background border border-border text-muted-foreground">
                    {item.badge}
                  </span>
                </div>

                <div
                  className="mt-3 h-32 rounded-lg border border-border overflow-hidden flex items-center justify-center"
                  style={{
                    backgroundImage:
                      "linear-gradient(45deg, rgba(128,128,128,0.12) 25%, transparent 25%, transparent 75%, rgba(128,128,128,0.12) 75%), linear-gradient(45deg, rgba(128,128,128,0.12) 25%, transparent 25%, transparent 75%, rgba(128,128,128,0.12) 75%)",
                    backgroundSize: "16px 16px",
                    backgroundPosition: "0 0, 8px 8px",
                  }}
                >
                  <img
                    src={heroImages[item.slot]}
                    alt={item.title}
                    className={`w-full h-full ${item.previewClass}`}
                  />
                </div>

                <p className="mt-2 text-[11px] text-muted-foreground">{item.hint}</p>

                {item.slot === 'characters' && (
                  <div className="flex items-center justify-between mt-3 p-3 rounded-xl bg-background/60 border border-border">
                    <div>
                      <p className="text-sm text-foreground">Показывать персонажей</p>
                      <p className="text-xs text-muted-foreground">Скрыть/показать 2 игроков на главной</p>
                    </div>
                    <button
                      onClick={() => saveHeroCharactersEnabled(!heroCharactersEnabled)}
                      className={`relative w-12 h-6 rounded-full transition-colors ${heroCharactersEnabled ? 'bg-primary' : 'bg-muted'}`}
                    >
                      <span className={`absolute top-1 size-4 rounded-full bg-primary-foreground transition-transform shadow-sm ${heroCharactersEnabled ? 'left-7' : 'left-1'}`} />
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-2 mt-3">
                  <label
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-foreground text-background text-sm font-medium transition-colors ${
                      uploading ? "opacity-60 cursor-wait" : "cursor-pointer hover:bg-foreground/90"
                    }`}
                  >
                    {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
                    {uploading ? "Загрузка..." : "Загрузить"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/avif,image/gif"
                      className="hidden"
                      disabled={uploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        e.target.value = ""
                        if (file) uploadHeroImage(item.slot, file)
                      }}
                    />
                  </label>
                  <button
                    onClick={() => resetHeroImage(item.slot)}
                    disabled={resetting}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-background border border-border text-sm text-muted-foreground transition-colors hover:text-foreground ${
                      resetting ? "opacity-60 cursor-wait" : ""
                    }`}
                  >
                    {resetting ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
                    Стандартное
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Grid layout для плашек */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Глобальная скидка */}
        <div className="rounded-2xl border border-border bg-card p-6 flex flex-col">
          <h3 className="font-medium text-foreground">Глобальная скидка</h3>
          <p className="text-sm text-muted-foreground mt-1">Процент скидки на все тарифы</p>
          <div className="flex gap-3 mt-4">
            <input 
              type="number" 
              value={discount}
              onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
              min="0" 
              max="100" 
              className="flex-1 px-4 py-2.5 rounded-xl bg-accent border border-border text-sm text-foreground focus:outline-none" 
            />
            <button
              onClick={() => {
                if (discount < 0 || discount > 100) { notify.error('Скидка должна быть от 0 до 100%'); return }
                saveGlobalDiscount(discount)
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-foreground text-background text-sm font-medium hover:bg-foreground/90 transition-colors"
            >
              <Save className="size-4" />
            </button>
          </div>
          {discount > 0 && <p className="mt-3 text-sm text-emerald-500 font-medium">Действует скидка {discount}%</p>}
        </div>

        {/* Визуальные эффекты */}
        <div className="rounded-2xl border border-border bg-card p-6 flex flex-col">
          <h3 className="font-medium text-foreground">Визуальные эффекты</h3>
          <p className="text-sm text-muted-foreground mt-1">Дополнительные эффекты на сайте</p>
          <div className="flex items-center justify-between mt-4 p-3 rounded-xl bg-accent/50 border border-border">
            <div>
              <p className="text-sm text-foreground">Снег на сайте</p>
              <p className="text-xs text-muted-foreground">Падающие снежинки</p>
            </div>
            <button
              onClick={() => saveSnowEnabled(!snow)}
              className={`relative w-12 h-6 rounded-full transition-colors ${snow ? 'bg-blue-500' : 'bg-muted'}`}
            >
              <span className={`absolute top-1 size-4 rounded-full bg-primary transition-transform shadow-sm ${snow ? 'left-7' : 'left-1'}`} />
            </button>
          </div>
        </div>

        {/* Технические работы - занимает всю ширину */}
        <div className="lg:col-span-2 rounded-2xl border border-red-500/20 bg-card p-6">
          <h3 className="font-medium text-foreground">Технические работы</h3>
          <p className="text-sm text-muted-foreground mt-1">Режим обслуживания сайта</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
            <div className="flex items-center justify-between p-3 rounded-xl bg-accent/50 border border-border">
              <div>
                <p className="text-sm text-foreground">Режим техработ</p>
                <p className="text-xs text-muted-foreground">Показывать заглушку</p>
              </div>
              <button
                onClick={() => saveMaintenanceMode(!maintenance)}
                className={`relative w-12 h-6 rounded-full transition-colors ${maintenance ? 'bg-red-500' : 'bg-muted'}`}
              >
                <span className={`absolute top-1 size-4 rounded-full bg-primary transition-transform shadow-sm ${maintenance ? 'left-7' : 'left-1'}`} />
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-accent/50 border border-border">
              <div>
                <p className="text-sm text-foreground">Создание серверов</p>
                <p className="text-xs text-muted-foreground">Запретить создание</p>
              </div>
              <button
                onClick={() => saveServerCreationDisabled(!serverDisabled)}
                className={`relative w-12 h-6 rounded-full transition-colors ${serverDisabled ? 'bg-amber-500' : 'bg-muted'}`}
              >
                <span className={`absolute top-1 size-4 rounded-full bg-primary transition-transform shadow-sm ${serverDisabled ? 'left-7' : 'left-1'}`} />
              </button>
            </div>
          </div>

          {maintenance && (
            <div className="mt-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
              <p className="text-sm text-red-500 font-medium">⚠️ Режим техработ активен!</p>
            </div>
          )}
        </div>

        {/* Модуль лимитов на аккаунты и тарифы */}
        <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary">
                <Sliders className="size-5" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">Модуль лимитов на аккаунты и тарифы</h3>
                <p className="text-sm text-muted-foreground">
                  Ограничения количества серверов и бесплатных тарифов на аккаунт с возможностью выдавать персональные квоты в разделе «Пользователи»
                </p>
              </div>
            </div>
            <button
              onClick={() => saveLimitsEnabled(!limitsEnabled)}
              className={`relative w-12 h-6 rounded-full transition-colors ${limitsEnabled ? 'bg-primary' : 'bg-muted'}`}
            >
              <span className={`absolute top-1 size-4 rounded-full bg-primary transition-transform shadow-sm ${limitsEnabled ? 'left-7' : 'left-1'}`} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-border">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-amber-500" />
                Лимит бесплатных серверов по умолчанию (на 1 аккаунт)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={defaultFreeLimit}
                  onChange={(e) => setDefaultFreeLimit(parseInt(e.target.value, 10) || 0)}
                  className="w-full px-3 py-2 rounded-xl bg-accent border border-border text-sm text-foreground focus:outline-none"
                />
                <button
                  onClick={() => saveDefaultFreeLimit(defaultFreeLimit)}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors whitespace-nowrap"
                >
                  Сохранить
                </button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Сколько бесплатных серверов может создать пользователь, если ему не задан персональный лимит
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Layers className="size-3.5 text-blue-500" />
                Общий лимит активных серверов по умолчанию
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  max="1000"
                  value={defaultTotalLimit}
                  onChange={(e) => setDefaultTotalLimit(parseInt(e.target.value, 10) || 0)}
                  placeholder="0 (безлимит)"
                  className="w-full px-3 py-2 rounded-xl bg-accent border border-border text-sm text-foreground focus:outline-none"
                />
                <button
                  onClick={() => saveDefaultTotalLimit(defaultTotalLimit)}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors whitespace-nowrap"
                >
                  Сохранить
                </button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                0 = безлимитно. Ограничивает суммарное число активных серверов на аккаунте
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Управление ядрами - удалено по запросу */}

      {/* Промокоды */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="size-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <Gift className="size-6 text-primary" />
            </div>
            <div>
              <h3 className="font-medium text-foreground">Промокоды</h3>
              <p className="text-sm text-muted-foreground">Скидки и бонусы на баланс</p>
            </div>
          </div>
          <button 
            onClick={() => setShowNewPromo(true)} 
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-foreground text-background text-sm font-medium hover:bg-foreground/90 transition-colors"
          >
            <Plus className="size-4" />
            Новый
          </button>
        </div>

        {showNewPromo && (
          <div className="mb-6 p-4 rounded-xl bg-accent/30 border border-border">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const form = e.target as HTMLFormElement
                const formData = new FormData(form)
                savePromo({
                  code: formData.get('code') as string,
                  type: newPromoType,
                  value: parseFloat(formData.get('value') as string),
                  maxUses: formData.get('maxUses') ? parseInt(formData.get('maxUses') as string) : null,
                  minAmount: formData.get('minAmount') ? parseFloat(formData.get('minAmount') as string) : null,
                  expiresAt: formData.get('expiresAt') as string || null,
                  isActive: true,
                })
                setNewPromoType('DISCOUNT')
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <input type="text" name="code" required placeholder="Код промокода" className="px-4 py-2.5 rounded-xl bg-background border border-border text-sm text-foreground uppercase focus:outline-none focus:ring-2 focus:ring-primary/20" />
                <CustomSelect
                  options={[
                    { value: 'DISCOUNT', label: 'Скидка (%)' },
                    { value: 'BALANCE', label: 'Баланс (₽)' }
                  ]}
                  value={newPromoType}
                  onChange={(v) => setNewPromoType(v as 'DISCOUNT' | 'BALANCE')}
                  placeholder="Тип"
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <input type="number" name="value" required min="0" step="0.01" placeholder="Значение" className="px-4 py-2.5 rounded-xl bg-background border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20" />
                <input type="number" name="maxUses" min="1" placeholder="Макс. исп." className="px-4 py-2.5 rounded-xl bg-background border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20" />
                <input type="datetime-local" name="expiresAt" className="px-4 py-2.5 rounded-xl bg-background border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <div className="flex gap-3">
                <button type="submit" className="px-4 py-2.5 rounded-xl bg-foreground text-background text-sm font-medium hover:bg-foreground/90 transition-colors">Создать</button>
                <button type="button" onClick={() => { setShowNewPromo(false); setNewPromoType('DISCOUNT') }} className="px-4 py-2.5 rounded-xl bg-accent text-muted-foreground text-sm hover:bg-accent/80 transition-colors">Отмена</button>
              </div>
            </form>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {promos.length === 0 ? (
            <div className="col-span-full text-center text-muted-foreground py-12">
              <Gift className="size-12 mx-auto mb-3 opacity-30" />
              <p>Промокодов пока нет</p>
            </div>
          ) : (
            promos.map((promo) => (
              <div 
                key={promo.id} 
                className={`relative rounded-xl border p-4 transition-all hover:shadow-lg ${
                  promo.isActive 
                    ? 'bg-card border-border' 
                    : 'bg-red-500/5 border-red-500/20 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-foreground tracking-wider">{promo.code}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      promo.type === 'DISCOUNT' ? 'bg-blue-500/20 text-blue-500' : 'bg-emerald-500/20 text-emerald-500'
                    }`}>
                      {promo.type === 'DISCOUNT' ? `${promo.value}%` : `${promo.value} ₽`}
                    </span>
                  </div>
                </div>
                
                <p className="text-sm text-muted-foreground mb-4">
                  {promo._count.usages}{promo.maxUses ? ` / ${promo.maxUses}` : ''} использований
                </p>
                
                <div className="flex items-center gap-1">
                  <button 
                    onClick={() => setEditingPromo(promo)} 
                    className="flex-1 py-2 rounded-lg flex items-center justify-center hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Edit className="size-4" />
                  </button>
                  <button 
                    onClick={() => savePromo({ id: promo.id, isActive: !promo.isActive })} 
                    className={`flex-1 py-2 rounded-lg flex items-center justify-center transition-colors ${
                      promo.isActive ? 'hover:bg-red-500/20 text-red-500' : 'hover:bg-emerald-500/20 text-emerald-500'
                    }`}
                  >
                    {promo.isActive ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                  <button 
                    onClick={() => deletePromo(promo.id)} 
                    className="flex-1 py-2 rounded-lg flex items-center justify-center hover:bg-red-500/20 text-red-500 transition-colors"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Модальное окно редактирования промокода */}
      {mounted && editingPromo && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
          <div className="w-full max-w-md my-auto rounded-2xl bg-card border border-border shadow-2xl p-6 animate-in zoom-in-95 duration-200">
            <h3 className="font-medium text-foreground mb-4">Редактировать промокод</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const form = e.target as HTMLFormElement
                const formData = new FormData(form)
                savePromo({
                  id: editingPromo.id,
                  code: formData.get('code') as string,
                  type: formData.get('type') as 'DISCOUNT' | 'BALANCE',
                  value: parseFloat(formData.get('value') as string),
                  maxUses: formData.get('maxUses') ? parseInt(formData.get('maxUses') as string) : null,
                  expiresAt: formData.get('expiresAt') as string || null,
                })
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <input 
                  type="text" 
                  name="code" 
                  required 
                  defaultValue={editingPromo.code}
                  placeholder="Код" 
                  className="px-4 py-2.5 rounded-xl bg-background border border-border text-sm text-foreground uppercase focus:outline-none focus:ring-2 focus:ring-primary/20" 
                />
                <div>
                  <input type="hidden" name="type" value={editingPromoType} />
                  <CustomSelect
                    value={editingPromoType}
                    onChange={setEditingPromoType}
                    options={[
                      { value: "DISCOUNT", label: "Скидка (%)" },
                      { value: "BALANCE", label: "Баланс (₽)" }
                    ]}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <input 
                  type="number" 
                  name="value" 
                  required 
                  min="0" 
                  step="0.01" 
                  defaultValue={editingPromo.value}
                  placeholder="Значение" 
                  className="px-4 py-2.5 rounded-xl bg-background border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20" 
                />
                <input 
                  type="number" 
                  name="maxUses" 
                  min="1" 
                  defaultValue={editingPromo.maxUses || ''}
                  placeholder="Макс. исп." 
                  className="px-4 py-2.5 rounded-xl bg-background border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20" 
                />
              </div>
              <div className="flex gap-3">
                <button type="submit" className="flex-1 px-4 py-2.5 rounded-xl bg-foreground text-background text-sm font-medium hover:bg-foreground/90 transition-colors">
                  Сохранить
                </button>
                <button 
                  type="button" 
                  onClick={() => setEditingPromo(null)} 
                  className="px-4 py-2.5 rounded-xl bg-accent text-muted-foreground text-sm hover:bg-accent/80 transition-colors"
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
