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
import { AdventCalendar } from "../advent-calendar"
import { useState, useEffect, useMemo } from "react"
import { notify } from "@/lib/notify"

interface DashboardTabProps {
  user: User
  servers: ServerData[]
  vdsServers?: VdsServer[]
  onBalanceChange?: () => void | Promise<void>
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
    badgeClass: 'bg-muted text-muted-foreground border border-border',
    dotClass: 'bg-zinc-500',
    iconClass: 'bg-muted border-border text-muted-foreground',
  },
  STOPPED: {
    label: 'Выключен',
    badgeClass: 'bg-muted text-muted-foreground border border-border',
    dotClass: 'bg-zinc-500',
    iconClass: 'bg-muted border-border text-muted-foreground',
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
    badgeClass: 'bg-muted text-muted-foreground border border-border',
    dotClass: 'bg-zinc-600',
    iconClass: 'bg-muted border-border text-muted-foreground',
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
    badgeClass: 'bg-muted text-muted-foreground border border-border',
    dotClass: 'bg-zinc-500',
    iconClass: 'bg-muted border-border text-muted-foreground',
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

export function DashboardTab({ user, servers, vdsServers = [], onBalanceChange }: DashboardTabProps) {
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

  // Иконка для категории
  const renderCategoryIcon = (key: string) => {
    const upper = (key || '').toUpperCase()
    if (upper === 'MINECRAFT' || upper === 'GAME') return <Gamepad2 className="size-3.5" />
    if (upper === 'CODING') return <Code2 className="size-3.5" />
    if (upper === 'VDS') return <Monitor className="size-3.5" />
    if (upper === 'DEDICATED') return <Server className="size-3.5" />
    if (upper === 'DOMAIN') return <Globe className="size-3.5" />
    if (upper === 'STORAGEBOX') return <HardDrive className="size-3.5" />
    return <Layers className="size-3.5" />
  }

  type InstanceItem = 
    | { kind: 'game'; data: ServerData }
    | { kind: 'vds'; data: VdsServer }
    | { kind: 'dedicated'; data: OtherService }
    | { kind: 'domain'; data: OtherService }
    | { kind: 'storagebox'; data: OtherService }

  // Все инстансы пользователя для хаба
  const filteredItems = useMemo<InstanceItem[]>(() => {
    let list: InstanceItem[] = []
    list.push(...servers.map(s => ({ kind: 'game' as const, data: s })))
    list.push(...vdsServers.map(s => ({ kind: 'vds' as const, data: s })))
    list.push(...otherServices.dedicated.map(s => ({ kind: 'dedicated' as const, data: s })))
    list.push(...otherServices.domains.map(s => ({ kind: 'domain' as const, data: s })))
    list.push(...otherServices.storageBoxes.map(s => ({ kind: 'storagebox' as const, data: s })))
    return list
  }, [servers, vdsServers, otherServices])

  return (
    <div className="space-y-6">
      
      {/* 1. Инженерная статусная панель (Command Status Bar) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-2.5 font-mono text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
            99.98% SLA • Инфраструктура активна
          </span>
          <span className="text-muted-foreground">/</span>
          <span className="text-muted-foreground flex items-center gap-1">
            <Activity className="size-3.5 text-muted-foreground" />
            Пинг: <strong className="text-foreground">~14 ms</strong>
          </span>
          <span className="text-muted-foreground">/</span>
          <span className="text-muted-foreground">{getGreeting()}</span>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto font-mono">
          <button
            onClick={handleCopyId}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted hover:bg-accent border border-border text-muted-foreground hover:text-foreground transition-colors cursor-pointer text-[11px]"
            title="Нажмите, чтобы скопировать ID аккаунта"
          >
            <span>ID: {user.id.slice(0, 8)}...</span>
            {copiedId ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
          </button>
          {user.role === 'ADMIN' && (
            <span className="px-2 py-0.5 rounded-md bg-muted text-foreground border border-border font-bold text-[11px]">
              ADMIN
            </span>
          )}
        </div>
      </div>

      {/* Системное уведомление / Баннер */}
      {activeBanner && (
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-4 flex items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex size-2 rounded-full bg-emerald-400 shrink-0" />
            <div className="min-w-0 text-sm">
              <span className="font-heading font-semibold text-card-foreground mr-2">{activeBanner.title}:</span>
              <span className="text-muted-foreground">{activeBanner.message}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0 text-xs">
            {activeBanner.linkUrl && (
              <Link
                href={activeBanner.linkUrl}
                className="font-medium text-muted-foreground hover:text-foreground hover:underline flex items-center gap-1"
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
                className="size-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
                title="Скрыть"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* 2. Command Hub Hero Card — премиальный обсидиановый блок в стиле Hero сайта */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8 backdrop-blur-xl shadow-sm shadow-black/40">
        {/* Фоновые акценты и микросетка */}
        <div className="absolute top-0 right-1/4 size-[350px] bg-muted rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 size-[250px] bg-emerald-500/[0.02] rounded-full blur-3xl pointer-events-none" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none opacity-50" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-muted text-xs font-mono text-muted-foreground">
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Личный кабинет</span>
              <span className="text-muted-foreground">•</span>
              <span className="text-muted-foreground">{user.email}</span>
            </div>

            <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-extrabold text-card-foreground tracking-tight">
              {user.name || user.email.split('@')[0]}
            </h1>

            <p className="text-xs sm:text-sm text-muted-foreground max-w-xl leading-relaxed">
              Управление игровыми серверами, ботами, KVM VDS и облачной инфраструктурой с мгновенной активацией.
            </p>
          </div>

          {/* Быстрые действия в Hero */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link 
              href="/client/create"
              className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs sm:text-sm font-semibold text-primary-foreground hover:bg-primary/90 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-md"
            >
              <Zap className="size-4" />
              Развернуть сервер
            </Link>

            <Link 
              href="/client/billing"
              className="flex items-center gap-2 rounded-xl bg-muted border border-border px-5 py-2.5 text-xs sm:text-sm font-semibold text-foreground hover:bg-accent hover:text-foreground hover:scale-[1.02] active:scale-[0.98] transition-all font-mono"
            >
              <CreditCard className="size-4 text-muted-foreground" />
              Пополнить баланс
            </Link>
          </div>
        </div>
      </div>

      {/* 3. Четыре ключевых KPI-метрики (Command Center Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Карточка 1: Баланс счёта и финансовый запас */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 hover:border-border transition-all flex flex-col justify-between shadow-xl">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-muted-foreground">Баланс счёта</span>
              <div className="size-8 rounded-xl bg-muted border border-border flex items-center justify-center text-muted-foreground">
                <Wallet className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-extrabold tabular-nums text-card-foreground tracking-tight flex items-baseline gap-1 font-heading">
                {user.balance.toFixed(0)} <span className="text-base text-muted-foreground font-mono font-normal">₽</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-border">
            {daysRemaining !== null ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-muted-foreground">Запас средств:</span>
                  <span className={daysRemaining <= 3 ? "text-rose-400 font-bold" : daysRemaining <= 7 ? "text-amber-400 font-semibold" : "text-emerald-400 font-semibold"}>
                    {daysRemaining} дн.
                  </span>
                </div>
                <div className="w-full bg-muted h-1.5 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all ${
                      daysRemaining <= 3 ? 'bg-rose-500' : daysRemaining <= 7 ? 'bg-amber-400' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(5, (daysRemaining / 30) * 100))}%` }}
                  />
                </div>
              </div>
            ) : (
              <span className="text-[11px] font-mono text-muted-foreground flex items-center gap-1.5">
                <Clock className="size-3" /> Нет регулярных списаний
              </span>
            )}
          </div>
        </div>

        {/* Карточка 2: Запущенные ресурсы и вычислительная мощность */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 hover:border-border transition-all flex flex-col justify-between shadow-xl">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-muted-foreground">Активные машины</span>
              <div className="size-8 rounded-xl bg-muted border border-border flex items-center justify-center text-muted-foreground">
                <Layers className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-extrabold tabular-nums text-card-foreground tracking-tight font-heading">
                {totalActiveServers} <span className="text-sm font-mono text-muted-foreground font-normal">/ {totalServers} всего</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-border text-[11px] font-mono text-muted-foreground flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Cpu className="size-3 text-muted-foreground" /> {totalCores} vCPU
            </span>
            <span className="text-muted-foreground">•</span>
            <span className="flex items-center gap-1">
              <HardDrive className="size-3 text-muted-foreground" /> {totalRamGB} GB RAM
            </span>
          </div>
        </div>

        {/* Карточка 3: Расход и Burn Rate */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 hover:border-border transition-all flex flex-col justify-between shadow-xl">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-muted-foreground">Текущий расход</span>
              <div className="size-8 rounded-xl bg-muted border border-border flex items-center justify-center text-muted-foreground">
                <Banknote className="size-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl sm:text-3xl font-extrabold tabular-nums text-card-foreground tracking-tight font-heading">
                {monthlySpend} <span className="text-base text-muted-foreground font-mono font-normal">₽/мес</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-border text-[11px] font-mono text-muted-foreground flex items-center justify-between">
            <span>Расход в сутки:</span>
            <span className="text-foreground font-semibold">{dailySpend.toFixed(1)} ₽/день</span>
          </div>
        </div>

        {/* Карточка 4: Быстрый запуск панелей управления */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 hover:border-border transition-all flex flex-col justify-between shadow-xl">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-muted-foreground">Шлюз в панели</span>
              <div className="size-8 rounded-xl bg-muted border border-border flex items-center justify-center text-muted-foreground">
                <Terminal className="size-4" />
              </div>
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground leading-relaxed font-mono">
              Прямой беспарольный доступ в консоль управления Pterodactyl и облако VMmanager 6.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-border flex items-center gap-2">
            <a
              href={process.env.NEXT_PUBLIC_PTERODACTYL_URL || 'https://panel.ayeronode.pw'}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center py-1.5 px-2 rounded-xl bg-muted hover:bg-accent border border-border text-xs font-mono text-muted-foreground hover:text-foreground transition-all"
            >
              Pterodactyl ↗
            </a>
            <button
              onClick={handleOpenVdsPanel}
              disabled={openingVdsPanel}
              className="flex-1 text-center py-1.5 px-2 rounded-xl bg-muted hover:bg-accent border border-border text-xs font-mono text-muted-foreground hover:text-foreground transition-all disabled:opacity-50 cursor-pointer"
            >
              {openingVdsPanel ? <Loader2 className="size-3.5 mx-auto animate-spin" /> : "VMmanager ↗"}
            </button>
          </div>
        </div>

      </div>

      {/* Адвент-календарь: подарки в профиле клиента */}
      <AdventCalendar onClaimed={onBalanceChange} />

      {/* 4. Навигатор категорий из БД и Хаб серверов */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* ЛЕВАЯ КОЛОНКА (2 колонки): Навигатор инстансов */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* Заголовок хаба серверов */}
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <h2 className="font-heading font-bold text-base sm:text-lg text-card-foreground">Мои серверы</h2>
              <span className="text-xs font-mono text-muted-foreground px-2.5 py-0.5 rounded-full bg-muted border border-border">
                {totalServers}
              </span>
            </div>

            <Link
              href="/client/servers"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors py-1.5 px-3 rounded-xl hover:bg-accent border border-transparent hover:border-border"
            >
              <span>Все серверы</span>
              <ChevronRight className="size-3.5" />
            </Link>
          </div>

          {/* Список серверов */}
          {filteredItems.length === 0 ? (
            /* Empty State */
            <div className="rounded-2xl border border-dashed border-border bg-card p-8 sm:p-12 text-center flex flex-col items-center justify-center">
              <div className="size-14 rounded-2xl bg-muted border border-border flex items-center justify-center text-muted-foreground mb-4">
                <Cpu className="size-7" />
              </div>
              <h3 className="font-heading font-semibold text-card-foreground text-base">
                У вас пока нет активных серверов
              </h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                Создайте новый игровой сервер или виртуальную машину в пару кликов.
              </p>
              <Link
                href="/client/create"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-md"
              >
                <Plus className="size-4" />
                Создать сервер
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredItems.map((item) => {
                if (item.kind === 'game') {
                  const server = item.data as ServerData
                  const status = serverStatusConfig[server.status] || {
                    label: server.status || 'Ожидание',
                    badgeClass: 'bg-muted text-muted-foreground border border-border',
                    dotClass: 'bg-zinc-500',
                    iconClass: 'bg-muted border-border text-muted-foreground',
                  }

                  const categoryLabel = server.plan.category || 'Game'

                  return (
                    <div
                      key={`game-${server.id}`}
                      className="group relative overflow-hidden rounded-2xl border border-border bg-surface hover:bg-muted hover:border-border transition-all p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${status.iconClass}`}>
                          {renderCategoryIcon(categoryLabel)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-heading font-semibold text-sm text-card-foreground truncate">{server.name}</p>
                            <span className="text-[10px] bg-muted border border-border text-muted-foreground px-1.5 py-0.5 rounded font-mono font-medium">
                              {categoryLabel}
                            </span>
                            <span className={`inline-flex items-center gap-1.5 text-[10px] font-mono px-2 py-0.5 rounded-full ${status.badgeClass}`}>
                              <span className={`size-1.5 rounded-full ${status.dotClass}`} />
                              {status.label}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground font-mono">
                            <span className="font-medium text-muted-foreground">{server.plan.name}</span>
                            <span>•</span>
                            <span>{server.plan.price} ₽/мес</span>
                            {server.node && (
                              <>
                                <span>•</span>
                                <span className="text-muted-foreground">{server.node.name}</span>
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
                            className="flex items-center gap-1.5 rounded-xl bg-muted hover:bg-accent border border-border px-3 py-1.5 text-xs font-mono text-muted-foreground hover:text-foreground transition-all"
                          >
                            <span>Консоль</span>
                            <ExternalLink className="size-3 text-muted-foreground" />
                          </a>
                        )}
                        <Link
                          href="/client/servers"
                          className="rounded-xl border border-border hover:bg-accent p-2 text-muted-foreground hover:text-foreground transition-all"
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
                    badgeClass: 'bg-muted text-muted-foreground border border-border',
                    dotClass: 'bg-zinc-500',
                    iconClass: 'bg-muted border-border text-muted-foreground',
                  }

                  return (
                    <div
                      key={`vds-${vds.id}`}
                      className="group relative overflow-hidden rounded-2xl border border-border bg-surface hover:bg-muted hover:border-border transition-all p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${status.iconClass}`}>
                          <Monitor className="size-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-heading font-semibold text-sm text-card-foreground truncate">{vds.name}</p>
                            <span className="text-[10px] bg-muted border border-border text-foreground px-1.5 py-0.5 rounded font-mono font-bold">
                              KVM VDS
                            </span>
                            <span className={`inline-flex items-center gap-1.5 text-[10px] font-mono px-2 py-0.5 rounded-full ${status.badgeClass}`}>
                              <span className={`size-1.5 rounded-full ${status.dotClass}`} />
                              {status.label}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground font-mono">
                            <span className="font-medium text-muted-foreground">{vds.planName || 'VDS'}</span>
                            <span>•</span>
                            <span>{vds.price || 0} ₽/мес</span>
                            {(vds as any).ip && (
                              <>
                                <span>•</span>
                                <span className="text-muted-foreground">{(vds as any).ip}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <button
                          onClick={handleOpenVdsPanel}
                          className="flex items-center gap-1.5 rounded-xl bg-muted hover:bg-accent border border-border px-3 py-1.5 text-xs font-mono text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                        >
                          <span>Панель</span>
                          <ExternalLink className="size-3 text-muted-foreground" />
                        </button>
                        <Link
                          href="/client/servers"
                          className="rounded-xl border border-border hover:bg-accent p-2 text-muted-foreground hover:text-foreground transition-all"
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
                      className="group relative overflow-hidden rounded-2xl border border-border bg-surface hover:bg-muted hover:border-border transition-all p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="size-11 rounded-xl flex items-center justify-center shrink-0 border border-border bg-muted text-muted-foreground">
                          {renderCategoryIcon(item.kind)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-heading font-semibold text-sm text-card-foreground truncate">{s.name}</p>
                            <span className="text-[10px] bg-muted border border-border text-muted-foreground px-1.5 py-0.5 rounded font-mono uppercase">
                              {item.kind}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground font-mono mt-1">
                            Статус: <span className="text-emerald-400">{s.status}</span>
                            {s.paidAmount ? ` • ${s.paidAmount} ₽` : ''}
                          </p>
                        </div>
                      </div>

                      <Link
                        href="/client/servers"
                        className="rounded-xl border border-border hover:bg-accent p-2 text-muted-foreground hover:text-foreground transition-all self-end sm:self-center"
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
          <div className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-xl backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="size-4 text-muted-foreground" />
                <h3 className="font-heading font-semibold text-sm text-card-foreground">Быстрое пополнение</h3>
              </div>
              <Link href="/client/billing" className="text-xs text-muted-foreground hover:text-foreground hover:underline font-mono">
                Все способы →
              </Link>
            </div>

            {/* Быстрые фикс-кнопки пополнения */}
            <div className="grid grid-cols-2 gap-2">
              {[100, 300, 500, 1000].map((amt) => (
                <Link
                  key={amt}
                  href={`/payments?amount=${amt}`}
                  className="flex items-center justify-center gap-1 py-2.5 px-3 rounded-xl bg-muted hover:bg-accent border border-border hover:border-border text-xs font-mono font-semibold text-foreground transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>+{amt} ₽</span>
                </Link>
              ))}
            </div>

            <div className="pt-2 border-t border-border space-y-2">
              <Link
                href="/client/billing"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-muted hover:bg-accent border border-border py-2.5 text-xs font-mono font-semibold text-muted-foreground hover:text-foreground transition-all"
              >
                <Plus className="size-3.5" />
                Произвольная сумма / промокод
              </Link>
              <p className="text-[11px] text-muted-foreground font-mono text-center">
                СБП без комиссии • МИР • USDT • YooMoney
              </p>
            </div>
          </div>

          {/* Инструменты безопасности и аккаунта */}
          <div className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-xl backdrop-blur-xl">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-muted-foreground" />
              <h3 className="font-heading font-semibold text-sm text-card-foreground">Безопасность и утилиты</h3>
            </div>

            <div className="space-y-2">
              {/* Сброс пароля Pterodactyl */}
              <button
                onClick={handleResetPterodactylPassword}
                disabled={resettingPassword}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-muted hover:bg-accent border border-border text-left transition-all disabled:opacity-50 cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="size-8 rounded-lg bg-muted border border-border flex items-center justify-center text-muted-foreground shrink-0">
                    <KeyRound className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-card-foreground truncate">Сбросить пароль панели</p>
                    <p className="text-[11px] text-muted-foreground truncate">Отправим новый пароль на email</p>
                  </div>
                </div>
                {resettingPassword ? (
                  <Loader2 className="size-4 animate-spin text-muted-foreground shrink-0" />
                ) : (
                  <ChevronRight className="size-4 text-muted-foreground shrink-0" />
                )}
              </button>

              {/* Вход в VMmanager */}
              <button
                onClick={handleOpenVdsPanel}
                disabled={openingVdsPanel}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-muted hover:bg-accent border border-border text-left transition-all disabled:opacity-50 cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="size-8 rounded-lg bg-muted border border-border flex items-center justify-center text-muted-foreground shrink-0">
                    <Monitor className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-card-foreground truncate">VMmanager Cloud</p>
                    <p className="text-[11px] text-muted-foreground truncate">Беспарольный вход через SSO</p>
                  </div>
                </div>
                {openingVdsPanel ? (
                  <Loader2 className="size-4 animate-spin text-muted-foreground shrink-0" />
                ) : (
                  <ExternalLink className="size-4 text-muted-foreground shrink-0" />
                )}
              </button>

              {/* Сообщество Discord */}
              <a
                href="https://discord.gg/ayero"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between p-3 rounded-xl bg-muted hover:bg-accent border border-border text-left transition-all"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="size-8 rounded-lg bg-muted border border-border flex items-center justify-center text-muted-foreground shrink-0">
                    <MessageSquare className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-card-foreground truncate">Сообщество Discord</p>
                    <p className="text-[11px] text-muted-foreground truncate">Поддержка, новости и комьюнити</p>
                  </div>
                </div>
                <ArrowUpRight className="size-4 text-muted-foreground shrink-0" />
              </a>
            </div>
          </div>

        </div>

      </div>

    </div>
  )
}
