"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowRight, Cpu, HardDrive, MemoryStick, Database, Archive, Network, MapPin, Check } from "lucide-react"

const currencies = {
  RUB: { symbol: "₽", rate: 1 },
  USD: { symbol: "$", rate: 0.011 },
  EUR: { symbol: "€", rate: 0.01 },
}

type Currency = keyof typeof currencies
type VdsSubType = "promo" | "standard"

const categoryTitles: Record<string, string> = {
  MINECRAFT: "Тарифы Minecraft",
  CODING: "Тарифы для ботов и кода",
  VDS: "VDS серверы",
  DEDICATED: "Выделенные серверы",
  DOMAIN: "Домены",
  STORAGEBOX: "StorageBox",
}

function formatPrice(price: number, currency: Currency) {
  const converted = price * currencies[currency].rate
  if (currency === "RUB") return `${Math.round(converted)} ${currencies[currency].symbol}`
  return `${currencies[currency].symbol}${converted.toFixed(2)}`
}

export function Pricing() {
  const [categories, setCategories] = useState<Array<{ key: string; name: string; visible: boolean; order: number }>>([
    { key: "MINECRAFT", name: "Minecraft", visible: true, order: 1 },
    { key: "CODING", name: "Coding & Bots", visible: true, order: 2 },
    { key: "VDS", name: "VDS серверы", visible: true, order: 3 },
  ])
  const [activeCategoryKey, setActiveCategoryKey] = useState<string>("MINECRAFT")
  const [currency, setCurrency] = useState<Currency>("RUB")
  const [user, setUser] = useState<any>(null)
  const [, setLoading] = useState(true)
  const [vdsSubType, setVdsSubType] = useState<VdsSubType>("promo")
  const router = useRouter()
  const searchParams = useSearchParams()

  const [dbPlans, setDbPlans] = useState<any[]>([])
  const [plansLoading, setPlansLoading] = useState(true)
  const [globalDiscount, setGlobalDiscount] = useState<number>(0)

  useEffect(() => {
    checkAuth()
    loadDbPlans()
    fetch("/api/settings/global-discount")
      .then((r) => r.json())
      .then((d) => setGlobalDiscount(d.discount || 0))
      .catch(() => {})
  }, [])

  const checkAuth = async () => {
    try {
      const res = await fetch("/api/auth/me")
      if (res.ok) {
        const data = await res.json()
        if (data.user?.id !== "public") setUser(data.user)
      }
    } catch {}
    setLoading(false)
  }

  const loadDbPlans = async () => {
    try {
      const res = await fetch("/api/public/plans")
      if (res.ok) {
        const data = await res.json()
        if (data.plans) setDbPlans(data.plans)
        else if (Array.isArray(data)) setDbPlans(data)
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
      console.error("Failed to load plans from DB:", e)
    } finally {
      setPlansLoading(false)
    }
  }

  useEffect(() => {
    const type = searchParams.get("type")
    if (type) {
      const t = type.toLowerCase()
      if (t === "game" || t === "minecraft") setActiveCategoryKey("MINECRAFT")
      else if (t === "vds") setActiveCategoryKey("VDS")
      else if (t === "coding") setActiveCategoryKey("CODING")
      else setActiveCategoryKey(type.toUpperCase())
    }
  }, [searchParams])

  useEffect(() => {
    const handleSetType = (e: CustomEvent) => {
      const type = e.detail
      if (type) {
        const t = type.toLowerCase()
        if (t === "game" || t === "minecraft") setActiveCategoryKey("MINECRAFT")
        else if (t === "vds") setActiveCategoryKey("VDS")
        else if (t === "coding") setActiveCategoryKey("CODING")
        else setActiveCategoryKey(type.toUpperCase())
      }
    }
    window.addEventListener("setPricingType", handleSetType as EventListener)
    return () => window.removeEventListener("setPricingType", handleSetType as EventListener)
  }, [])

  const handleSelectPlan = (planId?: string) => {
    if (user) {
      const params = new URLSearchParams()
      params.set("tab", "create")
      if (planId) params.set("planId", planId)
      if (activeCategoryKey) params.set("category", activeCategoryKey.toLowerCase())
      router.push(`/client?${params.toString()}`)
    } else {
      router.push("/?auth=open")
    }
  }

  const getPlansForCurrentTab = () => {
    if (activeCategoryKey === "MINECRAFT") {
      return dbPlans
        .filter((p) => p.category === "MINECRAFT")
        .map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          mob: p.mobIcon,
          customImg: p.customIcon,
          cpu: p.cpu ? p.cpu / 100 : 1,
          ram: p.ram >= 1024 ? `${Math.round(p.ram / 1024)} ГБ` : `${p.ram} МБ`,
          disk: p.disk >= 1024 ? `${Math.round(p.disk / 1024)} ГБ` : `${p.disk} МБ`,
          db: p.databases >= 99 ? "∞" : p.databases !== undefined ? p.databases : 1,
          backups: p.backups !== undefined ? p.backups : 3,
          allocations: p.allocations !== undefined ? p.allocations : 1,
          price: p.price,
          discount: p.discount,
        }))
    }

    if (activeCategoryKey === "CODING") {
      return dbPlans
        .filter((p) => p.category === "CODING")
        .map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          icon: p.customIcon || "code",
          cpu: p.cpu ? Math.round(p.cpu / 100) : 2,
          ram: p.ram >= 1024 ? `${Math.round(p.ram / 1024)} ГБ` : `${p.ram} МБ`,
          disk: p.disk >= 1024 ? `${Math.round(p.disk / 1024)} ГБ` : `${p.disk} МБ`,
          db: p.databases >= 99 ? "∞" : p.databases !== undefined ? p.databases : 1,
          backups: p.backups !== undefined ? p.backups : 3,
          allocations: p.allocations !== undefined ? p.allocations : 1,
          price: p.price,
          discount: p.discount,
        }))
    }

    if (activeCategoryKey === "VDS") {
      return dbPlans
        .filter((p) => p.category === "VDS")
        .filter((p) => {
          let specs: any = {}
          try {
            if (p.vdsCustomSpecs) specs = JSON.parse(p.vdsCustomSpecs)
          } catch {}
          if (vdsSubType === "promo") return specs.vdsType === "promo" || p.name.toUpperCase().startsWith("PROMO")
          return specs.vdsType === "standard" || !p.name.toUpperCase().startsWith("PROMO")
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
            cpuModel: specs.cpuModel || "AMD Ryzen PRO / Intel Xeon",
            cpu: p.cpu ? Math.round(p.cpu / 100) : 1,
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
          icon: p.customIcon || "server",
          cpu: p.cpu ? Math.round(p.cpu / 100) : 2,
          ram: p.ram >= 1024 ? `${Math.round(p.ram / 1024)} ГБ` : `${p.ram} МБ`,
          disk: p.disk >= 1024 ? `${Math.round(p.disk / 1024)} ГБ` : `${p.disk} МБ`,
          db: p.databases >= 99 ? "∞" : p.databases !== undefined ? p.databases : 1,
          backups: p.backups !== undefined ? p.backups : 3,
          allocations: p.allocations !== undefined ? p.allocations : 1,
          location: specs.location,
          flag: specs.flag,
          price: p.price,
          discount: p.discount,
        }
      })
  }

  const plans = getPlansForCurrentTab()

  const getFinalPrice = (price: number, discount?: number) => {
    const d = globalDiscount > 0 ? globalDiscount : discount
    if (d && d > 0) return Math.round(price * (1 - d / 100))
    return price
  }
  const getDiscount = (discount?: number) => (globalDiscount > 0 ? globalDiscount : discount || 0)

  const visibleCategories = categories.filter((c) => c.visible !== false).sort((a, b) => a.order - b.order)
  const title = categoryTitles[activeCategoryKey] || `Тарифы ${visibleCategories.find((c) => c.key === activeCategoryKey)?.name || ""}`

  return (
    <section id="pricing" className="px-4 sm:px-6 pt-20 sm:pt-28 pb-16">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-muted-foreground mb-3">Тарифы</p>
            <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-foreground">
              {title}
            </h2>
            <p className="mt-4 text-muted-foreground text-base sm:text-lg">
              Актуальные конфигурации и цены. Выберите тариф и запустите сервер после оплаты.
            </p>
          </div>
          <div className="text-sm text-muted-foreground">
            {plans.length > 0 ? <span className="inline-flex items-center rounded-xl border border-border bg-card px-3 py-2">Доступно тарифов: <span className="ml-1 text-foreground font-medium">{plans.length}</span></span> : null}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {visibleCategories.map((cat) => (
              <button
                key={cat.key}
                onClick={() => setActiveCategoryKey(cat.key)}
                className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-colors border ${
                  activeCategoryKey === cat.key
                    ? "bg-foreground text-background border-foreground"
                    : "bg-card text-muted-foreground border-border hover:text-foreground hover:border-foreground/20"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {(Object.keys(currencies) as Currency[]).map((c) => (
              <button
                key={c}
                onClick={() => setCurrency(c)}
                className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  currency === c
                    ? "bg-accent text-foreground border-border"
                    : "bg-transparent text-muted-foreground border-transparent hover:text-foreground"
                }`}
              >
                {currencies[c].symbol} {c}
              </button>
            ))}
          </div>
        </div>

        {activeCategoryKey === "VDS" && (
          <div className="mt-5 inline-flex p-1 rounded-xl bg-accent/60 border border-border">
            {([
              { value: "promo", label: "Promo" },
              { value: "standard", label: "Standard" },
            ] as const).map((opt) => (
              <button
                key={opt.value}
                onClick={() => setVdsSubType(opt.value)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  vdsSubType === opt.value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {plansLoading ? (
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[340px] rounded-2xl border border-border bg-card animate-pulse" />
            ))}
          </div>
        ) : plans.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-10 text-center text-muted-foreground">
            В этой категории пока нет доступных тарифов.
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {plans.map((plan: any, index: number) => {
              const discount = getDiscount(plan.discount)
              const finalPrice = getFinalPrice(plan.price, plan.discount)
              const popular = plans.length > 2 && index === 1

              const specs = activeCategoryKey === "VDS"
                ? [
                    { icon: Cpu, label: "CPU", value: `${plan.cpu} vCPU`, sub: plan.cpuModel },
                    { icon: MemoryStick, label: "RAM", value: plan.ram },
                    { icon: HardDrive, label: "Диск", value: `${plan.disk} ${plan.diskType || ""}`.trim() },
                    { icon: Network, label: "Сеть", value: plan.network },
                    { icon: MapPin, label: "Локация", value: plan.location },
                  ]
                : [
                    { icon: Cpu, label: "CPU", value: `${plan.cpu} vCPU` },
                    { icon: MemoryStick, label: "RAM", value: plan.ram },
                    { icon: HardDrive, label: "NVMe", value: plan.disk },
                    { icon: Database, label: "БД", value: String(plan.db) },
                    { icon: Archive, label: "Бэкапы", value: String(plan.backups) },
                    { icon: Network, label: "Порты", value: String(plan.allocations) },
                  ]

              return (
                <div
                  key={plan.id}
                  className={`group relative rounded-2xl border bg-card p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                    popular ? "border-primary/40 shadow-md shadow-primary/5" : "border-border hover:border-foreground/15"
                  }`}
                >
                  {popular && (
                    <div className="absolute top-4 right-4 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                      Популярный
                    </div>
                  )}

                  <div className="flex items-start gap-3 pr-20">
                    {plan.customImg ? (
                      <img src={plan.customImg} alt={plan.name} className="size-11 rounded-xl object-cover bg-accent" />
                    ) : plan.mob ? (
                      <img src={`https://mc-heads.net/avatar/${encodeURIComponent(plan.mob)}/64`} alt={plan.name} className="size-11 rounded-xl object-cover bg-accent" loading="lazy" />
                    ) : plan.flag ? (
                      <img src={plan.flag} alt={plan.location || plan.name} className="size-11 rounded-xl object-cover bg-accent" />
                    ) : (
                      <div className="size-11 rounded-xl bg-accent border border-border flex items-center justify-center text-sm font-bold text-foreground">
                        {String(plan.name || "?").slice(0, 1)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-heading text-lg font-semibold text-foreground truncate">{plan.name}</h3>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        {activeCategoryKey === "VDS" ? "Виртуальный сервер" : activeCategoryKey === "MINECRAFT" ? "Игровой сервер" : "Сервер"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 space-y-3">
                    {specs.map((spec) => (
                      <div key={spec.label} className="flex items-center justify-between gap-4 text-sm">
                        <div className="flex items-center gap-2 text-muted-foreground min-w-0">
                          <spec.icon className="size-4 shrink-0" />
                          <span>{spec.label}</span>
                        </div>
                        <div className="text-right min-w-0">
                          <span className="text-foreground font-medium">{spec.value}</span>
                          {spec.sub && <div className="text-[11px] text-muted-foreground truncate max-w-[180px]">{spec.sub}</div>}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 pt-5 border-t border-border flex items-end justify-between gap-4">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="font-heading text-2xl font-bold text-foreground">{formatPrice(finalPrice, currency)}</span>
                        <span className="text-sm text-muted-foreground">/ мес</span>
                      </div>
                      {discount > 0 && (
                        <div className="mt-1 flex items-center gap-2 text-xs">
                          <span className="text-muted-foreground line-through">{formatPrice(plan.price, currency)}</span>
                          <span className="text-emerald-500 font-medium">-{discount}%</span>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => handleSelectPlan(plan.id)}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        popular
                          ? "bg-foreground text-background hover:bg-foreground/90"
                          : "bg-accent text-foreground hover:bg-accent/80 border border-border"
                      }`}
                    >
                      Заказать
                      <ArrowRight className="size-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-emerald-500" />Активация после оплаты</span>
          <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-emerald-500" />Защита и панель управления</span>
          <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-emerald-500" />Поддержка в тикетах</span>
        </div>
      </div>
    </section>
  )
}
