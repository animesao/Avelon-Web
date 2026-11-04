"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Server, Cloud, Cpu, HardDrive, Database, Wifi, Code, Shield, RussianRuble, DollarSign, Euro, Lock, Zap, Flame, ArrowRight, LogIn, Archive, Radio } from "lucide-react"
// import { publicGamePlans } from "@/lib/public-plans" // закомментировано: теперь данные загружаются из БД


// --- СТАТИЧЕСКИЕ ТАРИФЫ (ЗАКОММЕНТИРОВАНО - ТЕПЕРЬ ЗАГРУЖАЮТСЯ ИЗ БД) ---
/*
const vdsPlansPromo = [
  { name: "PROMO-1", cpu: "AMD Ryzen 7 1700X PRO", vcpu: 1, ram: "2 ГБ", disk: "20 ГБ", diskType: "NVMe", network: "1 Гбит/с", location: "Germany", flag: "/de.png", price: 110 },
  { name: "PROMO-2", cpu: "AMD Ryzen 7 1700X PRO", vcpu: 3, ram: "4 ГБ", disk: "40 ГБ", diskType: "NVMe", network: "1 Гбит/с", location: "Germany", flag: "/de.png", price: 199 },
  { name: "PROMO-3", cpu: "AMD Ryzen 7 1700X PRO", vcpu: 4, ram: "6 ГБ", disk: "60 ГБ", diskType: "NVMe", network: "1 Гбит/с", location: "Germany", flag: "/de.png", price: 299 },
  { name: "PROMO-4", cpu: "AMD Ryzen 7 1700X PRO", vcpu: 5, ram: "12 ГБ", disk: "80 ГБ", diskType: "NVMe", network: "1 Гбит/с", location: "Germany", flag: "/de.png", price: 429 },
  { name: "PROMO-5", cpu: "AMD Ryzen 7 1700X PRO", vcpu: 6, ram: "16 ГБ", disk: "100 ГБ", diskType: "NVMe", network: "1 Гбит/с", location: "Germany", flag: "/de.png", price: 579 },
  { name: "PROMO-6", cpu: "AMD Ryzen 7 1700X PRO", vcpu: 8, ram: "24 ГБ", disk: "150 ГБ", diskType: "NVMe", network: "1 Гбит/с", location: "Germany", flag: "/de.png", price: 799 },
]

const vdsPlansStandard = [
  { name: "DE-1", cpu: "Intel Core i5-12500", vcpu: 1, ram: "2 ГБ", disk: "40 ГБ", diskType: "SSD", network: "1 Гбит/с", location: "Germany", flag: "/de.png", price: 149 },
  { name: "DE-2", cpu: "Intel Core i5-12500", vcpu: 2, ram: "4 ГБ", disk: "80 ГБ", diskType: "SSD", network: "1 Гбит/с", location: "Germany", flag: "/de.png", price: 319 },
  { name: "DE-3", cpu: "Intel Core i5-12500", vcpu: 4, ram: "8 ГБ", disk: "160 ГБ", diskType: "SSD", network: "1 Гбит/с", location: "Germany", flag: "/de.png", price: 520 },
  { name: "DE-4", cpu: "Intel Core i5-12500", vcpu: 6, ram: "16 ГБ", disk: "240 ГБ", diskType: "SSD", network: "1 Гбит/с", location: "Germany", flag: "/de.png", price: 859 },
  { name: "DE-5", cpu: "Intel Core i5-12500", vcpu: 8, ram: "24 ГБ", disk: "240 ГБ", diskType: "SSD", network: "1 Гбит/с", location: "Germany", flag: "/de.png", price: 1099 },
  { name: "DE-6", cpu: "Intel Core i5-12500", vcpu: 12, ram: "32 ГБ", disk: "450 ГБ", diskType: "SSD", network: "1 Гбит/с", location: "Germany", flag: "/de.png", price: 1599 },
]

const codingPlans = [
  { name: "Junior", icon: "code", vcpu: 2, ram: "4 ГБ", disk: "50 ГБ", kernelSupport: "full", port: "1 Гбит/с", price: 150 },
  { name: "Middle", icon: "code", vcpu: 4, ram: "8 ГБ", disk: "100 ГБ", kernelSupport: "full", port: "1 Гбит/с", price: 300 },
  { name: "Senior", icon: "code", vcpu: 6, ram: "16 ГБ", disk: "200 ГБ", kernelSupport: "full", port: "1 Гбит/с", price: 550 },
  { name: "Lead", icon: "code", vcpu: 8, ram: "32 ГБ", disk: "400 ГБ", kernelSupport: "full", port: "1 Гбит/с", price: 900 },
  { name: "Architect", icon: "code", vcpu: 12, ram: "64 ГБ", disk: "800 ГБ", kernelSupport: "full", port: "1 Гбит/с", price: 1500 },
]
*/

const currencies = {
  RUB: { symbol: "₽", rate: 1, icon: RussianRuble },
  UAH: { symbol: "₴", rate: 0.45, icon: () => <span className="text-xs font-bold">₴</span> },
  USD: { symbol: "$", rate: 0.011, icon: DollarSign },
  EUR: { symbol: "€", rate: 0.010, icon: Euro },
}

type Currency = keyof typeof currencies
type VdsSubType = "standard" | "promo"
type VdsLocation = "de" | "fi"

const codingIcons: Record<string, React.ReactNode> = {
  code: <Code className="size-5 text-muted-foreground" />,
}

export function Pricing() {
  const [categories, setCategories] = useState<Array<{ key: string; name: string; visible: boolean; order: number }>>([
    { key: "MINECRAFT", name: "Minecraft", visible: true, order: 1 },
    { key: "CODING", name: "Coding", visible: true, order: 2 },
    { key: "VDS", name: "VDS", visible: true, order: 3 },
  ])
  const [activeCategoryKey, setActiveCategoryKey] = useState<string>("MINECRAFT")
  const [currency, setCurrency] = useState<Currency>("RUB")
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [indicatorStyle, setIndicatorStyle] = useState({ width: 0, left: 0 })
  const [currencyIndicatorStyle, setCurrencyIndicatorStyle] = useState({ width: 0, left: 0 })
  const [vdsSubType, setVdsSubType] = useState<VdsSubType>("promo")
  const [vdsIndicatorStyle, setVdsIndicatorStyle] = useState({ width: 0, left: 0 })
  const [vdsLocation, setVdsLocation] = useState<VdsLocation>("de")
  const [locationIndicatorStyle, setLocationIndicatorStyle] = useState({ width: 0, left: 0 })
  const tabsRef = useRef<HTMLDivElement>(null)
  const currencyRef = useRef<HTMLDivElement>(null)
  const vdsTabsRef = useRef<HTMLDivElement>(null)
  const locationRef = useRef<HTMLDivElement>(null)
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
          setCategories(visibleCats)
          if (visibleCats.length > 0 && !visibleCats.some((c: any) => c.key === activeCategoryKey)) {
            setActiveCategoryKey(visibleCats[0].key)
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

  useEffect(() => {
    const updateIndicator = () => {
      if (!tabsRef.current) return
      const activeButton = tabsRef.current.querySelector(`[data-category="${activeCategoryKey}"]`) as HTMLButtonElement
      if (activeButton) {
        setIndicatorStyle({
          width: activeButton.offsetWidth,
          left: activeButton.offsetLeft,
        })
      }
    }
    updateIndicator()
    window.addEventListener('resize', updateIndicator)
    return () => window.removeEventListener('resize', updateIndicator)
  }, [activeCategoryKey, categories])

  useEffect(() => {
    const updateCurrencyIndicator = () => {
      if (!currencyRef.current) return
      const activeButton = currencyRef.current.querySelector(`[data-currency="${currency}"]`) as HTMLButtonElement
      if (activeButton) {
        setCurrencyIndicatorStyle({
          width: activeButton.offsetWidth,
          left: activeButton.offsetLeft,
        })
      }
    }
    updateCurrencyIndicator()
    window.addEventListener('resize', updateCurrencyIndicator)
    return () => window.removeEventListener('resize', updateCurrencyIndicator)
  }, [currency])

  useEffect(() => {
    const updateVdsIndicator = () => {
      if (!vdsTabsRef.current) return
      const activeButton = vdsTabsRef.current.querySelector(`[data-vds-type="${vdsSubType}"]`) as HTMLButtonElement
      if (activeButton) {
        setVdsIndicatorStyle({
          width: activeButton.offsetWidth,
          left: activeButton.offsetLeft,
        })
      }
    }
    updateVdsIndicator()
    window.addEventListener('resize', updateVdsIndicator)
    return () => window.removeEventListener('resize', updateVdsIndicator)
  }, [vdsSubType, activeCategoryKey])

  useEffect(() => {
    const updateLocationIndicator = () => {
      if (!locationRef.current) return
      const activeButton = locationRef.current.querySelector(`[data-location="${vdsLocation}"]`) as HTMLButtonElement
      if (activeButton) {
        setLocationIndicatorStyle({
          width: activeButton.offsetWidth,
          left: activeButton.offsetLeft,
        })
      }
    }
    updateLocationIndicator()
    window.addEventListener('resize', updateLocationIndicator)
    return () => window.removeEventListener('resize', updateLocationIndicator)
  }, [vdsLocation, activeCategoryKey, vdsSubType])

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/me')
      if (res.ok) {
        const data = await res.json()
        if (data.user?.id === 'public') {
          setUser(null)
        } else {
          setUser(data.user)
        }
      }
    } catch {}
    setLoading(false)
  }

  const handleSelectPlan = () => {
    if (user) {
      router.push('/client')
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
          supportedLanguages: p.supportedLanguages,
          egg: p.egg,
          eggOptions: p.eggOptions,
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
          supportedLanguages: p.supportedLanguages,
          egg: p.egg,
          eggOptions: p.eggOptions,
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
          // Фильтр по типу promo / standard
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
            cpu: specs.cpuModel || "High Performance CPU",
            vcpu: p.cpu ? Math.round(p.cpu / 100) : 1,
            ram: p.ram >= 1024 ? `${Math.round(p.ram / 1024)} ГБ` : `${p.ram} МБ`,
            disk: p.disk >= 1024 ? `${Math.round(p.disk / 1024)} ГБ` : `${p.disk} МБ`,
            diskType: specs.diskType || "NVMe",
            network: specs.network || "1 Гбит/с",
            location: specs.location || "Germany",
            flag: specs.flag || "/de.png",
            price: p.price,
          }
        })
    }

    // Для любых других (пользовательских) категорий (DEDICATED, DOMAIN, STORAGEBOX, VPN, etc.)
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
          diskType: specs.diskType || "SSD",
          network: specs.network || "1 Гбит/с",
          location: specs.location || undefined,
          flag: specs.flag || undefined,
          db: p.databases,
          backups: p.backups,
          allocations: p.allocations,
          supportedLanguages: p.supportedLanguages,
          egg: p.egg,
          eggOptions: p.eggOptions,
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
    <section id="pricing" className="scroll-mt-32 px-4 py-12 sm:px-8 sm:py-20 md:px-16 lg:px-24">
      <div className="max-w-[1320px] mx-auto">
        {/* Header */}
        <div className="flex flex-col gap-4 mb-6 sm:mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1 sm:mb-2">
                <h2 className="font-heading text-xl font-bold text-foreground sm:text-2xl md:text-3xl">
                  Тарифы
                </h2>
                {globalDiscount > 0 && (
                  <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-red-500/15 text-red-400 border border-red-500/30 flex items-center gap-1.5 animate-pulse">
                    <span>🔥</span>
                    <span>Скидка -{globalDiscount}%</span>
                  </span>
                )}
              </div>
              <p className="text-sm sm:text-base text-muted-foreground">
                Выберите подходящий тариф для вашего сервера
              </p>
            </div>
          </div>
          
          {/* Service and Currency Selection */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <div ref={tabsRef} className="relative flex rounded-lg border border-border/50 bg-card/50 p-1 overflow-x-auto scrollbar-hide">
              <div
                className="absolute top-1 h-[calc(100%-8px)] rounded-md bg-primary transition-all duration-300 ease-out"
                style={{
                  width: indicatorStyle.width,
                  left: indicatorStyle.left,
                }}
              />
              {categories
                .filter(cat => cat.visible)
                .sort((a, b) => a.order - b.order)
                .map((cat) => {
                  return (
                    <button
                      key={cat.key}
                      data-category={cat.key}
                      onClick={() => setActiveCategoryKey(cat.key)}
                      className={`relative z-10 flex items-center gap-1 sm:gap-1.5 rounded-md px-2.5 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                        activeCategoryKey === cat.key ? "text-primary-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {cat.key === 'MINECRAFT' ? (
                        <Server className="size-3.5 sm:size-4" />
                      ) : cat.key === 'CODING' ? (
                        <Code className="size-3.5 sm:size-4" />
                      ) : cat.key === 'VDS' ? (
                        <Cloud className="size-3.5 sm:size-4" />
                      ) : (
                        <Zap className="size-3.5 sm:size-4" />
                      )}
                      {cat.name}
                    </button>
                  )
                })}
            </div>

            <div ref={currencyRef} className="relative flex rounded-lg border border-border/50 bg-card/50 p-1 self-start sm:self-auto">
              <div
                className="absolute top-1 h-[calc(100%-8px)] rounded-md bg-primary transition-all duration-300 ease-out"
                style={{
                  width: currencyIndicatorStyle.width,
                  left: currencyIndicatorStyle.left,
                }}
              />
              {(Object.keys(currencies) as Currency[]).map((cur) => {
                const CurrencyIcon = currencies[cur].icon
                return (
                  <button
                    key={cur}
                    data-currency={cur}
                    onClick={() => setCurrency(cur)}
                    className={`relative z-10 flex items-center gap-1 rounded-md px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-medium ${
                      currency === cur ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <CurrencyIcon className="size-3 sm:size-3.5" />
                    {cur}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* VDS Sub-tabs */}
        {activeCategoryKey === "VDS" && (
          <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row gap-2 sm:gap-3">
            {/* Location selector */}
            <div 
              ref={locationRef} 
              className="relative inline-flex rounded-lg border border-border/50 bg-card/50 p-1 min-h-[40px] sm:min-h-[44px] items-center"
            >
              <span className="flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-foreground">
                <img src="/de.png" alt="Germany" className="size-4 rounded-sm" />
                Germany
              </span>
            </div>

            {/* Plan type selector */}
            <div ref={vdsTabsRef} className="relative inline-flex rounded-lg border border-border/50 bg-card/50 p-1">
              <div
                className="absolute top-1 h-[calc(100%-8px)] rounded-md bg-primary transition-all duration-300 ease-out"
                style={{
                  width: vdsIndicatorStyle.width,
                  left: vdsIndicatorStyle.left,
                }}
              />
              <button
                data-vds-type="promo"
                onClick={() => setVdsSubType("promo")}
                className={`relative z-10 flex items-center gap-1.5 rounded-md px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium ${
                  vdsSubType === "promo" ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Flame className="size-3.5 sm:size-4" />
                VDS - PROMO
                <span className="ml-1 px-1.5 py-0.5 text-[10px] rounded bg-orange-500/20 text-orange-400 font-semibold">
                  ХИТ
                </span>
              </button>
              <button
                data-vds-type="standard"
                onClick={() => setVdsSubType("standard")}
                className={`relative z-10 flex items-center gap-1.5 rounded-md px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium ${
                  vdsSubType === "standard" ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Zap className="size-3.5 sm:size-4" />
                VDS
              </button>
            </div>
          </div>
        )}

        {/* Pricing Grid */}
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {plansLoading ? (
            <div className="col-span-full py-12 text-center text-muted-foreground">
              Загрузка тарифов...
            </div>
          ) : plans.length === 0 ? (
            <div className="col-span-full py-12 text-center text-muted-foreground">
              Тарифы в этой категории временно недоступны
            </div>
          ) : (
            plans.map((plan, index) => (
              <div
                key={plan.id || plan.name}
                className="relative rounded-xl sm:rounded-2xl border border-border/50 bg-card/30 backdrop-blur-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300"
                style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}
              >
                {/* Promo badge - removed */}
                {/* Header */}
                <div className="p-4 sm:p-5 pb-3 sm:pb-4">
                  <div className="flex items-center gap-3">
                    {activeCategoryKey === "MINECRAFT" && "mob" in plan ? (
                      <img
                        src={(plan as any).customImg || `https://mc-heads.net/head/${(plan as any).mob}`}
                        alt={plan.name}
                        className="size-11 sm:size-12 rounded-xl"
                      />
                    ) : (plan as any).customImg ? (
                      <img
                        src={(plan as any).customImg}
                        alt={plan.name}
                        className="size-11 sm:size-12 rounded-xl object-contain bg-muted/40 p-1"
                      />
                    ) : activeCategoryKey === "CODING" && "icon" in plan ? (
                      <div className="flex size-11 sm:size-12 items-center justify-center rounded-xl bg-muted/50">
                        {codingIcons[(plan as any).icon] || <Code className="size-5 sm:size-6 text-muted-foreground" />}
                      </div>
                    ) : activeCategoryKey === "VDS" ? (
                      <div className="flex size-11 sm:size-12 items-center justify-center rounded-xl bg-muted/50">
                        <Cloud className="size-5 sm:size-6 text-muted-foreground" />
                      </div>
                    ) : (
                      <div className="flex size-11 sm:size-12 items-center justify-center rounded-xl bg-muted/50">
                        <Server className="size-5 sm:size-6 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1">
                      <h3 className="font-heading text-base sm:text-lg font-semibold text-foreground">{plan.name}</h3>
                      <span className="text-[10px] sm:text-xs text-muted-foreground/80 uppercase tracking-wider">
                        {categories.find(c => c.key === activeCategoryKey)?.name || plan.category}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Price */}
                <div className="border-y border-border/30 bg-muted/30 px-4 sm:px-5 py-2.5 sm:py-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-heading text-xl sm:text-2xl font-bold text-foreground transition-all duration-300">
                        {formatPrice(globalDiscount > 0 ? Math.round(plan.price * (1 - globalDiscount / 100)) : plan.price)}
                      </span>
                      {globalDiscount > 0 && (
                        <span className="text-xs text-muted-foreground line-through font-mono">
                          {formatPrice(plan.price)}
                        </span>
                      )}
                      <span className="text-[10px] sm:text-xs text-muted-foreground">/мес</span>
                    </div>

                    {globalDiscount > 0 && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-red-500 text-white shadow-sm shadow-red-500/20">
                        -{globalDiscount}%
                      </span>
                    )}
                  </div>
                </div>

                {/* Specs */}
                <div className="p-4 sm:p-5 pt-3 sm:pt-4">
                  <div className="space-y-2">
                    {/* CPU for VDS */}
                    {"cpu" in plan && Boolean((plan as any).cpu) && (
                      <>
                        <div className="flex items-center justify-between text-xs sm:text-sm">
                          <div className="flex items-center gap-2">
                            <Cpu className="size-3.5 sm:size-4 text-muted-foreground" />
                            <span className="text-muted-foreground">CPU</span>
                          </div>
                          <span className="font-medium text-foreground bg-muted/50 px-2 py-0.5 rounded-md text-[10px] sm:text-xs">{(plan as any).cpu}</span>
                        </div>
                        <div className="h-px bg-border/30" />
                      </>
                    )}
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <div className="flex items-center gap-2">
                        <Cpu className="size-3.5 sm:size-4 text-muted-foreground" />
                        <span className="text-muted-foreground">vCPU</span>
                      </div>
                      <span className="font-medium text-foreground bg-muted/50 px-2 py-0.5 rounded-md">{plan.vcpu}</span>
                    </div>
                    <div className="h-px bg-border/30" />
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <div className="flex items-center gap-2">
                        <Server className="size-3.5 sm:size-4 text-muted-foreground" />
                        <span className="text-muted-foreground">RAM</span>
                      </div>
                      <span className="font-medium text-foreground bg-muted/50 px-2 py-0.5 rounded-md">{plan.ram}</span>
                    </div>
                    <div className="h-px bg-border/30" />
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <div className="flex items-center gap-2">
                        <HardDrive className="size-3.5 sm:size-4 text-muted-foreground" />
                        <span className="text-muted-foreground">{activeCategoryKey === "VDS" ? (plan as any).diskType : "NVMe"}</span>
                      </div>
                      <span className="font-medium text-foreground bg-muted/50 px-2 py-0.5 rounded-md">{plan.disk}</span>
                    </div>
                    {/* Базы данных (для не-VDS тарифов) */}
                    {activeCategoryKey !== "VDS" && "db" in plan && (plan as any).db !== undefined && (
                      <>
                        <div className="h-px bg-border/30" />
                        <div className="flex items-center justify-between text-xs sm:text-sm">
                          <div className="flex items-center gap-2">
                            <Database className="size-3.5 sm:size-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Базы данных</span>
                          </div>
                          <span className="font-medium text-foreground bg-muted/50 px-2 py-0.5 rounded-md">{(plan as any).db}</span>
                        </div>
                      </>
                    )}

                    {/* Бэкапы (для не-VDS тарифов) */}
                    {activeCategoryKey !== "VDS" && "backups" in plan && (plan as any).backups !== undefined && (
                      <>
                        <div className="h-px bg-border/30" />
                        <div className="flex items-center justify-between text-xs sm:text-sm">
                          <div className="flex items-center gap-2">
                            <Archive className="size-3.5 sm:size-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Бэкапы</span>
                          </div>
                          <span className="font-medium text-foreground bg-muted/50 px-2 py-0.5 rounded-md">{(plan as any).backups}</span>
                        </div>
                      </>
                    )}

                    {/* Порты (для не-VDS тарифов) */}
                    {activeCategoryKey !== "VDS" && "allocations" in plan && (plan as any).allocations !== undefined && (
                      <>
                        <div className="h-px bg-border/30" />
                        <div className="flex items-center justify-between text-xs sm:text-sm">
                          <div className="flex items-center gap-2">
                            <Radio className="size-3.5 sm:size-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Порты</span>
                          </div>
                          <span className="font-medium text-foreground bg-muted/50 px-2 py-0.5 rounded-md">{(plan as any).allocations}</span>
                        </div>
                      </>
                    )}
                    <div className="h-px bg-border/30" />
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <div className="flex items-center gap-2">
                        <Wifi className="size-3.5 sm:size-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Сеть</span>
                      </div>
                      <span className="font-medium text-foreground bg-muted/50 px-2 py-0.5 rounded-md">
                        {activeCategoryKey === "VDS" ? (plan as any).network : ((plan as any).port || "1 Гбит/с")}
                      </span>
                    </div>
                    {/* Location for VDS */}
                    {activeCategoryKey === "VDS" && "location" in plan && (
                      <>
                        <div className="h-px bg-border/30" />
                        <div className="flex items-center justify-between text-xs sm:text-sm">
                          <div className="flex items-center gap-2">
                            <img src={(plan as any).flag} alt={(plan as any).location} className="size-3.5 sm:size-4 rounded-sm" />
                            <span className="text-muted-foreground">Локация</span>
                          </div>
                          <span className="font-medium text-foreground bg-muted/50 px-2 py-0.5 rounded-md">{(plan as any).location}</span>
                        </div>
                      </>
                    )}
                  </div>

                  {(() => {
                    let langs: string[] = []
                    if ("supportedLanguages" in plan && plan.supportedLanguages) {
                      try { langs = JSON.parse(plan.supportedLanguages as string) } catch {}
                    }
                    if (langs.length === 0) {
                      const pAny = plan as any
                      const eggNames: string[] = []
                      if (pAny.egg?.name) eggNames.push(pAny.egg.name)
                      if (Array.isArray(pAny.eggOptions)) {
                        pAny.eggOptions.forEach((opt: any) => {
                          if (opt.egg?.name) eggNames.push(opt.egg.name)
                        })
                      }
                      eggNames.forEach(name => {
                        const low = name.toLowerCase()
                        if ((low.includes("node") || low.includes("js")) && !langs.includes("nodejs")) langs.push("nodejs")
                        if (low.includes("python") && !langs.includes("python")) langs.push("python")
                        if (low.includes("rust") && !langs.includes("rust")) langs.push("rust")
                        if (low.includes("go") && !langs.includes("go")) langs.push("go")
                        if (low.includes("bun") && !langs.includes("bun")) langs.push("bun")
                        if (low.includes("php") && !langs.includes("php")) langs.push("php")
                        if (low.includes("c#") && !langs.includes("csharp")) langs.push("csharp")
                      })
                    }
                    if (langs.length === 0 && (activeCategoryKey === "CODING" || ("kernelSupport" in plan && plan.kernelSupport))) {
                      langs = ["nodejs", "python"]
                    }

                    if (langs.length === 0) return null

                    const langIcons: Record<string, { icon?: string; badge?: string; name: string }> = {
                      nodejs: { icon: "/nodejs.png", name: "Node.js" },
                      python: { icon: "/python.png", name: "Python" },
                      java: { badge: "☕", name: "Java" },
                      go: { badge: "🐹", name: "Go" },
                      rust: { badge: "🦀", name: "Rust" },
                      php: { badge: "🐘", name: "PHP" },
                      csharp: { badge: "🔷", name: "C#" },
                      bun: { badge: "🥟", name: "Bun" },
                    }

                    return (
                      <>
                        <div className="h-px bg-border/30 my-2" />
                        <div className="flex items-center justify-between text-xs sm:text-sm">
                          <div className="flex items-center gap-2">
                            <Code className="size-3.5 sm:size-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Поддержка</span>
                          </div>
                          <div className="flex items-center gap-1.5 bg-muted/50 px-2 py-1 rounded-md">
                            {langs.map((l) => {
                              const info = langIcons[l] || { badge: "⚙️", name: l }
                              return info.icon ? (
                                <img key={l} src={info.icon} alt={info.name} className="size-4 object-contain" title={info.name} />
                              ) : (
                                <span key={l} className="text-xs" title={info.name}>{info.badge}</span>
                              )
                            })}
                          </div>
                        </div>
                      </>
                    )
                  })()}

                  {/* Button */}
                  <div className="mt-3 sm:mt-4">
                    {loading ? (
                      <button disabled className="w-full rounded-xl border border-border/50 bg-muted/30 py-2.5 sm:py-3 text-xs sm:text-sm font-medium text-muted-foreground">
                        Загрузка...
                      </button>
                    ) : (
                      <button 
                        onClick={handleSelectPlan}
                        className="w-full rounded-xl bg-foreground py-2.5 sm:py-3 text-xs sm:text-sm font-medium text-background flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                      >
                        {user ? (
                          <>
                            Выбрать тариф
                            <ArrowRight className="size-4" />
                          </>
                        ) : (
                          <>
                            <LogIn className="size-4" />
                            Войти и выбрать
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  )
}
