"use client"

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { 
  Server, Loader2, Check, ChevronRight, ChevronDown, ChevronLeft,
  Cloud, Code, MemoryStick, Cpu, HardDrive, Monitor, Eye, EyeOff, 
  RefreshCw, Copy, Zap, Shield, Globe, Lock, Clock, Database, 
  Archive, Radio, Sparkles, CheckCircle2, AlertCircle, ArrowRight,
  Wallet, Layers, Wifi, ShieldCheck, Terminal, Flame, Info
} from "lucide-react"
import { type User, type ServerData, type Plan, type VdsPlan, type Node, type Currency, type VdsOsImage, currencies, locationFlags } from "../types"
import { formatPrice, formatBytes, calculateNodeLoad } from "../utils"
import { notify } from "@/lib/notify"
import { formatDurationRu } from "@/lib/duration"

const osLogos: Record<string, string> = {
  ubuntu: "https://cdn.simpleicons.org/ubuntu/E95420",
  debian: "https://cdn.simpleicons.org/debian/A81D33",
  centos: "https://raw.githubusercontent.com/devicons/devicon/master/icons/centos/centos-original.svg",
  windows: "https://raw.githubusercontent.com/devicons/devicon/master/icons/windows11/windows11-original.svg",
  alma: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/AlmaLinux_Icon_Logo.svg/960px-AlmaLinux_Icon_Logo.svg.png",
  rocky: "https://cdn.simpleicons.org/rockylinux/10B981",
}

function getOsLogo(osName: string): string | null {
  const nameLower = osName.toLowerCase()
  for (const [key, url] of Object.entries(osLogos)) {
    if (nameLower.includes(key)) return url
  }
  return null
}

function generatePassword(length: number = 16): string {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*"
  let password = "aA1!"
  for (let i = 4; i < length; i++) password += chars[Math.floor(Math.random() * chars.length)]
  return password.split("").sort(() => Math.random() - 0.5).join("")
}

function generateVdsName(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789"
  let suffix = ""
  for (let i = 0; i < 4; i++) suffix += chars[Math.floor(Math.random() * chars.length)]
  return `vds-${suffix}`
}

function generateGameName(category: string): string {
  const prefix = category === "CODING" ? "app" : "mc"
  const num = Math.floor(100 + Math.random() * 900)
  return `${prefix}-srv-${num}`
}

interface CreateTabProps {
  user: User
  servers: ServerData[]
  plans: Plan[]
  vdsPlans: VdsPlan[]
  nodes: Node[]
  loadingPlans: boolean
  loadingVdsPlans: boolean
  onCreateServer: (
    planId: string, 
    nodeId: string, 
    name: string, 
    eggId: string | null, 
    promoCode: string | null, 
    periodDays?: number, 
    language?: string | null,
    locationId?: string | null
  ) => Promise<void>
  creating: boolean
  createError: string | null
  onVdsCreated?: () => void
}

export function CreateTab({ 
  user, 
  plans, 
  vdsPlans, 
  nodes, 
  loadingPlans, 
  loadingVdsPlans, 
  onCreateServer, 
  creating, 
  createError, 
  onVdsCreated 
}: CreateTabProps) {
  const router = useRouter()
  const [currency, setCurrency] = useState<Currency>("₽")
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null)
  const [selectedNode, setSelectedNode] = useState<string | null>(null)
  const [selectedEggId, setSelectedEggId] = useState<string | null>(null)
  const [catalogLocations, setCatalogLocations] = useState<any[]>([])
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null)
  const [loadingLocations, setLoadingLocations] = useState(false)
  const [vdsCreating, setVdsCreating] = useState(false)
  const [vdsError, setVdsError] = useState<string | null>(null)
  const [serverName, setServerName] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("MINECRAFT")
  const [vdsSubCategory, setVdsSubCategory] = useState<string>("PROMO")
  const [vdsLocation, setVdsLocation] = useState<string>("DE")
  const [promoCode, setPromoCode] = useState("")
  const [promoLoading, setPromoLoading] = useState(false)
  const [promoResult, setPromoResult] = useState<{ valid: boolean; discount?: number; message?: string } | null>(null)
  const [globalDiscount, setGlobalDiscount] = useState(0)
  const [vdsOsImages, setVdsOsImages] = useState<VdsOsImage[]>([])
  const [selectedOsId, setSelectedOsId] = useState<number | null>(null)
  const [loadingOs, setLoadingOs] = useState(false)
  const [rootPassword, setRootPassword] = useState(() => generatePassword())
  const [showPassword, setShowPassword] = useState(false)
  const [isGeneratingPassword, setIsGeneratingPassword] = useState(false)
  const [isGeneratingName, setIsGeneratingName] = useState(false)
  const [isChangingCategory, setIsChangingCategory] = useState(false)
  const [step, setStep] = useState(1)
  const [selectedPeriodDays, setSelectedPeriodDays] = useState<number>(30)
  const [selectedLanguage, setSelectedLanguage] = useState<string>("nodejs")

  const getEggDisplayInfo = (eggName: string) => {
    const name = (eggName || "").toLowerCase()
    if (name.includes("node") || name.includes("js") || name.includes("javascript")) {
      return { name: eggName, langKey: "nodejs", label: "Node.js", badge: "🟢" }
    }
    if (name.includes("python")) {
      return { name: eggName, langKey: "python", label: "Python", badge: "🐍" }
    }
    if (name.includes("rust")) {
      return { name: eggName, langKey: "rust", label: "Rust", badge: "🦀" }
    }
    if (name.includes("go") || name.includes("golang")) {
      return { name: eggName, langKey: "go", label: "Go", badge: "🐹" }
    }
    if (name.includes("bun")) {
      return { name: eggName, langKey: "bun", label: "Bun", badge: "🥟" }
    }
    if (name.includes("php")) {
      return { name: eggName, langKey: "php", label: "PHP", badge: "🐘" }
    }
    if (name.includes("c#") || name.includes("dotnet") || name.includes(".net")) {
      return { name: eggName, langKey: "csharp", label: "C# / .NET", badge: "🔷" }
    }
    if (name.includes("paper")) {
      return { name: eggName, langKey: "java", label: "Paper", badge: "📜", desc: "Оптимально для плагинов" }
    }
    if (name.includes("purpur")) {
      return { name: eggName, langKey: "java", label: "Purpur", badge: "🟣", desc: "Максимальная производительность" }
    }
    if (name.includes("forge")) {
      return { name: eggName, langKey: "java", label: "Forge", badge: "🔨", desc: "Для модов и сборок" }
    }
    if (name.includes("fabric")) {
      return { name: eggName, langKey: "java", label: "Fabric", badge: "🧵", desc: "Легковесный моддинг" }
    }
    if (name.includes("bungee") || name.includes("velocity") || name.includes("waterfall")) {
      return { name: eggName, langKey: "proxy", label: eggName, badge: "🌐", desc: "Прокси-сервер сети" }
    }
    if (name.includes("vanilla")) {
      return { name: eggName, langKey: "java", label: "Vanilla", badge: "⛏️", desc: "Оригинальный Minecraft" }
    }
    return { name: eggName, langKey: "other", label: eggName, badge: "⚙️", desc: "Пользовательское ядро" }
  }

  const [categoriesConfig, setCategoriesConfig] = useState<Array<{ key: string; name: string; visible: boolean; order: number }>>([
    { key: "MINECRAFT", name: "Minecraft", visible: true, order: 1 },
    { key: "VDS", name: "VDS Серверы", visible: true, order: 2 },
    { key: "CODING", name: "Coding / Боты", visible: true, order: 3 },
  ])

  useEffect(() => {
    fetch('/api/public/plans')
      .then(r => r.json())
      .then(d => {
        if (d.categories && Array.isArray(d.categories)) {
          const visible = d.categories.filter((c: any) => c.visible !== false).sort((a: any, b: any) => a.order - b.order)
          if (visible.length > 0) {
            setCategoriesConfig(visible)
            if (!visible.some((c: any) => c.key === selectedCategory)) {
              setSelectedCategory(visible[0].key)
            }
          }
        }
      })
      .catch(() => {})
  }, [])

  const [openOsDropdown, setOpenOsDropdown] = useState<string | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as HTMLElement)) {
        setOpenOsDropdown(null)
      }
    }
    if (openOsDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [openOsDropdown])

  // Анимация генерации пароля
  const generateAnimatedPassword = useCallback(() => {
    setIsGeneratingPassword(true)
    setRootPassword('')
    const targetPassword = generatePassword()
    let currentIndex = 0
    const interval = setInterval(() => {
      if (currentIndex <= targetPassword.length) {
        setRootPassword(targetPassword.slice(0, currentIndex))
        currentIndex++
      } else {
        clearInterval(interval)
        setIsGeneratingPassword(false)
      }
    }, 25)
  }, [])

  // Анимация генерации названия
  const generateAnimatedName = useCallback(() => {
    setIsGeneratingName(true)
    setServerName('')
    const targetName = selectedCategory === "VDS" ? generateVdsName() : generateGameName(selectedCategory)
    let currentIndex = 0
    const interval = setInterval(() => {
      if (currentIndex <= targetName.length) {
        setServerName(targetName.slice(0, currentIndex))
        currentIndex++
      } else {
        clearInterval(interval)
        setIsGeneratingName(false)
      }
    }, 35)
  }, [selectedCategory])

  useEffect(() => { 
    fetch("/api/settings/global-discount")
      .then(r => r.json())
      .then(d => setGlobalDiscount(d.discount || 0))
      .catch(() => {}) 
  }, [])

  useEffect(() => {
    let isMounted = true
    const fetchLocations = async () => {
      setLoadingLocations(true)
      try {
        const url = `/api/public/locations?category=${selectedCategory}${selectedPlan ? `&planId=${selectedPlan}` : ''}`
        const res = await fetch(url)
        if (res.ok) {
          const data = await res.json()
          if (isMounted) {
            setCatalogLocations(data || [])
            if (data && data.length > 0) {
              setSelectedLocationId((prev: any) => {
                const exists = data.some((l: any) => l.id === prev)
                return exists ? prev : data[0].id
              })
              if (data[0].nodes && data[0].nodes.length > 0) {
                setSelectedNode((prevNode: any) => {
                  const hasNode = data[0].nodes.some((n: any) => n.id === prevNode)
                  return hasNode ? prevNode : data[0].nodes[0].id
                })
              }
            }
          }
        }
      } catch {}
      if (isMounted) setLoadingLocations(false)
    }
    fetchLocations()
    return () => { isMounted = false }
  }, [selectedCategory, selectedPlan])

  useEffect(() => {
    if (selectedCategory === "VDS") {
      setLoadingOs(true)
      fetch("/api/vds/os-images")
        .then(r => r.json())
        .then(d => { 
          if (Array.isArray(d)) { 
            setVdsOsImages(d)
            if (d.length > 0 && !selectedOsId) setSelectedOsId(d[0].vmManagerId) 
          } 
        })
        .catch(() => {})
        .finally(() => setLoadingOs(false))
    }
  }, [selectedCategory])

  const selectedPlanData = selectedCategory === "VDS" ? vdsPlans.find(p => p.id === selectedPlan) : plans.find(p => p.id === selectedPlan)
  const selectedVdsPlanData = selectedCategory === "VDS" ? vdsPlans.find(p => p.id === selectedPlan) : null
  const selectedGamePlanData = selectedCategory !== "VDS" ? plans.find(p => p.id === selectedPlan) : null
  const selectedNodeData = nodes.find(n => n.id === selectedNode)

  // Расчёт стоимости
  const selectedLocationData = catalogLocations.find(l => l.id === selectedLocationId)
  const locationPriceModifier = selectedLocationData ? (selectedLocationData.priceModifier || 0) : 0
  const rawPlanPrice = selectedPlanData ? ((selectedPlanData as any).isFree ? 0 : selectedPlanData.price) : 0
  const rawNodeModifier = (selectedCategory !== "VDS" && selectedNodeData ? (selectedNodeData.priceModifier || 0) : 0) + locationPriceModifier
  const basePrice = rawPlanPrice + (selectedCategory === "VDS" ? locationPriceModifier : rawNodeModifier)
  const anyDiscount = (selectedPlanData as any)?.discount
  const effectivePlanDiscount = (anyDiscount && anyDiscount > 0) ? anyDiscount : globalDiscount
  const planDiscountAmount = effectivePlanDiscount > 0 ? Math.round(basePrice * (effectivePlanDiscount / 100)) : 0
  const promoDiscountAmount = promoResult?.valid ? (promoResult.discount || 0) : 0
  const discount = Math.max(planDiscountAmount, promoDiscountAmount)
  const totalPrice = Math.max(0, basePrice - discount)
  const planDurationText = selectedPlanData ? formatDurationRu(selectedPlanData.durationValue, selectedPlanData.durationUnit) : "1 месяц (30 дней)"

  // Доступные ядра (eggs) для выбранного тарифа
  const availableEggsForPlan = useMemo(() => {
    if (!selectedGamePlanData) return []
    const map = new Map<string, { id: string; name: string; nestName?: string | null }>()
    if (selectedGamePlanData.egg) {
      map.set(selectedGamePlanData.egg.id, selectedGamePlanData.egg)
    }
    if (selectedGamePlanData.eggOptions?.length) {
      selectedGamePlanData.eggOptions.forEach((opt: any) => {
        if (opt?.egg) map.set(opt.egg.id, opt.egg)
      })
    }
    return Array.from(map.values())
  }, [selectedGamePlanData])

  // Автоматическая установка языка, яйца и срока при смене тарифа
  useEffect(() => {
    if (availableEggsForPlan.length > 0) {
      if (!selectedEggId || !availableEggsForPlan.some(e => e.id === selectedEggId)) {
        const first = availableEggsForPlan[0]
        setSelectedEggId(first.id)
        const info = getEggDisplayInfo(first.name)
        if (info.langKey && info.langKey !== "other" && info.langKey !== "proxy") {
          setSelectedLanguage(info.langKey)
        }
      }
    } else {
      setSelectedEggId(null)
    }

    if (selectedGamePlanData?.supportedLanguages) {
      try {
        const langs = JSON.parse(selectedGamePlanData.supportedLanguages)
        if (Array.isArray(langs) && langs.length > 0) {
          setSelectedLanguage(langs[0])
        }
      } catch {}
    } else if (selectedCategory === "CODING") {
      setSelectedLanguage("nodejs")
    }

    if (selectedPlanData?.billingPeriods) {
      try {
        const periods = JSON.parse(selectedPlanData.billingPeriods)
        if (Array.isArray(periods) && periods.length > 0) {
          if (!periods.includes(selectedPeriodDays)) {
            setSelectedPeriodDays(periods.includes(30) ? 30 : periods[0])
          }
        }
      } catch {}
    }
  }, [selectedPlan, availableEggsForPlan])

  const availableNodes = nodes.filter(node => {
    const nodeType = node.nodeType || "MINECRAFT"
    if (selectedCategory === "MINECRAFT" && nodeType !== "MINECRAFT" && nodeType !== "ALL") return false
    if (selectedCategory === "CODING" && nodeType !== "CODING" && nodeType !== "ALL") return false
    if (selectedGamePlanData?.isFree) return node.isFree && node.hasAllocations !== false
    if (selectedGamePlanData && !selectedGamePlanData.isFree) return !node.isFree
    return true
  })

  // Автовыбор первой доступной ноды
  useEffect(() => {
    if (selectedCategory !== "VDS" && availableNodes.length > 0 && !selectedNode) {
      setSelectedNode(availableNodes[0].id)
    }
  }, [availableNodes, selectedCategory, selectedNode])

  const checkPromo = async () => {
    if (!promoCode.trim() || !basePrice) return
    setPromoLoading(true)
    setPromoResult(null)
    try {
      const res = await fetch("/api/promo/check", { 
        method: "POST", 
        headers: { "Content-Type": "application/json" }, 
        body: JSON.stringify({ code: promoCode.trim().toUpperCase(), amount: basePrice }) 
      })
      const data = await res.json()
      if (res.ok && data.valid) {
        const discVal = data.type === "BALANCE" ? data.bonus : data.discount
        setPromoResult({ valid: true, discount: discVal, message: data.message })
        notify.success("Промокод применен!")
      } else {
        setPromoResult({ valid: false, message: data.error || "Недействителен" })
      }
    } catch { 
      setPromoResult({ valid: false, message: "Ошибка проверки промокода" }) 
    }
    setPromoLoading(false)
  }

  const handleCreate = () => { 
    const effectiveNode = selectedNode || (selectedLocationData?.nodes?.[0]?.id) || (availableNodes[0]?.id)
    if (selectedPlan && serverName.trim() && (effectiveNode || selectedLocationId)) {
      onCreateServer(
        selectedPlan, 
        effectiveNode || "", 
        serverName.trim(), 
        selectedEggId, 
        promoResult?.valid ? promoCode : null,
        selectedPeriodDays,
        selectedLanguage,
        selectedLocationId
      ) 
    } 
  }

  const handleCreateVds = async () => {
    if (!selectedPlan || !serverName.trim() || !selectedOsId || !rootPassword) return
    if (rootPassword.length < 8) { 
      setVdsError("Пароль минимум 8 символов")
      notify.error("Пароль минимум 8 символов")
      return 
    }
    setVdsCreating(true)
    setVdsError(null)
    try {
      const res = await fetch('/api/vds/create', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ 
          planId: selectedPlan, 
          osId: selectedOsId, 
          name: serverName.trim(), 
          password: rootPassword,
          locationId: selectedLocationId
        }) 
      })
      const data = await res.json()
      if (res.ok && data.success) { 
        notify.success('VDS сервер успешно создан!')
        router.push('/client/servers')
        onVdsCreated?.() 
      } else { 
        setVdsError(data.error || 'Ошибка при создании VDS')
        notify.error(data.error || 'Ошибка создания') 
      }
    } catch { 
      setVdsError('Ошибка сети при создании VDS') 
      notify.error('Ошибка сети')
    }
    setVdsCreating(false)
  }

  const canStep2 = selectedPlan !== null
  const canStep3 = selectedCategory === "VDS" 
    ? (selectedPlan && serverName.trim() && selectedOsId && rootPassword.length >= 8) 
    : (selectedPlan && (selectedNode || selectedLocationId || availableNodes.length > 0) && serverName.trim())
  const canStep4 = canStep3 && selectedPeriodDays > 0

  if (loadingPlans || loadingVdsPlans) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <Loader2 className="size-8 animate-spin text-primary" />
        <p className="text-xs text-muted-foreground">Загрузка доступных тарифов...</p>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto pb-12 animate-in fade-in slide-in-from-bottom-4 duration-300 space-y-6">
      
      {/* Шапка раздела */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-white/[0.04] text-zinc-300 border border-white/[0.08]">
              <Sparkles className="size-3 text-emerald-400" />
              Конструктор
            </span>
            <span className="text-xs text-zinc-500 font-mono">Шаг {step} из {selectedCategory === "VDS" ? 3 : 4}</span>
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight">Создать сервер</h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Выберите конфигурацию, локацию и операционную систему для мгновенного развертывания
          </p>
        </div>

        {/* Валютный переключатель */}
        <div className="flex items-center gap-1 self-start sm:self-auto rounded-2xl border border-white/[0.08] bg-[#07090e]/90 p-1 shadow-sm font-mono">
          {(Object.keys(currencies) as Currency[]).map(cur => (
            <button
              key={cur}
              onClick={() => setCurrency(cur)}
              className={`rounded-xl px-3 py-1 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                currency === cur 
                  ? "bg-white text-black shadow-md font-bold" 
                  : "text-zinc-400 hover:text-white hover:bg-white/[0.05]"
              }`}
            >
              {cur}
            </button>
          ))}
        </div>
      </div>

      {/* Индикатор шагов (Stepper) */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#07090e]/95 backdrop-blur-2xl p-4 sm:p-5 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          {[
            { n: 1, title: "Тариф", sub: "Выбор плана" },
            { n: 2, title: "Параметры", sub: "Локация & ОС" },
            ...(selectedCategory !== "VDS" ? [{ n: 3, title: "Ядро", sub: "Среда сервера" }] : []),
            { n: 4, title: "Оплата", sub: "Итог & Запуск" },
          ].map((s, idx, arr) => {
            const isActive = step === s.n
            const isCompleted = step > s.n || (selectedCategory === "VDS" && s.n === 4 && step === 4)
            const isClickable = s.n === 1 || 
              (s.n === 2 && canStep2) || 
              (s.n === 3 && canStep3) || 
              (s.n === 4 && canStep4)

            return (
              <React.Fragment key={s.n}>
                <button
                  type="button"
                  onClick={() => {
                    if (isClickable) setStep(s.n)
                  }}
                  disabled={!isClickable}
                  className={`flex items-center gap-2.5 sm:gap-3 text-left transition-all duration-200 ${
                    isClickable ? "cursor-pointer group" : "cursor-not-allowed opacity-40"
                  }`}
                >
                  <div className={`size-8 sm:size-9 rounded-xl flex items-center justify-center text-xs font-bold font-mono transition-all duration-300 ${
                    isActive 
                      ? "bg-white text-black shadow-lg ring-2 ring-white/20 scale-105" 
                      : isCompleted 
                        ? "bg-white/[0.06] text-white border border-white/20" 
                        : "bg-white/[0.02] text-zinc-500 border border-white/[0.06]"
                  }`}>
                    {isCompleted ? <Check className="size-4 text-emerald-400" /> : s.n}
                  </div>
                  <div className="hidden sm:block">
                    <p className={`text-xs font-bold leading-tight ${isActive ? "text-white" : isCompleted ? "text-zinc-300" : "text-zinc-500"}`}>
                      {s.title}
                    </p>
                    <p className="text-[10px] text-zinc-500 leading-tight">
                      {s.sub}
                    </p>
                  </div>
                </button>

                {idx < arr.length - 1 && (
                  <div className="flex-1 h-0.5 mx-1 sm:mx-3 bg-white/[0.06] relative overflow-hidden rounded-full">
                    <div className={`absolute inset-0 bg-white/40 transition-all duration-500 ${
                      step > s.n ? "w-full" : "w-0"
                    }`} />
                  </div>
                )}
              </React.Fragment>
            )
          })}
        </div>
      </div>

      {/* ШАГ 1: ВЫБОР КАТЕГОРИИ И ТАРИФА */}
      {step === 1 && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
          
          {/* Категории */}
          <div className="space-y-3">
            <h2 className="text-xs font-mono font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
              <Layers className="size-3.5 text-zinc-400" />
              Выберите тип инстанса
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {categoriesConfig
                .filter(cat => cat.visible)
                .sort((a, b) => a.order - b.order)
                .map((cat) => {
                  const isSelected = selectedCategory === cat.key
                  const IconComponent = cat.key === "MINECRAFT" ? Server : cat.key === "VDS" ? Cloud : cat.key === "CODING" ? Code : Zap
                  const imageSrc = cat.key === "MINECRAFT" ? "/client/crystalminecraft.png" : cat.key === "VDS" ? "/client/crystalvdscategory.png" : cat.key === "CODING" ? "/client/crystalcoding.png" : null
                  const badgeText = cat.key === "MINECRAFT" ? "Игровые серверы" : cat.key === "VDS" ? "KVM Виртуализация" : cat.key === "CODING" ? "Боты & Скрипты" : "Облачный сервис"
                  const glowColor = "from-white/[0.04]"

                  return (
                    <button
                      key={cat.key}
                      onClick={() => {
                        setIsChangingCategory(true)
                        setTimeout(() => {
                          setSelectedCategory(cat.key)
                          setSelectedPlan(null)
                          setSelectedNode(null)
                          setIsChangingCategory(false)
                        }, 120)
                      }}
                      className={`relative rounded-3xl border p-5 text-left overflow-hidden transition-all duration-300 group cursor-pointer ${
                        isSelected 
                          ? `border-white/30 bg-[#0a0d16] ring-1 ring-white/20 shadow-xl shadow-black/40` 
                          : "border-white/[0.08] bg-[#07090e]/95 hover:border-white/20 hover:bg-[#0a0d16]"
                      }`}
                    >
                      {imageSrc && (
                        <img 
                          src={imageSrc} 
                          alt="" 
                          className={`absolute -right-5 -bottom-6 h-28 w-auto -rotate-12 pointer-events-none drop-shadow-xl transition-all duration-500 ${
                            isSelected ? "opacity-100 scale-105 translate-y-0" : "opacity-30 scale-95 translate-y-2 group-hover:opacity-50"
                          }`} 
                        />
                      )}
                      
                      <div className="relative z-10 flex items-start justify-between mb-4">
                        <div className={`size-10 rounded-2xl flex items-center justify-center transition-all ${
                          isSelected ? "bg-white text-black shadow-md" : "bg-white/[0.04] border border-white/[0.08] text-zinc-300 group-hover:text-white"
                        }`}>
                          <IconComponent className="size-5" />
                        </div>
                        {isSelected && (
                          <span className="size-5 rounded-full bg-white flex items-center justify-center text-black shadow-md">
                            <Check className="size-3" />
                          </span>
                        )}
                      </div>

                      <div className="relative z-10">
                        <h3 className={`font-heading text-base font-bold transition-colors ${isSelected ? "text-white" : "text-zinc-200"}`}>
                          {cat.name}
                        </h3>
                        <p className="text-xs text-zinc-400 mt-0.5 font-mono">
                          {badgeText}
                        </p>
                      </div>
                    </button>
                  )
                })}
            </div>
          </div>

          {/* VDS Подкатегории и Локации */}
          {selectedCategory === "VDS" && (
            <div className="space-y-4 rounded-3xl border border-white/[0.08] bg-[#07090e]/95 backdrop-blur-2xl p-5 sm:p-6 shadow-xl">
              <div>
                <h3 className="text-xs font-mono font-semibold text-zinc-400 uppercase tracking-wider mb-2.5">
                  Линейка VDS
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      setIsChangingCategory(true)
                      setTimeout(() => {
                        setVdsSubCategory("PROMO")
                        setVdsLocation("DE")
                        setSelectedPlan(null)
                        setIsChangingCategory(false)
                      }, 120)
                    }}
                    className={`relative rounded-2xl border p-4 text-left overflow-hidden transition-all duration-200 cursor-pointer ${
                      vdsSubCategory === "PROMO" 
                        ? "border-amber-500/50 bg-amber-500/10 ring-1 ring-amber-500/30" 
                        : "border-white/[0.08] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]"
                    }`}
                  >
                    <img src="/client/crystalvdspromo.png" alt="" className={`absolute -right-4 -bottom-6 h-20 w-auto -rotate-12 pointer-events-none transition-all ${vdsSubCategory === "PROMO" ? "opacity-100 scale-105" : "opacity-30"}`} />
                    <div className="flex items-center gap-2 mb-1.5">
                      <div className="size-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                        <Zap className="size-3.5" />
                      </div>
                      <span className="font-heading font-bold text-sm text-white">PROMO VDS</span>
                      <span className="text-[10px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">Германия</span>
                    </div>
                    <p className="text-xs text-zinc-400 max-w-[200px]">Бюджетный старт на мощных процессорах в ЕС</p>
                  </button>

                  <button
                    onClick={() => {
                      setIsChangingCategory(true)
                      setTimeout(() => {
                        setVdsSubCategory("STANDARD")
                        setSelectedPlan(null)
                        setIsChangingCategory(false)
                      }, 120)
                    }}
                    className={`relative rounded-2xl border p-4 text-left overflow-hidden transition-all duration-200 cursor-pointer ${
                      vdsSubCategory === "STANDARD" 
                        ? "border-white/30 bg-[#0a0d16] ring-1 ring-white/20" 
                        : "border-white/[0.08] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]"
                    }`}
                  >
                    <img src="/client/crystalvds.png" alt="" className={`absolute -right-4 -bottom-6 h-20 w-auto -rotate-12 pointer-events-none transition-all ${vdsSubCategory === "STANDARD" ? "opacity-100 scale-105" : "opacity-30"}`} />
                    <div className="flex items-center gap-2 mb-1.5">
                      <div className="size-7 rounded-lg bg-white/[0.08] text-white flex items-center justify-center">
                        <Cloud className="size-3.5" />
                      </div>
                      <span className="font-heading font-bold text-sm text-white">STANDARD VDS</span>
                      <span className="text-[10px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded-full bg-white/[0.06] text-zinc-300 border border-white/[0.12]">DE / RU</span>
                    </div>
                    <p className="text-xs text-zinc-400 max-w-[200px]">Высокая производительность с выбором локации</p>
                  </button>
                </div>
              </div>

              {/* Выбор локации для STANDARD */}
              {vdsSubCategory === "STANDARD" && (
                <div className="pt-3 border-t border-white/[0.08]">
                  <h3 className="text-xs font-mono font-semibold text-zinc-400 uppercase tracking-wider mb-2.5">
                    Локация дата-центра
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => { setVdsLocation("DE"); setSelectedPlan(null) }}
                      className={`flex items-center justify-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold transition-all cursor-pointer font-mono ${
                        vdsLocation === "DE" 
                          ? "border-white bg-white text-black shadow-md font-bold scale-[1.01]" 
                          : "border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-white hover:border-white/20"
                      }`}
                    >
                      <img src="/de.png" alt="Germany" className="size-4 rounded-sm" />
                      <span>Германия (Frankfurt)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setVdsLocation("RU"); setSelectedPlan(null) }}
                      className={`flex items-center justify-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold transition-all cursor-pointer font-mono ${
                        vdsLocation === "RU" 
                          ? "border-white bg-white text-black shadow-md font-bold scale-[1.01]" 
                          : "border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:text-white hover:border-white/20"
                      }`}
                    >
                      <img src="/ru.png" alt="Russia" className="size-4 rounded-sm" />
                      <span>Россия (Москва)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Сетка тарифов */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-mono font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                <Cpu className="size-3.5 text-zinc-400" />
                Доступные тарифные планы
              </h2>
              {selectedPlan && (
                <span className="text-xs text-white font-mono font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 text-emerald-400" />
                  Тариф выбран
                </span>
              )}
            </div>

            <div className={`transition-all duration-300 ${isChangingCategory ? 'opacity-0 translate-y-2' : 'opacity-100 translate-y-0'}`}>
              {selectedCategory === "VDS" ? (
                (() => {
                  const filteredVdsPlans = vdsPlans.filter(p => {
                    const planName = p.name.toUpperCase()
                    const matchesSubCategory = p.vdsType 
                      ? (vdsSubCategory === "PROMO" ? p.vdsType === "PROMO" : p.vdsType === "STANDARD")
                      : (vdsSubCategory === "PROMO" ? planName.includes("PROMO") : !planName.includes("PROMO"))
                    const matchesLoc = vdsSubCategory === "PROMO"
                      ? (p.vdsLocation ? p.vdsLocation === "DE" : planName.includes("DE"))
                      : (p.vdsLocation 
                          ? p.vdsLocation === vdsLocation 
                          : (vdsLocation === "DE" ? planName.includes("DE") : planName.includes("RU")))
                    return matchesSubCategory && matchesLoc
                  })

                  if (filteredVdsPlans.length === 0) {
                    return (
                      <div className="rounded-3xl border border-dashed border-white/[0.08] bg-[#07090e]/60 p-10 text-center font-mono">
                        <Lock className="size-8 mx-auto text-zinc-500 mb-2" />
                        <h3 className="font-heading font-semibold text-white text-sm">Тарифы временно распроданы</h3>
                        <p className="text-xs text-zinc-500 mt-1">В этой локации нет свободных слотов, попробуйте другую подкатегорию.</p>
                      </div>
                    )
                  }

                  return (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {filteredVdsPlans.map((plan) => {
                        const isSelected = selectedPlan === plan.id
                        const pDisc = ((plan as any).discount && (plan as any).discount > 0) ? (plan as any).discount : globalDiscount
                        const discountedPrice = pDisc > 0 ? Math.round(plan.price * (1 - pDisc / 100)) : plan.price

                        return (
                          <div
                            key={plan.id}
                            onClick={() => setSelectedPlan(plan.id)}
                            className={`relative rounded-3xl border p-5 text-left cursor-pointer transition-all duration-300 group flex flex-col justify-between ${
                              isSelected 
                                ? "border-white/30 bg-[#0a0d16] ring-1 ring-white/20 shadow-xl shadow-black/40 -translate-y-0.5" 
                                : "border-white/[0.08] bg-[#07090e]/95 hover:border-white/20 hover:bg-[#0a0d16]"
                            }`}
                          >
                            <div>
                              <div className="flex items-start justify-between gap-3 mb-3">
                                <div className="flex items-center gap-2.5">
                                  <div className={`size-10 rounded-2xl flex items-center justify-center shrink-0 ${
                                    isSelected ? "bg-white text-black shadow-md" : "bg-white/[0.04] border border-white/[0.08] text-zinc-300"
                                  }`}>
                                    {plan.customIcon ? <img src={plan.customIcon} alt="" className="size-6 rounded" /> : <Cloud className="size-5" />}
                                  </div>
                                  <div>
                                    <h3 className="font-heading font-bold text-white text-sm leading-tight">{plan.name}</h3>
                                    {(plan as any).cpuModel && (
                                      <p className="text-[10px] text-zinc-500 font-mono truncate max-w-[140px]">
                                        {(plan as any).cpuModel}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                {isSelected ? (
                                  <span className="size-5 rounded-full bg-white flex items-center justify-center text-black shadow-sm">
                                    <Check className="size-3" />
                                  </span>
                                ) : (
                                  <span className="size-5 rounded-full border border-white/20 group-hover:border-white/40 transition-colors" />
                                )}
                              </div>

                              {/* Спецификации */}
                              <div className="grid grid-cols-2 gap-1.5 my-3.5 font-mono">
                                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs">
                                  <Cpu className="size-3.5 text-zinc-400 shrink-0" />
                                  <span className="font-medium text-zinc-200">{plan.cpu} vCPU</span>
                                </div>
                                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs">
                                  <MemoryStick className="size-3.5 text-zinc-400 shrink-0" />
                                  <span className="font-medium text-zinc-200">{Math.round(plan.ram / 1024)} GB RAM</span>
                                </div>
                                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs">
                                  <HardDrive className="size-3.5 text-zinc-400 shrink-0" />
                                  <span className="font-medium text-zinc-200">{Math.round(plan.disk / 1024)} GB NVMe</span>
                                </div>
                                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs">
                                  <Wifi className="size-3.5 text-zinc-400 shrink-0" />
                                  <span className="font-medium text-zinc-200">{(plan as any).bandwidth || "1 Гбит/с"}</span>
                                </div>
                              </div>
                            </div>

                            {/* Цена */}
                            <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between font-mono">
                              <div>
                                <div className="flex items-baseline gap-1.5">
                                  <span className="text-xl font-heading font-bold text-white">
                                    {formatPrice(discountedPrice, currency)}
                                  </span>
                                  <span className="text-xs text-zinc-500">/ мес</span>
                                </div>
                                {pDisc > 0 && (
                                  <span className="text-[10px] text-zinc-500 line-through block">
                                    {formatPrice(plan.price, currency)}
                                  </span>
                                )}
                              </div>
                              {pDisc > 0 && (
                                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-red-500/15 text-red-400 border border-red-500/30">
                                  -{pDisc}%
                                </span>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )
                })()
              ) : (
                (() => {
                  const filteredPlans = plans.filter(p => p.category === selectedCategory)
                  if (filteredPlans.length === 0) {
                    return (
                      <div className="rounded-3xl border border-dashed border-white/[0.08] bg-[#07090e]/60 p-10 text-center font-mono">
                        <Lock className="size-8 mx-auto text-zinc-500 mb-2" />
                        <h3 className="font-heading font-semibold text-white text-sm">Тарифы временно недоступны</h3>
                        <p className="text-xs text-zinc-500 mt-1">Скоро мы добавим новые слоты в этой категории.</p>
                      </div>
                    )
                  }

                  const isCoding = selectedCategory === "CODING"

                  return (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {filteredPlans.map((plan) => {
                        const isSelected = selectedPlan === plan.id
                        const pDisc = ((plan as any).discount && (plan as any).discount > 0) ? (plan as any).discount : globalDiscount
                        const discountedPrice = pDisc > 0 ? Math.round(plan.price * (1 - pDisc / 100)) : plan.price

                        return (
                          <div
                            key={plan.id}
                            onClick={() => {
                              setSelectedPlan(plan.id)
                              setSelectedNode(null)
                              const eggsMap = new Map<string, any>()
                              if (plan.egg) eggsMap.set(plan.egg.id, plan.egg)
                              if (plan.eggOptions?.length) {
                                plan.eggOptions.forEach(opt => { if (opt?.egg) eggsMap.set(opt.egg.id, opt.egg) })
                              }
                              const eggs = Array.from(eggsMap.values())
                              if (eggs.length > 0) {
                                setSelectedEggId(eggs[0].id)
                                const info = getEggDisplayInfo(eggs[0].name)
                                if (info.langKey && info.langKey !== "other" && info.langKey !== "proxy") {
                                  setSelectedLanguage(info.langKey)
                                }
                              } else {
                                setSelectedEggId(null)
                              }
                            }}
                            className={`relative rounded-3xl border p-5 text-left cursor-pointer transition-all duration-300 group flex flex-col justify-between ${
                              isSelected 
                                ? "border-white/30 bg-[#0a0d16] ring-1 ring-white/20 shadow-xl shadow-black/40 -translate-y-0.5" 
                                : "border-white/[0.08] bg-[#07090e]/95 hover:border-white/20 hover:bg-[#0a0d16]"
                            }`}
                          >
                            <div>
                              <div className="flex items-start justify-between gap-3 mb-3">
                                <div className="flex items-center gap-2.5">
                                  <div className={`size-10 rounded-2xl flex items-center justify-center shrink-0 ${
                                    isSelected ? "bg-white text-black shadow-md" : "bg-white/[0.04] border border-white/[0.08] text-zinc-300"
                                  }`}>
                                    {plan.customIcon ? (
                                      <img src={plan.customIcon} alt="" className="size-6 rounded" />
                                    ) : plan.mobIcon ? (
                                      <img src={`https://mc-heads.net/head/${plan.mobIcon}`} alt="" className="size-6 rounded" />
                                    ) : isCoding ? (
                                      <Code className="size-5" />
                                    ) : (
                                      <Server className="size-5" />
                                    )}
                                  </div>
                                  <div>
                                    <h3 className="font-heading font-bold text-white text-sm leading-tight">{plan.name}</h3>
                                    <p className="text-[10px] text-zinc-500 mt-0.5 font-mono">
                                      {plan.isFree ? "Бесплатный тариф" : isCoding ? "Coding Node" : "Minecraft Server"}
                                    </p>
                                  </div>
                                </div>
                                {isSelected ? (
                                  <span className="size-5 rounded-full bg-white flex items-center justify-center text-black shadow-sm">
                                    <Check className="size-3" />
                                  </span>
                                ) : (
                                  <span className="size-5 rounded-full border border-white/20 group-hover:border-white/40 transition-colors" />
                                )}
                              </div>

                              {/* Спецификации */}
                              <div className="grid grid-cols-2 gap-1.5 my-3.5 font-mono">
                                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs">
                                  <MemoryStick className="size-3.5 text-zinc-400 shrink-0" />
                                  <span className="font-medium text-zinc-200">{formatBytes(plan.ram)} RAM</span>
                                </div>
                                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs">
                                  <Cpu className="size-3.5 text-zinc-400 shrink-0" />
                                  <span className="font-medium text-zinc-200">{plan.cpu}% CPU</span>
                                </div>
                                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs">
                                  <HardDrive className="size-3.5 text-zinc-400 shrink-0" />
                                  <span className="font-medium text-zinc-200">{formatBytes(plan.disk)} NVMe</span>
                                </div>
                                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs">
                                  <Database className="size-3.5 text-zinc-400 shrink-0" />
                                  <span className="font-medium text-zinc-200">{plan.databases ?? 1} БД • {plan.backups ?? 3} бэк.</span>
                                </div>
                              </div>
                            </div>

                            {/* Цена */}
                            <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between font-mono">
                              <div>
                                <div className="flex items-baseline gap-1.5">
                                  <span className="text-xl font-heading font-bold text-white">
                                    {plan.isFree ? "Бесплатно" : formatPrice(discountedPrice, currency)}
                                  </span>
                                  {!plan.isFree && <span className="text-xs text-zinc-500">/ мес</span>}
                                </div>
                                {!plan.isFree && pDisc > 0 && (
                                  <span className="text-[10px] text-zinc-500 line-through block">
                                    {formatPrice(plan.price, currency)}
                                  </span>
                                )}
                              </div>
                              {!plan.isFree && pDisc > 0 && (
                                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-red-500/15 text-red-400 border border-red-500/30">
                                  -{pDisc}%
                                </span>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )
                })()
              )}
            </div>
          </div>

          {/* Навигация шага */}
          <div className="flex items-center justify-between pt-4 border-t border-white/[0.06] font-mono">
            <div className="text-xs text-zinc-400">
              {selectedPlanData ? (
                <span>Выбран тариф: <strong className="text-white font-semibold">{selectedPlanData.name}</strong></span>
              ) : (
                <span>Выберите тариф для перехода к следующему шагу</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setStep(2)}
              disabled={!canStep2}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-2.5 text-xs font-semibold text-black hover:bg-zinc-200 active:scale-[0.98] disabled:opacity-40 transition-all shadow-md cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Далее к настройке</span>
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* ШАГ 2: НАСТРОЙКА И КОНФИГУРАЦИЯ */}
      {step === 2 && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
          
          <div className="grid gap-6 md:grid-cols-2">
            
            {/* Имя сервера */}
            <div className="rounded-3xl border border-white/[0.08] bg-[#07090e]/95 backdrop-blur-2xl p-6 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                  <Terminal className="size-3.5 text-zinc-400" />
                  Имя сервера
                </label>
                <button
                  type="button"
                  onClick={generateAnimatedName}
                  disabled={isGeneratingName}
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white font-mono transition-colors cursor-pointer"
                >
                  <RefreshCw className={`size-3 ${isGeneratingName ? 'animate-spin' : ''}`} />
                  Сгенерировать
                </button>
              </div>

              <div className="relative">
                <input
                  type="text"
                  value={serverName}
                  onChange={e => setServerName(e.target.value)}
                  placeholder={selectedCategory === "VDS" ? "my-vds-server" : "Survival World"}
                  maxLength={selectedCategory === "VDS" ? 16 : 32}
                  className="w-full rounded-2xl border border-white/[0.08] bg-[#0b0f17] px-4 py-3 text-sm font-mono font-medium text-white placeholder:text-zinc-600 focus:border-white/25 focus:outline-none transition-all"
                />
              </div>
              <p className="text-[11px] text-zinc-500 font-mono">
                Отображается в панели управления и списке ваших активных серверов.
              </p>
            </div>

            {/* Локация сервера (из единого каталога локаций для всех категорий) */}
            <div className="rounded-3xl border border-white/[0.08] bg-[#07090e]/95 backdrop-blur-2xl p-6 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                  <Globe className="size-3.5 text-zinc-400" />
                  Локация сервера
                </label>
                {selectedLocationData && (
                  <span className="text-[10px] font-mono font-medium text-emerald-400">
                    {selectedLocationData.city || selectedLocationData.name}
                  </span>
                )}
              </div>

              {catalogLocations.length > 0 ? (
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {catalogLocations.map(loc => {
                    const isSelected = selectedLocationId === loc.id
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => {
                          setSelectedLocationId(loc.id)
                          if (loc.nodes && loc.nodes.length > 0) {
                            setSelectedNode(loc.nodes[0].id)
                          }
                        }}
                        className={`w-full flex items-center justify-between rounded-2xl border p-3.5 text-xs transition-all cursor-pointer font-mono ${
                          isSelected 
                            ? "border-white/30 bg-[#0a0d16] text-white ring-1 ring-white/20 shadow-md" 
                            : "border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:text-white"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          {loc.flag ? (
                            <img src={loc.flag} alt="" className="size-4.5 rounded-sm object-cover" onError={(e) => { (e.target as any).style.display = 'none' }} />
                          ) : (
                            <Globe className="size-4 text-zinc-400" />
                          )}
                          <div className="text-left">
                            <p className="font-semibold text-white">{loc.name}</p>
                            <p className="text-[10px] text-zinc-500">
                              {loc.city ? `${loc.city} • ` : ""}{loc.datacenter || "Дата-центр"}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            {loc.priceModifier > 0 ? (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400">
                                +{loc.priceModifier} ₽/мес
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                                0 ₽
                              </span>
                            )}
                          </div>
                          {isSelected && <Check className="size-4 text-emerald-400" />}
                        </div>
                      </button>
                    )
                  })}
                </div>
              ) : availableNodes.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/[0.08] p-4 text-center text-xs text-zinc-500 font-mono">
                  Нет доступных локаций для этого тарифа
                </div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {availableNodes.map(node => {
                    const load = calculateNodeLoad(node)
                    const isSelected = selectedNode === node.id
                    return (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => setSelectedNode(node.id)}
                        className={`w-full flex items-center justify-between rounded-2xl border p-3.5 text-xs transition-all cursor-pointer font-mono ${
                          isSelected 
                            ? "border-white/30 bg-[#0a0d16] text-white ring-1 ring-white/20 shadow-md" 
                            : "border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:text-white"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          {node.countryCode && locationFlags[node.countryCode] ? (
                            <img src={locationFlags[node.countryCode]} alt="" className="size-4 rounded-sm" />
                          ) : (
                            <Globe className="size-4 text-zinc-400" />
                          )}
                          <div className="text-left">
                            <p className="font-semibold text-white">{node.name}</p>
                            <p className="text-[10px] text-zinc-500">{node.locationName || "Стандартная зона"}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              load > 80 ? "bg-red-500/15 text-red-400" : load > 60 ? "bg-amber-500/15 text-amber-400" : "bg-emerald-500/15 text-emerald-400"
                            }`}>
                              {load}% нагр.
                            </span>
                          </div>
                          {isSelected && <Check className="size-4 text-emerald-400" />}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* VDS Настройки (Пароль Root + ОС) */}
          {selectedCategory === "VDS" && (
            <div className="space-y-6">
              
              {/* Пароль root */}
              <div className="rounded-3xl border border-white/[0.08] bg-[#07090e]/95 backdrop-blur-2xl p-6 shadow-xl space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                    <Shield className="size-3.5 text-zinc-400" />
                    Пароль Root доступа
                  </label>
                  <span className={`text-[11px] font-mono font-medium ${rootPassword.length >= 8 ? "text-emerald-400" : "text-amber-400"}`}>
                    {rootPassword.length >= 8 ? "✓ Пароль надёжен" : "Минимум 8 символов"}
                  </span>
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={rootPassword}
                      onChange={e => setRootPassword(e.target.value)}
                      placeholder="Пароль администратора (root)"
                      className="w-full rounded-2xl border border-white/[0.08] bg-[#0b0f17] px-4 py-3 pr-10 font-mono text-xs text-white placeholder:text-zinc-600 focus:border-white/25 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(rootPassword)
                      notify.success("Пароль скопирован в буфер!")
                    }}
                    className="size-11 rounded-2xl border border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:text-white hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
                    title="Скопировать пароль"
                  >
                    <Copy className="size-4" />
                  </button>

                  <button
                    type="button"
                    onClick={generateAnimatedPassword}
                    disabled={isGeneratingPassword}
                    className="size-11 rounded-2xl border border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:text-white hover:bg-white/[0.08] flex items-center justify-center transition-colors disabled:opacity-50 cursor-pointer"
                    title="Сгенерировать новый пароль"
                  >
                    <RefreshCw className={`size-4 ${isGeneratingPassword ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Операционная система */}
              <div className="rounded-3xl border border-white/[0.08] bg-[#07090e]/95 backdrop-blur-2xl p-6 shadow-xl space-y-4">
                <label className="text-xs font-mono font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                  <Monitor className="size-3.5 text-zinc-400" />
                  Операционная система
                </label>

                {loadingOs ? (
                  <div className="flex items-center gap-2 text-xs text-zinc-400 py-4 font-mono">
                    <Loader2 className="size-4 animate-spin text-white" />
                    Загрузка доступных образов ОС...
                  </div>
                ) : vdsOsImages.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-2 font-mono">Образы ОС временно недоступны</p>
                ) : (
                  <div ref={dropdownRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {(() => {
                      const groups: Record<string, typeof vdsOsImages> = {}
                      vdsOsImages.forEach(os => {
                        const name = os.name.toLowerCase()
                        let group = "Другие"
                        if (name.includes("ubuntu")) group = "Ubuntu"
                        else if (name.includes("debian")) group = "Debian"
                        else if (name.includes("centos")) group = "CentOS"
                        else if (name.includes("alma")) group = "AlmaLinux"
                        else if (name.includes("rocky")) group = "Rocky Linux"
                        else if (name.includes("windows")) group = "Windows"
                        if (!groups[group]) groups[group] = []
                        groups[group].push(os)
                      })

                      const groupOrder = ["Ubuntu", "Debian", "CentOS", "AlmaLinux", "Rocky Linux", "Windows", "Другие"]
                      const sortedGroups = groupOrder.filter(g => groups[g]?.length > 0)

                      return sortedGroups.map(groupName => {
                        const versions = groups[groupName].sort((a, b) => b.name.localeCompare(a.name))
                        const isSelected = versions.some(v => v.vmManagerId === selectedOsId)
                        const selectedVersion = versions.find(v => v.vmManagerId === selectedOsId)
                        const logo = getOsLogo(groupName)
                        const isOpen = openOsDropdown === groupName

                        return (
                          <div
                            key={groupName}
                            className={`relative rounded-2xl border p-4 transition-all duration-200 ${
                              isSelected 
                                ? "border-white/30 bg-[#0a0d16] ring-1 ring-white/20 shadow-md" 
                                : "border-white/[0.08] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]"
                            }`}
                          >
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2.5">
                                <div className="size-8 rounded-xl bg-white/[0.04] flex items-center justify-center border border-white/[0.08] shrink-0">
                                  {logo ? <img src={logo} alt="" className="size-5 object-contain" /> : <Monitor className="size-4 text-zinc-400" />}
                                </div>
                                <div>
                                  <h4 className="font-semibold text-xs text-white">{groupName}</h4>
                                  <p className="text-[10px] text-zinc-500 font-mono">{versions.length} версий</p>
                                </div>
                              </div>
                              {isSelected && <Check className="size-4 text-emerald-400" />}
                            </div>

                            {/* Выпадающий список версий */}
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => setOpenOsDropdown(isOpen ? null : groupName)}
                                className="w-full flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0b0f17] px-3 py-2 text-xs font-mono font-medium text-white hover:border-white/25 cursor-pointer"
                              >
                                <span className="truncate">
                                  {selectedVersion 
                                    ? selectedVersion.name.replace(new RegExp(groupName, 'gi'), '').trim() || selectedVersion.name
                                    : "Выбрать версию"}
                                </span>
                                <ChevronDown className={`size-3.5 text-zinc-400 ml-1 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                              </button>

                              {isOpen && (
                                <div className="absolute z-50 w-full mt-1.5 rounded-2xl border border-white/[0.1] bg-[#07090e] shadow-2xl overflow-hidden py-1">
                                  <div className="max-h-36 overflow-y-auto">
                                    {versions.map(v => {
                                      const isVerActive = v.vmManagerId === selectedOsId
                                      return (
                                        <button
                                          key={v.id}
                                          type="button"
                                          onClick={() => {
                                            setSelectedOsId(v.vmManagerId)
                                            setOpenOsDropdown(null)
                                          }}
                                          className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-mono transition-colors cursor-pointer ${
                                            isVerActive ? "bg-white/[0.08] text-white font-medium" : "text-zinc-400 hover:bg-white/[0.04] hover:text-white"
                                          }`}
                                        >
                                          <span>{v.name}</span>
                                          {isVerActive && <Check className="size-3 text-emerald-400" />}
                                        </button>
                                      )
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )
                      })
                    })()}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Навигация шага */}
          <div className="flex items-center justify-between pt-4 border-t border-white/[0.06] font-mono">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            >
              <ChevronLeft className="size-4" />
              <span>Назад</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(selectedCategory === "VDS" ? 4 : 3)}
              disabled={!canStep3}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-2.5 text-xs font-semibold text-black hover:bg-zinc-200 active:scale-[0.98] disabled:opacity-40 transition-all shadow-md cursor-pointer disabled:cursor-not-allowed"
            >
              <span>{selectedCategory === "VDS" ? "Далее к оплате" : "Далее к выбору ядра"}</span>
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* ШАГ 3: ВЫБОР ЯДРА / ПО (ДЛЯ ИГРОВЫХ И CODING) */}
      {step === 3 && selectedCategory !== "VDS" && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="rounded-3xl border border-white/[0.08] bg-[#07090e]/95 backdrop-blur-2xl p-6 shadow-xl space-y-4">
            <div>
              <h2 className="text-xs font-mono font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                <Code className="size-3.5 text-zinc-400" />
                Выберите ядро или язык программирования
              </h2>
              <p className="text-xs text-zinc-500 mt-1 font-mono">
                Вы можете изменить ядро или переустановить сервер в любой момент в панели управления.
              </p>
            </div>

            {availableEggsForPlan.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {availableEggsForPlan.map(egg => {
                  const info = getEggDisplayInfo(egg.name)
                  const isSelected = selectedEggId === egg.id

                  return (
                    <button
                      key={egg.id}
                      type="button"
                      onClick={() => {
                        setSelectedEggId(egg.id)
                        if (info.langKey && info.langKey !== "other" && info.langKey !== "proxy") {
                          setSelectedLanguage(info.langKey)
                        }
                      }}
                      className={`flex items-start justify-between gap-3 p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                        isSelected 
                          ? "border-white/30 bg-[#0a0d16] ring-1 ring-white/20 shadow-md scale-[1.01]" 
                          : "border-white/[0.08] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="text-xl leading-none mt-0.5">{info.badge}</span>
                        <div>
                          <p className="font-heading font-bold text-sm text-white">{egg.name}</p>
                          <p className="text-[11px] text-zinc-500 font-mono mt-0.5">{info.desc || "Готовое окружение"}</p>
                        </div>
                      </div>
                      {isSelected && <Check className="size-4 text-emerald-400 shrink-0 mt-0.5" />}
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 text-xs text-zinc-400 font-mono flex items-center gap-2">
                <Server className="size-4 text-zinc-400" />
                <span>Будет установлено стандартное ядро: <strong className="text-white">{selectedGamePlanData?.egg?.name || "Стандартное ядро тарифа"}</strong></span>
              </div>
            )}
          </div>

          {/* Навигация шага */}
          <div className="flex items-center justify-between pt-4 border-t border-white/[0.06] font-mono">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            >
              <ChevronLeft className="size-4" />
              <span>Назад</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-2.5 text-xs font-semibold text-black hover:bg-zinc-200 active:scale-[0.98] transition-all shadow-md cursor-pointer"
            >
              <span>К оплате и запуску</span>
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* ШАГ 4: ОПЛАТА И ЗАПУСК */}
      {step === 4 && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="grid gap-6 lg:grid-cols-5">
            
            {/* Левая колонка: Детали заказа */}
            <div className="lg:col-span-3 space-y-4">
              
              <div className="rounded-3xl border border-white/[0.08] bg-[#07090e]/95 backdrop-blur-2xl p-6 shadow-xl space-y-4">
                <h3 className="font-heading text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-400" />
                  Спецификация инстанса
                </h3>

                <div className="flex items-start gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
                  <div className="size-12 rounded-2xl bg-white/[0.04] border border-white/[0.08] text-white flex items-center justify-center shrink-0">
                    {selectedCategory === "VDS" ? <Cloud className="size-6" /> : selectedCategory === "CODING" ? <Code className="size-6" /> : <Server className="size-6" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-heading font-bold text-base text-white truncate">{selectedPlanData?.name}</h4>
                      <span className="text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded-full bg-white/[0.04] text-zinc-300 border border-white/[0.08]">
                        {selectedCategory}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1 font-mono">
                      Имя сервера: <strong className="text-white">{serverName || "Без названия"}</strong>
                    </p>
                  </div>
                </div>

                {/* Таблица параметров */}
                <div className="divide-y divide-white/[0.06] text-xs font-mono">
                  {selectedCategory === "VDS" && selectedVdsPlanData ? (
                    <>
                      <div className="flex justify-between py-2.5"><span className="text-zinc-500">Ресурсы</span><span className="font-semibold text-white">{selectedVdsPlanData.cpu} vCPU • {Math.round(selectedVdsPlanData.ram / 1024)} GB RAM • {Math.round(selectedVdsPlanData.disk / 1024)} GB NVMe</span></div>
                      <div className="flex justify-between py-2.5"><span className="text-zinc-500">Локация</span><span className="font-semibold text-white">{selectedLocationData ? `${selectedLocationData.name} (${selectedLocationData.countryCode.toUpperCase()})` : (vdsLocation === "DE" ? "🇩🇪 Германия" : "🇷🇺 Россия")}</span></div>
                      <div className="flex justify-between py-2.5"><span className="text-zinc-500">ОС</span><span className="font-semibold text-white">{vdsOsImages.find(o => o.vmManagerId === selectedOsId)?.name || "Выбранная ОС"}</span></div>
                      <div className="flex justify-between py-2.5"><span className="text-zinc-500">Порт сети</span><span className="font-semibold text-emerald-400">1 Гбит/с Unmetered</span></div>
                    </>
                  ) : selectedPlanData ? (
                    <>
                      <div className="flex justify-between py-2.5"><span className="text-zinc-500">Ресурсы</span><span className="font-semibold text-white">{formatBytes(selectedPlanData.ram)} RAM • {selectedPlanData.cpu}% CPU • {formatBytes(selectedPlanData.disk)} NVMe</span></div>
                      <div className="flex justify-between py-2.5"><span className="text-zinc-500">Локация</span><span className="font-semibold text-white">{selectedLocationData ? `${selectedLocationData.name} (${selectedLocationData.countryCode.toUpperCase()})` : (selectedNodeData ? `${selectedNodeData.name} (${selectedNodeData.countryCode})` : "Стандартная")}</span></div>
                      <div className="flex justify-between py-2.5"><span className="text-zinc-500">Ядро</span><span className="font-semibold text-white">{availableEggsForPlan.find(e => e.id === selectedEggId)?.name || selectedGamePlanData?.egg?.name || "Стандарт"}</span></div>
                      <div className="flex justify-between py-2.5"><span className="text-zinc-500">Базы & Бэкапы</span><span className="font-semibold text-white">{selectedGamePlanData?.databases ?? 1} БД • {selectedGamePlanData?.backups ?? 3} бэкап.</span></div>
                    </>
                  ) : null}
                  <div className="flex justify-between py-2.5"><span className="text-zinc-500">Защита от DDoS</span><span className="font-semibold text-emerald-400">Включена (Game L3-L7)</span></div>
                  <div className="flex justify-between py-2.5"><span className="text-zinc-500">Срок оплаты</span><span className="font-semibold text-white">{planDurationText}</span></div>
                </div>
              </div>

              {/* Промокод */}
              <div className="rounded-3xl border border-white/[0.08] bg-[#07090e]/95 backdrop-blur-2xl p-5 space-y-2.5">
                <label className="text-xs font-mono font-semibold text-zinc-400 uppercase tracking-wider block">
                  Промокод на скидку
                </label>
                <div className="flex gap-2 font-mono">
                  <input
                    type="text"
                    value={promoCode}
                    onChange={e => { setPromoCode(e.target.value.toUpperCase()); setPromoResult(null) }}
                    placeholder="ВВЕДИТЕ ПРОМОКОД"
                    className="flex-1 rounded-xl border border-white/[0.08] bg-[#0b0f17] px-3.5 py-2.5 text-xs font-mono font-bold uppercase text-white placeholder:text-zinc-600 focus:border-white/25 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={checkPromo}
                    disabled={promoLoading || !promoCode.trim()}
                    className="px-5 py-2.5 rounded-xl bg-white text-black text-xs font-bold hover:bg-zinc-200 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    {promoLoading ? <Loader2 className="size-3.5 animate-spin" /> : "Применить"}
                  </button>
                </div>
                {promoResult && (
                  <p className={`text-xs font-mono font-medium mt-1.5 ${promoResult.valid ? "text-emerald-400" : "text-red-400"}`}>
                    {promoResult.message}
                  </p>
                )}
              </div>
            </div>

            {/* Правая колонка: Калькулятор и Оплата */}
            <div className="lg:col-span-2 space-y-4">
              <div className="rounded-3xl border border-white/[0.08] bg-[#07090e]/95 backdrop-blur-2xl p-6 sticky top-24 space-y-5 shadow-xl">
                <h3 className="font-heading text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Wallet className="size-4 text-zinc-400" />
                  Расчет стоимости
                </h3>

                <div className="space-y-2 text-xs font-mono">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span>Базовая цена:</span>
                    <span className="text-zinc-200 font-medium">{formatPrice(basePrice, currency)}</span>
                  </div>

                  {discount > 0 && (
                    <div className="flex items-center justify-between text-emerald-400 font-medium">
                      <span>Скидка:</span>
                      <span>-{formatPrice(discount, currency)}</span>
                    </div>
                  )}

                  <div className="pt-3 border-t border-white/[0.06] flex items-baseline justify-between">
                    <span className="font-heading font-bold text-zinc-400 text-sm">Итого:</span>
                    <span className="font-heading font-extrabold text-2xl text-white">
                      {formatPrice(totalPrice, currency)}
                    </span>
                  </div>
                </div>

                {/* Баланс пользователя */}
                <div className={`p-4 rounded-2xl border text-xs font-mono ${
                  user.balance >= totalPrice 
                    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400" 
                    : "border-red-500/20 bg-red-500/10 text-red-400"
                }`}>
                  <div className="flex items-center justify-between">
                    <span>Ваш баланс:</span>
                    <span className="font-bold text-white">{formatPrice(user.balance, currency)}</span>
                  </div>
                  {user.balance < totalPrice ? (
                    <div className="mt-2.5 pt-2.5 border-t border-red-500/20 flex items-center justify-between gap-2">
                      <span className="text-[11px]">Не хватает: {formatPrice(totalPrice - user.balance, currency)}</span>
                      <Link 
                        href="/client/billing" 
                        className="px-3 py-1.5 rounded-xl bg-white text-black font-semibold text-xs hover:bg-zinc-200 transition-colors"
                      >
                        Пополнить
                      </Link>
                    </div>
                  ) : (
                    <p className="text-[10px] text-emerald-400 mt-1.5">✓ Средств на балансе достаточно</p>
                  )}
                </div>

                {/* Ошибки создания */}
                {(createError || vdsError) && (
                  <div className="p-3.5 rounded-2xl border border-red-500/30 bg-red-500/10 text-red-400 text-xs font-mono flex items-start gap-2">
                    <AlertCircle className="size-4 shrink-0 mt-0.5" />
                    <span>{createError || vdsError}</span>
                  </div>
                )}

                {/* Кнопка создания */}
                <button
                  type="button"
                  onClick={selectedCategory === "VDS" ? handleCreateVds : handleCreate}
                  disabled={
                    creating || 
                    vdsCreating || 
                    user.balance < totalPrice || 
                    (selectedCategory === "VDS" ? !canStep3 : (!selectedNode || !serverName.trim()))
                  }
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-white text-black font-bold text-xs hover:bg-zinc-200 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-xl cursor-pointer font-heading"
                >
                  {(creating || vdsCreating) ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      <span>Развертывание инстанса...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="size-4 fill-current" />
                      <span>Оплатить и создать сервер</span>
                    </>
                  )}
                </button>

                <p className="text-[10px] text-zinc-500 text-center font-mono">
                  Нажимая кнопку, вы подтверждаете согласие с условиями оферты и правилами хостинга.
                </p>
              </div>
            </div>
          </div>

          {/* Назад */}
          <div className="pt-2 font-mono">
            <button
              type="button"
              onClick={() => setStep(selectedCategory === "VDS" ? 2 : 3)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/[0.08] transition-all cursor-pointer"
            >
              <ChevronLeft className="size-4" />
              <span>Назад к параметрам</span>
            </button>
          </div>
        </div>
      )}

    </div>
  )
}
