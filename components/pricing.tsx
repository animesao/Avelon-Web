"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { 
  Server, 
  Cloud, 
  Cpu, 
  HardDrive, 
  Database, 
  Wifi, 
  Code, 
  ShieldCheck, 
  RussianRuble, 
  DollarSign, 
  Euro, 
  Zap, 
  Flame, 
  ArrowRight, 
  LogIn, 
  Archive, 
  Radio,
  Sparkles,
  Layers,
  Check
} from "lucide-react"

const currencies = {
  RUB: { symbol: "₽", rate: 1, icon: RussianRuble },
  USD: { symbol: "$", rate: 0.011, icon: DollarSign },
  EUR: { symbol: "€", rate: 0.010, icon: Euro },
}

type Currency = keyof typeof currencies
type VdsSubType = "promo" | "standard"
type VdsLocation = "de" | "fi"

const codingIcons: Record<string, React.ReactNode> = {
  code: <Code className="size-5 text-muted-foreground" />,
}

export function Pricing() {
  const [categories, setCategories] = useState<Array<{ key: string; name: string; visible: boolean; order: number }>>([
    { key: "MINECRAFT", name: "Minecraft", visible: true, order: 1 },
    { key: "CODING", name: "Coding & Bots", visible: true, order: 2 },
    { key: "VDS", name: "VDS Серверы", visible: true, order: 3 },
  ])
  const [activeCategoryKey, setActiveCategoryKey] = useState<string>("MINECRAFT")
  const [currency, setCurrency] = useState<Currency>("RUB")
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [vdsSubType, setVdsSubType] = useState<VdsSubType>("promo")
  const [vdsLocation, setVdsLocation] = useState<VdsLocation>("de")
  const router = useRouter()
  const searchParams = useSearchParams()

  const [dbPlans, setDbPlans] = useState<any[]>([])
  const [plansLoading, setPlansLoading] = useState(true)
  const [globalDiscount, setGlobalDiscount] = useState<number>(0)

  useEffect(() => {
    checkAuth()
    loadDbPlans()
    fetch('/api/settings/global-discount')
      .then(r => r.json())
      .then(d => setGlobalDiscount(d.discount || 0))
      .catch(() => {})
  }, [])

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/me')
      if (res.ok) {
        const data = await res.json()
        if (data.user?.id !== 'public') {
          setUser(data.user)
        }
      }
    } catch {}
    setLoading(false)
  }

  const loadDbPlans = async () => {
    try {
      const res = await fetch('/api/public/plans')
      if (res.ok) {
        const data = await res.json()
        if (data.plans) {
          setDbPlans(data.plans)
        } else if (Array.isArray(data)) {
          setDbPlans(data)
        }
        if (data.categories && Array.isArray(data.categories)) {
          const visibleCats = data.categories.filter((c: any) => c.visible !== false)
          if (visibleCats.length > 0) {
            setCategories(visibleCats)
            if (!visibleCats.some((c: any) => c.key === activeCategoryKey)) {
              setActiveCategoryKey(visibleCats[0].key)
            }
          }
        }
      }
    } catch (e) {
      console.error('Failed to load plans from DB:', e)
    } finally {
      setPlansLoading(false)
    }
  }

  useEffect(() => {
    const type = searchParams.get('type')
    if (type) {
      const t = type.toLowerCase()
      if (t === 'game' || t === 'minecraft') setActiveCategoryKey('MINECRAFT')
      else if (t === 'vds') setActiveCategoryKey('VDS')
      else if (t === 'coding') setActiveCategoryKey('CODING')
      else setActiveCategoryKey(type.toUpperCase())
    }
  }, [searchParams])

  useEffect(() => {
    const handleSetType = (e: CustomEvent) => {
      const type = e.detail
      if (type) {
        const t = type.toLowerCase()
        if (t === 'game' || t === 'minecraft') setActiveCategoryKey('MINECRAFT')
        else if (t === 'vds') setActiveCategoryKey('VDS')
        else if (t === 'coding') setActiveCategoryKey('CODING')
        else setActiveCategoryKey(type.toUpperCase())
      }
    }
    window.addEventListener('setPricingType', handleSetType as EventListener)
    return () => window.removeEventListener('setPricingType', handleSetType as EventListener)
  }, [])

  const handleSelectPlan = (planId?: string) => {
    if (user) {
      const params = new URLSearchParams()
      params.set('tab', 'create')
      if (planId) params.set('planId', planId)
      if (activeCategoryKey) params.set('category', activeCategoryKey.toLowerCase())
      router.push(`/client?${params.toString()}`)
    } else {
      router.push('/?auth=open')
    }
  }

  // Формируем списки планов из базы данных для выбранной категории
  const getPlansForCurrentTab = () => {
    if (activeCategoryKey === "MINECRAFT") {
      return dbPlans
        .filter((p) => p.category === 'MINECRAFT')
        .map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          mob: p.mobIcon,
          customImg: p.customIcon,
          vcpu: p.cpu ? (p.cpu / 100) : 1,
          ram: p.ram >= 1024 ? `${Math.round(p.ram / 1024)} ГБ` : `${p.ram} МБ`,
          disk: p.disk >= 1024 ? `${Math.round(p.disk / 1024)} ГБ` : `${p.disk} МБ`,
          db: p.databases >= 99 ? '∞' : (p.databases !== undefined ? p.databases : 1),
          backups: p.backups !== undefined ? p.backups : 3,
          allocations: p.allocations !== undefined ? p.allocations : 1,
          port: '1 Гбит/с',
          price: p.price,
          discount: p.discount,
        }))
    }

    if (activeCategoryKey === "CODING") {
      return dbPlans
        .filter((p) => p.category === 'CODING')
        .map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          icon: p.customIcon || "code",
          vcpu: p.cpu ? Math.round(p.cpu / 100) : 2,
          ram: p.ram >= 1024 ? `${Math.round(p.ram / 1024)} ГБ` : `${p.ram} МБ`,
          disk: p.disk >= 1024 ? `${Math.round(p.disk / 1024)} ГБ` : `${p.disk} МБ`,
          db: p.databases >= 99 ? '∞' : (p.databases !== undefined ? p.databases : 1),
          backups: p.backups !== undefined ? p.backups : 3,
          allocations: p.allocations !== undefined ? p.allocations : 1,
          kernelSupport: "full",
          port: '1 Гбит/с',
          price: p.price,
          discount: p.discount,
        }))
    }

    if (activeCategoryKey === "VDS") {
      return dbPlans
        .filter((p) => p.category === 'VDS')
        .filter((p) => {
          let specs: any = {}
          try {
            if (p.vdsCustomSpecs) specs = JSON.parse(p.vdsCustomSpecs)
          } catch {}
          if (vdsSubType === "promo") {
            return specs.vdsType === "promo" || p.name.toUpperCase().startsWith("PROMO")
          } else {
            return specs.vdsType === "standard" || !p.name.toUpperCase().startsWith("PROMO")
          }
        })
        .map((p) => {
          let specs: any = {}
          try {
            if (p.vdsCustomSpecs) specs = JSON.parse(p.vdsCustomSpecs)
          } catch {}

          return {
            id: p.id,
            name: p.name,
            category: p.category,
            cpu: specs.cpuModel || "AMD Ryzen PRO / Intel Xeon",
            vcpu: p.cpu ? Math.round(p.cpu / 100) : 1,
            ram: p.ram >= 1024 ? `${Math.round(p.ram / 1024)} ГБ` : `${p.ram} МБ`,
            disk: p.disk >= 1024 ? `${Math.round(p.disk / 1024)} ГБ` : `${p.disk} МБ`,
            diskType: specs.diskType || "NVMe",
            network: specs.network || "1 Гбит/с",
            location: specs.location || "Germany",
            flag: specs.flag || "/de.png",
            price: p.price,
            discount: p.discount,
          }
        })
    }

    return dbPlans
      .filter((p) => p.category === activeCategoryKey)
      .map((p) => {
        let specs: any = {}
        try {
          if (p.vdsCustomSpecs) specs = JSON.parse(p.vdsCustomSpecs)
        } catch {}

        return {
          id: p.id,
          name: p.name,
          category: p.category,
          customImg: p.customIcon,
          cpu: specs.cpuModel || (p.cpu ? `${p.cpu}% CPU` : undefined),
          vcpu: p.cpu ? (p.cpu >= 100 ? Math.round(p.cpu / 100) : p.cpu / 100) : 1,
          ram: p.ram ? (p.ram >= 1024 ? `${Math.round(p.ram / 1024)} ГБ` : `${p.ram} МБ`) : '—',
          disk: p.disk ? (p.disk >= 1024 ? `${Math.round(p.disk / 1024)} ГБ` : `${p.disk} МБ`) : '—',
          diskType: specs.diskType || "NVMe",
          network: specs.network || "1 Гбит/с",
          location: specs.location || undefined,
          flag: specs.flag || undefined,
          db: p.databases,
          backups: p.backups,
          allocations: p.allocations,
          discount: p.discount,
          price: p.price,
        }
      })
  }

  const plans = getPlansForCurrentTab()
  const { symbol, rate } = currencies[currency]

  const formatPrice = (price: number) => {
    const converted = price * rate
    if (currency === "RUB") {
      return `${Math.round(converted)} ${symbol}`
    }
    return `${converted.toFixed(2)} ${symbol}`
  }

  return (
    <section id="pricing" className="scroll-mt-24 px-4 py-16 sm:px-8 sm:py-24 md:px-16 lg:px-24 relative">
      {/* Декоративное неоновое свечение в секции */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-primary/5 blur-[140px] pointer-events-none rounded-full" />

      <div className="max-w-[1320px] mx-auto relative z-10">
        {/* Заголовок и переключатели */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary mb-3">
              <Sparkles className="size-3" />
              <span>Прозрачные тарифы без скрытых платежей</span>
            </div>
            <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-extrabold text-foreground tracking-tight flex items-center gap-3">
              <span>Тарифные планы</span>
              {globalDiscount > 0 && (
                <span className="px-3 py-1 text-xs font-bold rounded-full bg-gradient-to-r from-red-500/20 to-orange-500/20 text-red-400 border border-red-500/30 flex items-center gap-1.5 animate-pulse">
                  <span>🔥</span>
                  <span>Скидка -{globalDiscount}%</span>
                </span>
              )}
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground mt-2 max-w-xl">
              Выберите производительность под свои задачи. Смена тарифа и автоматический возврат неиспользованных средств в 1 клик.
            </p>
          </div>

          {/* Панель фильтров: Категории и Валюта */}
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Селектор категорий */}
            <div className="flex items-center overflow-x-auto scrollbar-hidden rounded-2xl border border-white/10 bg-card/60 p-1.5 backdrop-blur-xl shadow-lg max-w-full">
              {categories
                .filter(cat => cat.visible)
                .sort((a, b) => a.order - b.order)
                .map((cat) => {
                  const isActive = activeCategoryKey === cat.key
                  return (
                    <button
                      key={cat.key}
                      onClick={() => setActiveCategoryKey(cat.key)}
                      className={`relative flex items-center gap-2 rounded-xl px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer shrink-0 ${
                        isActive
                          ? "bg-foreground text-background shadow-md"
                          : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                      }`}
                    >
                      {cat.key === 'MINECRAFT' ? (
                        <Server className="size-4" />
                      ) : cat.key === 'CODING' ? (
                        <Code className="size-4" />
                      ) : cat.key === 'VDS' ? (
                        <Cloud className="size-4" />
                      ) : (
                        <Zap className="size-4" />
                      )}
                      <span>{cat.name}</span>
                    </button>
                  )
                })}
            </div>

            {/* Селектор валют */}
            <div className="flex items-center rounded-2xl border border-white/10 bg-card/60 p-1.5 backdrop-blur-xl shadow-lg">
              {(Object.keys(currencies) as Currency[]).map((cur) => {
                const isActive = currency === cur
                return (
                  <button
                    key={cur}
                    onClick={() => setCurrency(cur)}
                    className={`flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? "bg-foreground text-background shadow-md"
                        : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                    }`}
                  >
                    <span>{cur}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Дополнительный под-селектор для VDS (PROMO vs STANDARD) */}
        {activeCategoryKey === "VDS" && (
          <div className="mb-8 flex items-center gap-3 overflow-x-auto scrollbar-hidden max-w-full">
            <div className="flex items-center rounded-2xl border border-white/10 bg-card/50 p-1 backdrop-blur-xl">
              <button
                onClick={() => setVdsSubType("promo")}
                className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  vdsSubType === "promo"
                    ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/20"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Flame className="size-4 text-white" />
                <span>VDS PROMO (ХИТ)</span>
              </button>
              <button
                onClick={() => setVdsSubType("standard")}
                className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  vdsSubType === "standard"
                    ? "bg-foreground text-background shadow-md"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Zap className="size-4" />
                <span>VDS STANDARD</span>
              </button>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/10 bg-card/40 text-xs text-muted-foreground font-medium">
              <img src="/de.png" alt="DE" className="size-4 rounded-sm" />
              <span>Германия (Фалькенштайн / Франкфурт)</span>
            </div>
          </div>
        )}

        {/* Сетка тарифов */}
        <div className="grid gap-5 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {plansLoading ? (
            <div className="col-span-full py-16 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
              <div className="size-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              <span className="text-sm">Загружаем тарифы платформы...</span>
            </div>
          ) : plans.length === 0 ? (
            <div className="col-span-full py-16 text-center rounded-3xl border border-white/10 bg-card/30 p-8 text-muted-foreground">
              В этой категории сейчас нет активных тарифов.
            </div>
          ) : (
            plans.map((plan, index) => {
              const planDiscount = ((plan as any).discount && (plan as any).discount > 0) ? (plan as any).discount : globalDiscount
              const isDiscounted = planDiscount > 0
              const finalPrice = isDiscounted ? Math.round(plan.price * (1 - planDiscount / 100)) : plan.price

              return (
                <div
                  key={plan.id || plan.name}
                  className="group relative rounded-3xl border border-white/10 bg-card/40 backdrop-blur-xl p-6 transition-all duration-300 hover:border-primary/40 hover:bg-card/70 hover:-translate-y-1 hover:shadow-2xl hover:shadow-primary/10 flex flex-col justify-between overflow-hidden"
                >
                  {/* Фоновый легкий градиент карточки */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/15 transition-all duration-300 pointer-events-none" />

                  <div>
                    {/* Шапка карточки */}
                    <div className="flex items-start justify-between gap-3 mb-5">
                      <div className="flex items-center gap-3.5">
                        {activeCategoryKey === "MINECRAFT" && "mob" in plan ? (
                          <div className="size-13 rounded-2xl bg-muted/50 border border-white/10 flex items-center justify-center p-1 overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
                            <img
                              src={(plan as any).customImg || `https://mc-heads.net/head/${(plan as any).mob}`}
                              alt={plan.name}
                              className="size-11 object-contain rounded-xl"
                            />
                          </div>
                        ) : (plan as any).customImg ? (
                          <div className="size-13 rounded-2xl bg-muted/50 border border-white/10 flex items-center justify-center p-1 overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
                            <img
                              src={(plan as any).customImg}
                              alt={plan.name}
                              className="size-11 object-contain rounded-xl"
                            />
                          </div>
                        ) : (
                          <div className="size-13 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-primary group-hover:scale-105 transition-transform">
                            {activeCategoryKey === "VDS" ? (
                              <Cloud className="size-6" />
                            ) : activeCategoryKey === "CODING" ? (
                              <Code className="size-6" />
                            ) : (
                              <Server className="size-6" />
                            )}
                          </div>
                        )}

                        <div>
                          <h3 className="font-heading text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                            {plan.name}
                          </h3>
                          <span className="text-xs text-muted-foreground font-medium">
                            {activeCategoryKey === "VDS" ? (plan as any).location : "Game High-FPS"}
                          </span>
                        </div>
                      </div>

                      {/* Бейдж скидки или хит */}
                      {isDiscounted ? (
                        <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-red-500/15 text-red-400 border border-red-500/30">
                          -{planDiscount}%
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 text-[11px] font-medium rounded-full bg-white/5 border border-white/10 text-muted-foreground">
                          NVMe 4.0
                        </span>
                      )}
                    </div>

                    {/* Блок цены */}
                    <div className="rounded-2xl border border-white/5 bg-background/50 p-4 mb-5">
                      <div className="flex items-baseline gap-2">
                        <span className="font-heading text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                          {formatPrice(finalPrice)}
                        </span>
                        {isDiscounted && (
                          <span className="text-xs text-muted-foreground line-through font-medium tabular-nums">
                            {formatPrice(plan.price)}
                          </span>
                        )}
                        <span className="text-xs text-muted-foreground font-medium">/ месяц</span>
                      </div>
                    </div>

                    {/* Список характеристик */}
                    <div className="space-y-2.5 text-xs mb-6">
                      {/* CPU Model for VDS */}
                      {"cpu" in plan && Boolean((plan as any).cpu) && (
                        <div className="flex items-center justify-between py-1 border-b border-white/5">
                          <span className="text-muted-foreground flex items-center gap-1.5">
                            <Cpu className="size-3.5 text-blue-400" />
                            Процессор
                          </span>
                          <span className="font-semibold text-foreground truncate max-w-[170px]">
                            {(plan as any).cpu}
                          </span>
                        </div>
                      )}

                      {/* vCPU */}
                      <div className="flex items-center justify-between py-1 border-b border-white/5">
                        <span className="text-muted-foreground flex items-center gap-1.5">
                          <Cpu className="size-3.5 text-blue-400" />
                          Вычислительные ядра
                        </span>
                        <span className="font-semibold text-foreground tabular-nums">
                          {plan.vcpu} vCPU
                        </span>
                      </div>

                      {/* RAM */}
                      <div className="flex items-center justify-between py-1 border-b border-white/5">
                        <span className="text-muted-foreground flex items-center gap-1.5">
                          <Zap className="size-3.5 text-purple-400" />
                          Оперативная память
                        </span>
                        <span className="font-semibold text-foreground">
                          {plan.ram}
                        </span>
                      </div>

                      {/* Disk */}
                      <div className="flex items-center justify-between py-1 border-b border-white/5">
                        <span className="text-muted-foreground flex items-center gap-1.5">
                          <HardDrive className="size-3.5 text-emerald-400" />
                          Накопитель {activeCategoryKey === "VDS" ? (plan as any).diskType : "NVMe SSD"}
                        </span>
                        <span className="font-semibold text-foreground">
                          {plan.disk}
                        </span>
                      </div>

                      {/* Backups & DB for Game / Coding */}
                      {activeCategoryKey !== "VDS" && "backups" in plan && (
                        <div className="flex items-center justify-between py-1 border-b border-white/5">
                          <span className="text-muted-foreground flex items-center gap-1.5">
                            <Archive className="size-3.5 text-amber-400" />
                            Резервные копии
                          </span>
                          <span className="font-semibold text-foreground">
                            {(plan as any).backups} слота
                          </span>
                        </div>
                      )}

                      {/* Network & Protection */}
                      <div className="flex items-center justify-between py-1 border-b border-white/5">
                        <span className="text-muted-foreground flex items-center gap-1.5">
                          <Wifi className="size-3.5 text-cyan-400" />
                          Канал связи
                        </span>
                        <span className="font-semibold text-foreground">
                          {(plan as any).network || "1 Гбит/с"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between py-1">
                        <span className="text-muted-foreground flex items-center gap-1.5">
                          <ShieldCheck className="size-3.5 text-emerald-400" />
                          Защита от атак
                        </span>
                        <span className="font-semibold text-emerald-400">
                          Game Anti-DDoS
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Кнопка заказа */}
                  <button
                    onClick={() => handleSelectPlan(plan.id)}
                    className="w-full flex items-center justify-center gap-2 rounded-2xl bg-foreground py-3.5 text-sm font-bold text-background transition-all duration-200 hover:bg-foreground/90 hover:scale-[1.01] active:scale-[0.99] shadow-lg cursor-pointer font-heading"
                  >
                    {user ? (
                      <>
                        <span>Настроить и заказать</span>
                        <ArrowRight className="size-4" />
                      </>
                    ) : (
                      <>
                        <LogIn className="size-4" />
                        <span>Войти и заказать</span>
                      </>
                    )}
                  </button>
                </div>
              )
            })
          )}
        </div>
      </div>
    </section>
  )
}
