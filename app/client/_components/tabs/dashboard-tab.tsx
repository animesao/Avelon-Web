"use client"

import Link from "next/link"
import { 
  Server, Plus, Wallet, ExternalLink, ChevronRight, Layers, 
  Cpu, HardDrive, Zap, CreditCard, Banknote, KeyRound, Loader2, 
  Monitor, X, ShieldCheck, Activity, Clock, 
  ArrowUpRight, MessageSquare, Search, Copy, Check,
  Terminal, Globe, Box, Gamepad2, Code2, Folder
} from "lucide-react"
import { User, ServerData, VdsServer, locationFlags } from "../types"
import { useState, useEffect, useMemo } from "react"
import { notify } from "@/lib/notify"

interface DashboardTabProps {
  user: User
  servers: ServerData[]
  vdsServers?: VdsServer[]
}

interface OtherService {
  id: string
  name: string
  status: string
  paidAmount: number | null
}

interface CategoryItem {
  key: string
  name: string
  icon?: string
  order?: number
}

const serverStatusConfig: Record<string, { label: string; badgeClass: string; dotClass: string; iconClass: string }> = {
  ACTIVE: {
    label: 'Онлайн',
    badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25',
    dotClass: 'bg-emerald-400 animate-pulse',
    iconClass: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
  },
  OFF: {
    label: 'Выключен',
    badgeClass: 'bg-white/[0.03] text-zinc-400 border border-white/[0.08]',
    dotClass: 'bg-zinc-500',
    iconClass: 'bg-white/[0.03] border-white/[0.08] text-zinc-400',
  },
  STOPPED: {
    label: 'Выключен',
    badgeClass: 'bg-white/[0.03] text-zinc-400 border border-white/[0.08]',
    dotClass: 'bg-zinc-500',
    iconClass: 'bg-white/[0.03] border-white/[0.08] text-zinc-400',
  },
  INSTALLING: {
    label: 'Установка',
    badgeClass: 'bg-amber-500/10 text-amber-300 border border-amber-500/25',
    dotClass: 'bg-amber-400 animate-pulse',
    iconClass: 'bg-amber-500/10 border-amber-500/20 text-amber-300',
  },
  SUSPENDED: {
    label: 'Приостановлен',
    badgeClass: 'bg-rose-500/10 text-rose-300 border border-rose-500/25',
    dotClass: 'bg-rose-500',
    iconClass: 'bg-rose-500/10 border-rose-500/20 text-rose-300',
  },
  RESTARTING: {
    label: 'Перезагрузка',
    badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25',
    dotClass: 'bg-emerald-400 animate-pulse',
    iconClass: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
  },
  DELETED: {
    label: 'Удален',
    badgeClass: 'bg-white/[0.03] text-zinc-500 border border-white/[0.06]',
    dotClass: 'bg-zinc-600',
    iconClass: 'bg-white/[0.03] border-white/[0.06] text-zinc-500',
  },
}

const vdsStatusConfig: Record<string, { label: string; badgeClass: string; dotClass: string; iconClass: string }> = {
  running: {
    label: 'Работает',
    badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25',
    dotClass: 'bg-emerald-400 animate-pulse',
    iconClass: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
  },
  active: {
    label: 'Активен',
    badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25',
    dotClass: 'bg-emerald-400 animate-pulse',
    iconClass: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
  },
  stopped: {
    label: 'Остановлен',
    badgeClass: 'bg-white/[0.03] text-zinc-400 border border-white/[0.08]',
    dotClass: 'bg-zinc-500',
    iconClass: 'bg-white/[0.03] border-white/[0.08] text-zinc-400',
  },
  suspended: {
    label: 'Приостановлен',
    badgeClass: 'bg-rose-500/10 text-rose-300 border border-rose-500/25',
    dotClass: 'bg-rose-500',
    iconClass: 'bg-rose-500/10 border-rose-500/20 text-rose-300',
  },
  installing: {
    label: 'Установка',
    badgeClass: 'bg-amber-500/10 text-amber-300 border border-amber-500/25',
    dotClass: 'bg-amber-400 animate-pulse',
    iconClass: 'bg-amber-500/10 border-amber-500/20 text-amber-300',
  },
  creating: {
    label: 'Создание',
    badgeClass: 'bg-amber-500/10 text-amber-300 border border-amber-500/25',
    dotClass: 'bg-amber-400 animate-pulse',
    iconClass: 'bg-amber-500/10 border-amber-500/20 text-amber-300',
  },
}

export function DashboardTab({ user, servers, vdsServers = [] }: DashboardTabProps) {
  const [otherServices, setOtherServices] = useState<{
    dedicated: OtherService[]
    domains: OtherService[]
    storageBoxes: OtherService[]
  }>({ dedicated: [], domains: [], storageBoxes: [] })
  
  const [categories, setCategories] = useState<CategoryItem[]>([])
  const [activeBanner, setActiveBanner] = useState<any | null>(null)
  const [resettingPassword, setResettingPassword] = useState(false)
  const [openingVdsPanel, setOpeningVdsPanel] = useState(false)
  const [copiedId, setCopiedId] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    loadOtherServices()
    loadCategories()

    fetch('/api/notifications')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          try {
            const dismissed = JSON.parse(localStorage.getItem('ayeronode_dismissed_banners') || '[]')
            const first = data.find((n: any) => !dismissed.includes(n.id))
            if (first) setActiveBanner(first)
          } catch {}
        }
      })
      .catch(() => {})
  }, [])

  const loadCategories = async () => {
    try {
      const res = await fetch('/api/categories')
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data.categories)) {
          setCategories(data.categories)
        }
      }
    } catch (err) {
      console.error('[DashboardTab] Failed to load categories:', err)
    }
  }

  const loadOtherServices = async () => {
    try {
      const res = await fetch('/api/user/services')
      if (res.ok) {
        const data = await res.json()
        setOtherServices({
          dedicated: data.dedicated || [],
          domains: data.domains || [],
          storageBoxes: data.storageBoxes || [],
        })
      }
    } catch {}
  }

  // Общие агрегированные расчеты
  const totalServers = servers.length + vdsServers.length
  const totalAllServices = totalServers + otherServices.dedicated.length + otherServices.domains.length + otherServices.storageBoxes.length
  
  const totalActiveServers = 
    servers.filter(s => s.status === 'ACTIVE').length + 
    vdsServers.filter(s => s.status?.toLowerCase() === 'running' || s.status?.toLowerCase() === 'active').length

  const monthlySpend = 
    servers.reduce((acc, s) => acc + (s.plan.price || 0), 0) + 
    vdsServers.reduce((acc, s) => acc + (s.price || 0), 0)

  const dailySpend = monthlySpend > 0 ? (monthlySpend / 30) : 0
  const daysRemaining = monthlySpend > 0 ? Math.floor(user.balance / dailySpend) : null

  // Суммарные выделенные ресурсы (RAM & CPU)
  const totalRamGB = useMemo(() => {
    const gameRamMB = servers.reduce((acc, s) => acc + (s.plan.ram || 0), 0)
    const vdsRamMB = vdsServers.reduce((acc, s) => acc + (s.ram || 0), 0)
    return Math.round((gameRamMB + vdsRamMB) / 1024)
  }, [servers, vdsServers])

  const totalCores = useMemo(() => {
    const gameCores = servers.reduce((acc, s) => acc + Math.round((s.plan.cpu || 100) / 100), 0)
    const vdsCores = vdsServers.reduce((acc, s) => acc + (s.cpu || 1), 0)
    return gameCores + vdsCores
  }, [servers, vdsServers])

  const getGreeting = () => {
    const hours = new Date().getHours()
    if (hours >= 5 && hours < 12) return "Доброе утро"
    if (hours >= 12 && hours < 18) return "Добрый день"
    return "Добрый вечер"
  }

  const handleCopyId = () => {
    navigator.clipboard.writeText(user.id)
    setCopiedId(true)
    notify.success("ID аккаунта скопирован в буфер")
    setTimeout(() => setCopiedId(false), 2000)
  }

  const handleResetPterodactylPassword = async () => {
    setResettingPassword(true)
    try {
      const res = await fetch('/api/user/pterodactyl/reset-password', { method: 'POST' })
      const data = await res.json()
      if (res.ok && data.success) {
        if (data.password) {
          try {
            await navigator.clipboard.writeText(data.password)
            notify.success(`Новый пароль: ${data.password} (скопирован в буфер обмена)`)
          } catch {
            notify.success(`Новый пароль: ${data.password}`)
          }
        } else {
          notify.success(data.message || 'Новый пароль отправлен на вашу почту!')
        }
      } else {
        notify.error(data.error || 'Ошибка сброса пароля')
      }
    } catch {
      notify.error('Ошибка сети при запросе')
    }
    setResettingPassword(false)
  }

  const handleOpenVdsPanel = async () => {
    setOpeningVdsPanel(true)
    try {
      const res = await fetch('/api/user/vds/sso')
      const data = await res.json()
      if (res.ok) {
        const url = data.ssoUrl || data.panelUrl
        if (url) {
          window.open(url, '_blank')
        } else {
          notify.error('Не удалось получить ссылку на панель VDS')
        }
      } else {
        notify.error(data.error || 'Ошибка входа в панель VDS')
      }
    } catch {
      notify.error('Ошибка сети')
    }
    setOpeningVdsPanel(false)
  }

  // Подсчет количества серверов для каждой категории из БД
  const getCategoryCount = (key: string): number => {
    const upper = key.toUpperCase()
    if (upper === 'VDS') {
      return vdsServers.length + servers.filter(s => (s.plan.category || '').toUpperCase() === 'VDS').length
    }
    if (upper === 'DEDICATED') {
      return otherServices.dedicated.length
    }
    if (upper === 'DOMAIN') {
      return otherServices.domains.length
    }
    if (upper === 'STORAGEBOX') {
      return otherServices.storageBoxes.length
    }
    return servers.filter(s => (s.plan.category || '').toUpperCase() === upper).length
  }

  // Иконка для категории
  const renderCategoryIcon = (key: string) => {
    const upper = key.toUpperCase()
    if (upper === 'MINECRAFT') return <Gamepad2 className="size-3.5" />
    if (upper === 'CODING') return <Code2 className="size-3.5" />
    if (upper === 'VDS') return <Monitor className="size-3.5" />
    if (upper === 'DEDICATED') return <Server className="size-3.5" />
    if (upper === 'DOMAIN') return <Globe className="size-3.5" />
    if (upper === 'STORAGEBOX') return <HardDrive className="size-3.5" />
    return <Layers className="size-3.5" />
  }

  // Все доступные табы: Все + категории из БД + VDS (если не в БД)
  const activeTabs = useMemo(() => {
    const list: Array<{ key: string; name: string; count: number }> = [
      { key: 'all', name: 'Все', count: totalAllServices }
    ]

    // Добавляем категории из БД
    categories.forEach(cat => {
      list.push({
        key: cat.key,
        name: cat.name,
        count: getCategoryCount(cat.key)
      })
    })

    // Если VDS нет в categories из БД, но в системе есть поддержка VDS — гарантируем вкладку VDS
    const hasVdsInDb = categories.some(c => c.key.toUpperCase() === 'VDS')
    if (!hasVdsInDb) {
      list.push({
        key: 'VDS',
        name: 'VDS / VPS',
        count: getCategoryCount('VDS')
      })
    }

    // Если у пользователя есть дедики, но их нет в categories — добавляем
    if (otherServices.dedicated.length > 0 && !categories.some(c => c.key.toUpperCase() === 'DEDICATED')) {
      list.push({
        key: 'DEDICATED',
        name: 'Dedicated',
        count: otherServices.dedicated.length
      })
    }

    return list
  }, [categories, servers, vdsServers, otherServices, totalAllServices])

  // Фильтрация инстансов по выбранной категории из БД и строке поиска
  const filteredItems = useMemo(() => {
    type InstanceItem = 
      | { kind: 'game'; data: ServerData }
      | { kind: 'vds'; data: VdsServer }
      | { kind: 'dedicated'; data: OtherService }
      | { kind: 'domain'; data: OtherService }
      | { kind: 'storagebox'; data: OtherService }

    let list: InstanceItem[] = []
    const selectedUpper = selectedCategory.toUpperCase()

    if (selectedCategory === 'all') {
      list.push(...servers.map(s => ({ kind: 'game' as const, data: s })))
      list.push(...vdsServers.map(s => ({ kind: 'vds' as const, data: s })))
      list.push(...otherServices.dedicated.map(s => ({ kind: 'dedicated' as const, data: s })))
      list.push(...otherServices.domains.map(s => ({ kind: 'domain' as const, data: s })))
      list.push(...otherServices.storageBoxes.map(s => ({ kind: 'storagebox' as const, data: s })))
    } else if (selectedUpper === 'VDS') {
      list.push(...vdsServers.map(s => ({ kind: 'vds' as const, data: s })))
      list.push(...servers.filter(s => (s.plan.category || '').toUpperCase() === 'VDS').map(s => ({ kind: 'game' as const, data: s })))
    } else if (selectedUpper === 'DEDICATED') {
      list.push(...otherServices.dedicated.map(s => ({ kind: 'dedicated' as const, data: s })))
    } else if (selectedUpper === 'DOMAIN') {
      list.push(...otherServices.domains.map(s => ({ kind: 'domain' as const, data: s })))
    } else if (selectedUpper === 'STORAGEBOX') {
      list.push(...otherServices.storageBoxes.map(s => ({ kind: 'storagebox' as const, data: s })))
    } else {
      // Категория из базы данных (например MINECRAFT, CODING и др.)
      list.push(
        ...servers
          .filter(s => (s.plan.category || '').toUpperCase() === selectedUpper)
          .map(s => ({ kind: 'game' as const, data: s }))
      )
    }

    // Поисковый запрос
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      list = list.filter(item => {
        const nameMatch = item.data.name.toLowerCase().includes(q)
        let extraMatch = false
        if (item.kind === 'game') {
          extraMatch = (item.data as ServerData).plan.name.toLowerCase().includes(q)
        } else if (item.kind === 'vds') {
          extraMatch = ((item.data as VdsServer).planName || '').toLowerCase().includes(q) || ((item.data as any).ip || '').includes(q)
        }
        return nameMatch || extraMatch
      })
    }

    return list
  }, [selectedCategory, servers, vdsServers, otherServices, searchQuery])

  return (
    <div className="space-y-6">
      
      {/* 1. Инженерная статусная панель (Command Status Bar) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs border-b border-white/[0.06] pb-4">
        <div className="flex flex-wrap items-center gap-2.5 font-mono text-zinc-400">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
            99.98% SLA • Инфраструктура активна
          </span>
          <span className="text-zinc-600">/</span>
          <span className="text-zinc-400 flex items-center gap-1">
            <Activity className="size-3.5 text-zinc-400" />
            Пинг: <strong className="text-zinc-200">~14 ms</strong>
          </span>
          <span className="text-zinc-600">/</span>
          <span className="text-zinc-400">{getGreeting()}</span>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto font-mono">
          <button
            onClick={handleCopyId}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.08] text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer text-[11px]"
            title="Нажмите, чтобы скопировать ID аккаунта"
          >
            <span>ID: {user.id.slice(0, 8)}...</span>
            {copiedId ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
          </button>
          {user.role === 'ADMIN' && (
            <span className="px-2 py-0.5 rounded-md bg-white/[0.08] text-white border border-white/20 font-bold text-[11px]">
              ADMIN
            </span>
          )}
        </div>
      </div>

      {/* Системное уведомление / Баннер */}
      {activeBanner && (
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07090e]/95 p-4 flex items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex size-2 rounded-full bg-emerald-400 shrink-0" />
            <div className="min-w-0 text-sm">
              <span className="font-heading font-semibold text-white mr-2">{activeBanner.title}:</span>
              <span className="text-zinc-400">{activeBanner.message}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0 text-xs">
            {activeBanner.linkUrl && (
              <Link
                href={activeBanner.linkUrl}
                className="font-medium text-zinc-300 hover:text-white hover:underline flex items-center gap-1"
              >
                <span>{activeBanner.linkText || "Подробнее"}</span>
                <ExternalLink className="size-3" />
              </Link>
            )}
            {activeBanner.dismissible && (
              <button
                onClick={() => {
                  try {
                    const dismissed = JSON.parse(localStorage.getItem('ayeronode_dismissed_banners') || '[]')
                    localStorage.setItem('ayeronode_dismissed_banners', JSON.stringify([...dismissed, activeBanner.id]))
                  } catch {}
                  setActiveBanner(null)
                }}
                className="size-7 rounded-lg flex items-center justify-center text-zinc-500 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
                title="Скрыть"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* 2. Command Hub Hero Card — чистый премиальный темный блок */}
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07090e]/95 p-6 sm:p-7 backdrop-blur-2xl shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
              <Terminal className="size-3.5 text-emerald-400" />
              <span>Личный кабинет пользователя</span>
              <span>•</span>
              <span className="text-zinc-500">{user.email}</span>
            </div>

            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {user.name || user.email.split('@')[0]}
            </h1>

            <p className="text-xs sm:text-sm text-zinc-400 max-w-xl">
              Управление игровыми серверами Minecraft, ботами, KVM VDS и выделенными мощностями на базе AMD Ryzen 9 7950X3D.
            </p>
          </div>

          {/* Быстрые действия в Hero */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link 
              href="/client/create"
              className="flex items-center gap-2 rounded-xl bg-white px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-black hover:bg-zinc-200 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-md"
            >
              <Zap className="size-4" />
              Развернуть сервер
            </Link>

            <Link 
              href="/client/billing"
              className="flex items-center gap-2 rounded-xl bg-white/[0.04] border border-white/[0.08] px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-zinc-200 hover:bg-white/[0.08] hover:text-white hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <CreditCard className="size-4 text-zinc-400" />
              Пополнить баланс
            </Link>
          </div>
        </div>
      </div>

      {/* 3. Четыре ключевых KPI-метрики (Command Center Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Карточка 1: Баланс счёта и финансовый запас */}
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07090e]/90 p-5 hover:border-white/20 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-zinc-400">Баланс счёта</span>
              <div className="size-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-300">
                <Wallet className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tabular-nums text-white tracking-tight flex items-baseline gap-1">
                {user.balance.toFixed(0)} <span className="text-base text-zinc-500 font-mono">₽</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/[0.06]">
            {daysRemaining !== null ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-zinc-500">Запас средств:</span>
                  <span className={daysRemaining <= 3 ? "text-rose-400 font-bold" : daysRemaining <= 7 ? "text-amber-400 font-semibold" : "text-emerald-400 font-semibold"}>
                    {daysRemaining} дн.
                  </span>
                </div>
                <div className="w-full bg-white/[0.04] h-1.5 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all ${
                      daysRemaining <= 3 ? 'bg-rose-500' : daysRemaining <= 7 ? 'bg-amber-400' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(5, (daysRemaining / 30) * 100))}%` }}
                  />
                </div>
              </div>
            ) : (
              <span className="text-[11px] font-mono text-zinc-500 flex items-center gap-1.5">
                <Clock className="size-3" /> Нет регулярных списаний
              </span>
            )}
          </div>
        </div>

        {/* Карточка 2: Запущенные ресурсы и вычислительная мощность */}
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07090e]/90 p-5 hover:border-white/20 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-zinc-400">Активные машины</span>
              <div className="size-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-300">
                <Layers className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tabular-nums text-white tracking-tight">
                {totalActiveServers} <span className="text-sm font-mono text-zinc-500 font-normal">/ {totalServers} всего</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/[0.06] text-[11px] font-mono text-zinc-400 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Cpu className="size-3 text-zinc-400" /> {totalCores} vCPU
            </span>
            <span className="text-zinc-600">•</span>
            <span className="flex items-center gap-1">
              <HardDrive className="size-3 text-zinc-400" /> {totalRamGB} GB RAM
            </span>
          </div>
        </div>

        {/* Карточка 3: Расход и Burn Rate */}
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07090e]/90 p-5 hover:border-white/20 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-zinc-400">Текущий расход</span>
              <div className="size-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-300">
                <Banknote className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold tabular-nums text-white tracking-tight">
                {monthlySpend} <span className="text-base text-zinc-500 font-mono">₽/мес</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/[0.06] text-[11px] font-mono text-zinc-400 flex items-center justify-between">
            <span>Расход в сутки:</span>
            <span className="text-zinc-200 font-semibold">{dailySpend.toFixed(1)} ₽/день</span>
          </div>
        </div>

        {/* Карточка 4: Быстрый запуск панелей управления */}
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07090e]/90 p-5 hover:border-white/20 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-zinc-400">Шлюз в панели</span>
              <div className="size-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-300">
                <Terminal className="size-4" />
              </div>
            </div>
            <p className="mt-2 text-[11px] text-zinc-400 leading-relaxed">
              Прямой беспарольный доступ в консоль управления Pterodactyl и облако VMmanager 6.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center gap-2">
            <a
              href={process.env.NEXT_PUBLIC_PTERODACTYL_URL || 'https://panel.ayeronode.pw'}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center py-1.5 px-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-xs font-mono text-zinc-300 hover:text-white transition-all"
            >
              Pterodactyl ↗
            </a>
            <button
              onClick={handleOpenVdsPanel}
              disabled={openingVdsPanel}
              className="flex-1 text-center py-1.5 px-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-xs font-mono text-zinc-300 hover:text-white transition-all disabled:opacity-50 cursor-pointer"
            >
              {openingVdsPanel ? <Loader2 className="size-3.5 mx-auto animate-spin" /> : "VMmanager ↗"}
            </button>
          </div>
        </div>

      </div>

      {/* 4. Навигатор категорий из БД и Хаб серверов */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* ЛЕВАЯ КОЛОНКА (2 колонки): Навигатор инстансов */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* СТИЛЬНЫЙ ХЕДЕР С ТАБАМИ ИЗ БД (без примитивных белых плашек) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#06080d]/80 p-2 rounded-2xl border border-white/[0.07] backdrop-blur-md">
            
            {/* Горизонтальный скролл табов с категориями из базы данных */}
            <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 max-w-full">
              {activeTabs.map((tab) => {
                const isActive = selectedCategory.toLowerCase() === tab.key.toLowerCase()

                return (
                  <button
                    key={tab.key}
                    onClick={() => setSelectedCategory(tab.key)}
                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-mono whitespace-nowrap transition-all duration-200 cursor-pointer select-none ${
                      isActive
                        ? 'bg-white/[0.09] text-white font-semibold border border-white/[0.14] shadow-[0_2px_8px_rgba(0,0,0,0.4)]'
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.03] border border-transparent'
                    }`}
                  >
                    <span className={isActive ? 'text-emerald-400' : 'text-zinc-500'}>
                      {renderCategoryIcon(tab.key)}
                    </span>
                    <span>{tab.name}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] tabular-nums font-mono ${
                      isActive 
                        ? 'bg-white/15 text-white font-bold' 
                        : 'bg-white/[0.04] text-zinc-500'
                    }`}>
                      {tab.count}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Быстрый поиск серверов */}
            <div className="relative w-full sm:w-44 shrink-0">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-zinc-500" />
              <input
                type="text"
                placeholder="Поиск..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#090c13] border border-white/[0.08] focus:border-white/20 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-zinc-600 focus:outline-none transition-colors font-mono"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>
          </div>

          {/* Список серверов */}
          {filteredItems.length === 0 ? (
            /* Empty State */
            <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#07090e]/60 p-8 sm:p-12 text-center flex flex-col items-center justify-center">
              <div className="size-14 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-400 mb-4">
                <Cpu className="size-7" />
              </div>
              <h3 className="font-heading font-semibold text-white text-base">
                {searchQuery ? "Инстансы по запросу не найдены" : "В данной категории нет активных серверов"}
              </h3>
              <p className="text-xs text-zinc-400 mt-1 max-w-sm">
                {searchQuery 
                  ? "Попробуйте изменить поисковый запрос или переключить категорию." 
                  : "Создайте новый игровой сервер или виртуальную машину в пару кликов."}
              </p>
              {!searchQuery && (
                <Link
                  href="/client/create"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-black hover:bg-zinc-200 transition-all shadow-md"
                >
                  <Plus className="size-4" />
                  Создать сервер
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredItems.map((item) => {
                if (item.kind === 'game') {
                  const server = item.data as ServerData
                  const status = serverStatusConfig[server.status] || {
                    label: server.status || 'Ожидание',
                    badgeClass: 'bg-white/[0.03] text-zinc-400 border border-white/[0.08]',
                    dotClass: 'bg-zinc-500',
                    iconClass: 'bg-white/[0.03] border-white/[0.08] text-zinc-400',
                  }

                  const categoryLabel = server.plan.category || 'Game'

                  return (
                    <div
                      key={`game-${server.id}`}
                      className="group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#05070c] hover:bg-[#07090f] hover:border-white/15 transition-all p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${status.iconClass}`}>
                          {renderCategoryIcon(categoryLabel)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-heading font-semibold text-sm text-white truncate">{server.name}</p>
                            <span className="text-[10px] bg-white/[0.04] border border-white/[0.08] text-zinc-300 px-1.5 py-0.5 rounded font-mono font-medium">
                              {categoryLabel}
                            </span>
                            <span className={`inline-flex items-center gap-1.5 text-[10px] font-mono px-2 py-0.5 rounded-full ${status.badgeClass}`}>
                              <span className={`size-1.5 rounded-full ${status.dotClass}`} />
                              {status.label}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-zinc-400 font-mono">
                            <span className="font-medium text-zinc-300">{server.plan.name}</span>
                            <span>•</span>
                            <span>{server.plan.price} ₽/мес</span>
                            {server.node && (
                              <>
                                <span>•</span>
                                <span className="text-zinc-500">{server.node.name}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        {server.pterodactylIdentifier && (
                          <a
                            href={`${process.env.NEXT_PUBLIC_PTERODACTYL_URL || 'https://panel.ayeronode.pw'}/server/${server.pterodactylIdentifier}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] px-3 py-1.5 text-xs font-mono text-zinc-300 hover:text-white transition-all"
                          >
                            <span>Консоль</span>
                            <ExternalLink className="size-3 text-zinc-500" />
                          </a>
                        )}
                        <Link
                          href="/client/servers"
                          className="rounded-xl border border-white/[0.06] hover:bg-white/[0.06] p-2 text-zinc-400 hover:text-white transition-all"
                          title="Управление сервером"
                        >
                          <ChevronRight className="size-4" />
                        </Link>
                      </div>
                    </div>
                  )
                } else if (item.kind === 'vds') {
                  const vds = item.data as VdsServer
                  const status = vdsStatusConfig[vds.status?.toLowerCase() || ''] || {
                    label: vds.status || 'Неизвестно',
                    badgeClass: 'bg-white/[0.03] text-zinc-400 border border-white/[0.08]',
                    dotClass: 'bg-zinc-500',
                    iconClass: 'bg-white/[0.03] border-white/[0.08] text-zinc-400',
                  }

                  return (
                    <div
                      key={`vds-${vds.id}`}
                      className="group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#05070c] hover:bg-[#07090f] hover:border-white/15 transition-all p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${status.iconClass}`}>
                          <Monitor className="size-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-heading font-semibold text-sm text-white truncate">{vds.name}</p>
                            <span className="text-[10px] bg-white/[0.06] border border-white/[0.12] text-zinc-200 px-1.5 py-0.5 rounded font-mono font-bold">
                              KVM VDS
                            </span>
                            <span className={`inline-flex items-center gap-1.5 text-[10px] font-mono px-2 py-0.5 rounded-full ${status.badgeClass}`}>
                              <span className={`size-1.5 rounded-full ${status.dotClass}`} />
                              {status.label}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-zinc-400 font-mono">
                            <span className="font-medium text-zinc-300">{vds.planName || 'VDS'}</span>
                            <span>•</span>
                            <span>{vds.price || 0} ₽/мес</span>
                            {(vds as any).ip && (
                              <>
                                <span>•</span>
                                <span className="text-zinc-500">{(vds as any).ip}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <button
                          onClick={handleOpenVdsPanel}
                          className="flex items-center gap-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] px-3 py-1.5 text-xs font-mono text-zinc-300 hover:text-white transition-all cursor-pointer"
                        >
                          <span>Панель</span>
                          <ExternalLink className="size-3 text-zinc-500" />
                        </button>
                        <Link
                          href="/client/servers"
                          className="rounded-xl border border-white/[0.06] hover:bg-white/[0.06] p-2 text-zinc-400 hover:text-white transition-all"
                          title="Управление VDS"
                        >
                          <ChevronRight className="size-4" />
                        </Link>
                      </div>
                    </div>
                  )
                } else {
                  // Dedicated, domain, storagebox
                  const s = item.data as OtherService
                  return (
                    <div
                      key={`other-${item.kind}-${s.id}`}
                      className="group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#05070c] hover:bg-[#07090f] hover:border-white/15 transition-all p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="size-11 rounded-xl flex items-center justify-center shrink-0 border border-white/[0.08] bg-white/[0.03] text-zinc-300">
                          {renderCategoryIcon(item.kind)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-heading font-semibold text-sm text-white truncate">{s.name}</p>
                            <span className="text-[10px] bg-white/[0.04] border border-white/[0.08] text-zinc-300 px-1.5 py-0.5 rounded font-mono uppercase">
                              {item.kind}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-400 font-mono mt-1">
                            Статус: <span className="text-emerald-400">{s.status}</span>
                            {s.paidAmount ? ` • ${s.paidAmount} ₽` : ''}
                          </p>
                        </div>
                      </div>

                      <Link
                        href="/client/servers"
                        className="rounded-xl border border-white/[0.06] hover:bg-white/[0.06] p-2 text-zinc-400 hover:text-white transition-all self-end sm:self-center"
                      >
                        <ChevronRight className="size-4" />
                      </Link>
                    </div>
                  )
                }
              })}
            </div>
          )}
        </div>

        {/* ПРАВАЯ КОЛОНКА (1 колонка): Финансы, быстрое пополнение и безопасность */}
        <div className="space-y-5">
          
          {/* Виджет быстрого пополнения баланса */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#07090e]/95 p-5 space-y-4 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="size-4 text-zinc-400" />
                <h3 className="font-heading font-semibold text-sm text-white">Быстрое пополнение</h3>
              </div>
              <Link href="/client/billing" className="text-xs text-zinc-400 hover:text-white hover:underline font-mono">
                Все способы →
              </Link>
            </div>

            {/* Быстрые фикс-кнопки пополнения */}
            <div className="grid grid-cols-2 gap-2">
              {[100, 300, 500, 1000].map((amt) => (
                <Link
                  key={amt}
                  href={`/payments?amount=${amt}`}
                  className="flex items-center justify-center gap-1 py-2.5 px-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] hover:border-white/20 text-xs font-mono font-semibold text-zinc-200 transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>+{amt} ₽</span>
                </Link>
              ))}
            </div>

            <div className="pt-2 border-t border-white/[0.06] space-y-2">
              <Link
                href="/client/billing"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] py-2.5 text-xs font-mono font-semibold text-zinc-300 hover:text-white transition-all"
              >
                <Plus className="size-3.5" />
                Произвольная сумма / промокод
              </Link>
              <p className="text-[11px] text-zinc-400 font-mono text-center">
                СБП без комиссии • МИР • USDT • YooMoney
              </p>
            </div>
          </div>

          {/* Инструменты безопасности и аккаунта */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#07090e]/95 p-5 space-y-3.5 shadow-lg">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-zinc-400" />
              <h3 className="font-heading font-semibold text-sm text-white">Безопасность и утилиты</h3>
            </div>

            <div className="space-y-2">
              {/* Сброс пароля Pterodactyl */}
              <button
                onClick={handleResetPterodactylPassword}
                disabled={resettingPassword}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.06] text-left transition-all disabled:opacity-50 cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="size-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-300 shrink-0">
                    <KeyRound className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">Сбросить пароль панели</p>
                    <p className="text-[11px] text-zinc-400 truncate">Отправим новый пароль на email</p>
                  </div>
                </div>
                {resettingPassword ? (
                  <Loader2 className="size-4 animate-spin text-zinc-500 shrink-0" />
                ) : (
                  <ChevronRight className="size-4 text-zinc-500 shrink-0" />
                )}
              </button>

              {/* Вход в VMmanager */}
              <button
                onClick={handleOpenVdsPanel}
                disabled={openingVdsPanel}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.06] text-left transition-all disabled:opacity-50 cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="size-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-300 shrink-0">
                    <Monitor className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">VMmanager Cloud</p>
                    <p className="text-[11px] text-zinc-400 truncate">Беспарольный вход через SSO</p>
                  </div>
                </div>
                {openingVdsPanel ? (
                  <Loader2 className="size-4 animate-spin text-zinc-500 shrink-0" />
                ) : (
                  <ExternalLink className="size-4 text-zinc-500 shrink-0" />
                )}
              </button>

              {/* Сообщество Discord */}
              <a
                href="https://discord.gg/ayero"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.06] text-left transition-all"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="size-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-300 shrink-0">
                    <MessageSquare className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">Сообщество Discord</p>
                    <p className="text-[11px] text-zinc-400 truncate">Поддержка, новости и комьюнити</p>
                  </div>
                </div>
                <ArrowUpRight className="size-4 text-zinc-500 shrink-0" />
              </a>
            </div>
          </div>

        </div>

      </div>

    </div>
  )
}
