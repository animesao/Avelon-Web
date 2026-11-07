"use client"

import Link from "next/link"
import { 
  Server, Plus, Wallet, ExternalLink, ChevronRight, Gauge, Layers, 
  Cpu, HardDrive, Zap, CreditCard, Banknote, KeyRound, Loader2, 
  Monitor, Globe, Box, X, ShieldCheck, Sparkles, Activity, Clock, 
  ArrowUpRight, RefreshCw, CheckCircle2, MessageSquare
} from "lucide-react"
import { User, ServerData, VdsServer, locationFlags } from "../types"
import { useState, useEffect } from "react"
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

const serverStatusConfig: Record<string, { label: string; badgeClass: string; dotClass: string; iconClass: string }> = {
  ACTIVE: {
    label: 'Онлайн',
    badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    dotClass: 'bg-emerald-400 animate-pulse',
    iconClass: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400',
  },
  OFF: {
    label: 'Выключен',
    badgeClass: 'bg-red-500/10 text-red-400 border border-red-500/20',
    dotClass: 'bg-red-400',
    iconClass: 'bg-red-500/10 border-red-500/25 text-red-400',
  },
  STOPPED: {
    label: 'Выключен',
    badgeClass: 'bg-red-500/10 text-red-400 border border-red-500/20',
    dotClass: 'bg-red-400',
    iconClass: 'bg-red-500/10 border-red-500/25 text-red-400',
  },
  INSTALLING: {
    label: 'Установка',
    badgeClass: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    dotClass: 'bg-amber-400 animate-pulse',
    iconClass: 'bg-amber-500/10 border-amber-500/25 text-amber-400',
  },
  SUSPENDED: {
    label: 'Отключен',
    badgeClass: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    dotClass: 'bg-amber-400',
    iconClass: 'bg-amber-500/10 border-amber-500/25 text-amber-400',
  },
  RESTARTING: {
    label: 'Перезагружается',
    badgeClass: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
    dotClass: 'bg-blue-400 animate-pulse',
    iconClass: 'bg-blue-500/10 border-blue-500/25 text-blue-400',
  },
  DELETED: {
    label: 'Удален',
    badgeClass: 'bg-muted text-muted-foreground border border-border/40',
    dotClass: 'bg-muted-foreground',
    iconClass: 'bg-muted/40 border-border/40 text-muted-foreground',
  },
}

const vdsStatusConfig: Record<string, { label: string; badgeClass: string; dotClass: string; iconClass: string }> = {
  running: {
    label: 'Работает',
    badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    dotClass: 'bg-emerald-400 animate-pulse',
    iconClass: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400',
  },
  active: {
    label: 'Активен',
    badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    dotClass: 'bg-emerald-400 animate-pulse',
    iconClass: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400',
  },
  stopped: {
    label: 'Остановлен',
    badgeClass: 'bg-red-500/10 text-red-400 border border-red-500/20',
    dotClass: 'bg-red-400',
    iconClass: 'bg-red-500/10 border-red-500/25 text-red-400',
  },
  suspended: {
    label: 'Приостановлен',
    badgeClass: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    dotClass: 'bg-amber-400',
    iconClass: 'bg-amber-500/10 border-amber-500/25 text-amber-400',
  },
  installing: {
    label: 'Установка',
    badgeClass: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
    dotClass: 'bg-blue-400 animate-pulse',
    iconClass: 'bg-blue-500/10 border-blue-500/25 text-blue-400',
  },
  creating: {
    label: 'Создание',
    badgeClass: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
    dotClass: 'bg-blue-400 animate-pulse',
    iconClass: 'bg-blue-500/10 border-blue-500/25 text-blue-400',
  },
  pending: {
    label: 'Ожидание',
    badgeClass: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    dotClass: 'bg-amber-400',
    iconClass: 'bg-amber-500/10 border-amber-500/25 text-amber-400',
  },
}

export function DashboardTab({ user, servers, vdsServers = [] }: DashboardTabProps) {
  const [otherServices, setOtherServices] = useState<{
    dedicated: OtherService[]
    domains: OtherService[]
    storageBoxes: OtherService[]
  }>({ dedicated: [], domains: [], storageBoxes: [] })
  
  const [activeBanner, setActiveBanner] = useState<any | null>(null)
  const [resettingPassword, setResettingPassword] = useState(false)
  const [openingVdsPanel, setOpeningVdsPanel] = useState(false)
  const [customTopupAmount, setCustomTopupAmount] = useState<string>("")

  useEffect(() => {
    loadOtherServices()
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

  const loadOtherServices = async () => {
    try {
      const r = await fetch('/api/user/services')
      if (r.ok) {
        const data = await r.json()
        setOtherServices({
          dedicated: data.dedicated || [],
          domains: data.domains || [],
          storageBoxes: data.storageBoxes || [],
        })
      }
    } catch (error) {
      console.error('[Dashboard Services]', error)
    }
  }

  const activeServers = servers.filter(s => s.status === 'ACTIVE').length
  const activeVdsServers = vdsServers.filter(s => s.status === 'ACTIVE' || s.status === 'running').length
  const activeDedicated = otherServices.dedicated.filter(s => s.status === 'ACTIVE').length
  const activeDomains = otherServices.domains.filter(s => s.status === 'ACTIVE').length
  const activeStorageBoxes = otherServices.storageBoxes.filter(s => s.status === 'ACTIVE').length
  
  const totalActiveServers = activeServers + activeVdsServers + activeDedicated + activeDomains + activeStorageBoxes
  const totalServers = servers.length + vdsServers.length + otherServices.dedicated.length + otherServices.domains.length + otherServices.storageBoxes.length

  const monthlySpend = servers.reduce((acc, s) => acc + s.plan.price, 0) + 
                       vdsServers.reduce((acc, s) => acc + (s.price || 0), 0) +
                       otherServices.dedicated.reduce((acc, s) => acc + (s.paidAmount || 0), 0) +
                       otherServices.domains.reduce((acc, s) => acc + (s.paidAmount || 0), 0) +
                       otherServices.storageBoxes.reduce((acc, s) => acc + (s.paidAmount || 0), 0)

  // Расчет примерного запаса дней работы при текущем балансе
  const daysRemaining = monthlySpend > 0 ? Math.floor(user.balance / (monthlySpend / 30)) : null

  const getGreeting = () => {
    const hours = new Date().getHours()
    if (hours >= 5 && hours < 12) return "Доброе утро"
    if (hours >= 12 && hours < 18) return "Добрый день"
    return "Добрый вечер"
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

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* Системное уведомление / Баннер */}
      {activeBanner && (
        <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-primary/5 backdrop-blur-xl p-4 flex items-center justify-between gap-4 shadow-lg shadow-primary/5">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex size-2.5 rounded-full bg-primary shrink-0 animate-pulse" />
            <div className="min-w-0 text-sm">
              <span className="font-heading font-semibold text-foreground mr-2">{activeBanner.title}:</span>
              <span className="text-muted-foreground">{activeBanner.message}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0 text-xs">
            {activeBanner.linkUrl && (
              <Link
                href={activeBanner.linkUrl}
                className="font-medium text-primary hover:underline flex items-center gap-1"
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
                className="size-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors cursor-pointer"
                title="Скрыть"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Hero Welcome Card - Modern Cyberpunk / SaaS Glassmorphism */}
      <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br from-card/90 via-card/50 to-accent/20 p-6 sm:p-8 backdrop-blur-2xl shadow-2xl">
        {/* Фоновые декоративные свечения */}
        <div className="pointer-events-none absolute -right-16 -top-16 size-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute right-1/3 -bottom-20 size-72 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium text-[11px]">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-ping" />
                Инфраструктура активна
              </span>
              <span>•</span>
              <span>{getGreeting()}</span>
            </div>

            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight flex items-center gap-2">
              {user.name || user.email.split('@')[0]}
              {user.role === 'ADMIN' && (
                <span className="text-xs px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-500 font-sans font-semibold">
                  Admin
                </span>
              )}
            </h1>

            <p className="text-sm text-muted-foreground max-w-xl">
              Управляйте игровыми серверами, VDS инстансами и тарифами в едином личном кабинете AyeroNode.
            </p>
          </div>

          {/* Быстрые действия в Hero */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link 
              href="/client/create"
              className="flex items-center gap-2 rounded-xl bg-foreground px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-background hover:opacity-90 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-md shadow-foreground/10"
            >
              <Zap className="size-4" />
              Создать сервер
            </Link>

            <Link 
              href="/client/billing"
              className="flex items-center gap-2 rounded-xl bg-accent/60 border border-border/80 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-foreground hover:bg-accent hover:border-foreground/30 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <CreditCard className="size-4 text-emerald-400" />
              Пополнить баланс
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Баланс счёта */}
        <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-card/60 backdrop-blur-xl p-5 hover:border-border transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Баланс счёта</span>
            <div className="size-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Wallet className="size-4.5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold tabular-nums text-foreground tracking-tight">
              {user.balance.toFixed(0)} <span className="text-base text-muted-foreground font-sans">₽</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground flex items-center gap-1.5">
              {daysRemaining !== null ? (
                <>
                  <Clock className="size-3 text-emerald-400" />
                  <span>Хватит примерно на <strong className="text-foreground">{daysRemaining} дн.</strong></span>
                </>
              ) : (
                <span>Нет активных списаний</span>
              )}
            </p>
          </div>
        </div>

        {/* Активные сервисы */}
        <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-card/60 backdrop-blur-xl p-5 hover:border-border transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Активные услуги</span>
            <div className="size-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <Layers className="size-4.5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold tabular-nums text-foreground tracking-tight">
              {totalActiveServers} <span className="text-sm font-sans text-muted-foreground">/ {totalServers} всего</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground flex items-center gap-1.5">
              <span className={`size-2 rounded-full ${totalActiveServers > 0 ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground'}`} />
              <span>{totalActiveServers > 0 ? "Работают стабильно" : "Нет активных серверов"}</span>
            </p>
          </div>
        </div>

        {/* Расход в месяц */}
        <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-card/60 backdrop-blur-xl p-5 hover:border-border transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Расход в месяц</span>
            <div className="size-9 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <Banknote className="size-4.5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold tabular-nums text-foreground tracking-tight">
              {monthlySpend} <span className="text-base text-muted-foreground font-sans">₽/мес</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Игровые: {servers.reduce((a, s) => a + s.plan.price, 0)}₽ • VDS: {vdsServers.reduce((a, s) => a + (s.price || 0), 0)}₽
            </p>
          </div>
        </div>

        {/* Быстрый доступ в панели */}
        <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-card/60 backdrop-blur-xl p-5 hover:border-border transition-all flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Панели управления</span>
            <div className="size-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <ExternalLink className="size-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <a
              href={process.env.NEXT_PUBLIC_PTERODACTYL_URL || 'https://panel.ayeronode.pw'}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center py-1.5 px-2.5 rounded-lg bg-accent/60 hover:bg-accent text-xs font-medium text-foreground transition-all hover:scale-[1.02]"
            >
              Pterodactyl ↗
            </a>
            <button
              onClick={handleOpenVdsPanel}
              disabled={openingVdsPanel}
              className="flex-1 text-center py-1.5 px-2.5 rounded-lg bg-accent/60 hover:bg-accent text-xs font-medium text-foreground transition-all hover:scale-[1.02] disabled:opacity-50 cursor-pointer"
            >
              {openingVdsPanel ? <Loader2 className="size-3.5 mx-auto animate-spin" /> : "VMmanager ↗"}
            </button>
          </div>
        </div>

      </div>

      {/* Main 2-Column Section: Left (Servers list) + Right (Quick Tools & Top-up) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Servers Preview (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="size-4.5 text-primary" />
              <h2 className="font-heading text-lg font-bold text-foreground">Мои серверы и инстансы</h2>
              <span className="px-2 py-0.5 rounded-full bg-accent text-[11px] font-semibold tabular-nums text-muted-foreground">
                {totalServers}
              </span>
            </div>
            {totalServers > 0 && (
              <Link
                href="/client/servers"
                className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
              >
                Все серверы <ChevronRight className="size-3.5" />
              </Link>
            )}
          </div>

          {totalServers === 0 ? (
            /* Empty State */
            <div className="rounded-2xl border border-dashed border-border/80 bg-card/30 p-8 text-center flex flex-col items-center justify-center">
              <div className="size-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-4">
                <Cpu className="size-8" />
              </div>
              <h3 className="font-heading font-semibold text-foreground text-base">У вас пока нет активных серверов</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                Разверните производительный игровой сервер с защитой от DDoS или масштабируемый VDS инстанс всего за пару кликов.
              </p>
              <Link
                href="/client/create"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-foreground px-5 py-2.5 text-xs font-semibold text-background hover:opacity-90 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-md"
              >
                <Plus className="size-4" />
                Создать первый сервер
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Список обычных серверов (Pterodactyl) */}
              {servers.slice(0, 4).map((server) => {
                const status = serverStatusConfig[server.status] || {
                  label: server.status || 'Ожидание',
                  badgeClass: 'bg-muted text-muted-foreground border border-border/40',
                  dotClass: 'bg-muted-foreground',
                  iconClass: 'bg-muted/40 border-border/40 text-muted-foreground',
                }
                return (
                  <div
                    key={server.id}
                    className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/50 hover:bg-card/80 hover:border-border transition-all p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${status.iconClass}`}>
                        <HardDrive className="size-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-heading font-semibold text-sm text-foreground truncate">{server.name}</p>
                          <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full ${status.badgeClass}`}>
                            <span className={`size-1.5 rounded-full ${status.dotClass}`} />
                            {status.label}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground/80">{server.plan.name}</span>
                          <span>•</span>
                          <span>{server.plan.price} ₽/мес</span>
                          {server.node && (
                            <>
                              <span>•</span>
                              <span>Нода {server.node.name}</span>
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
                          className="flex items-center gap-1.5 rounded-xl bg-accent/60 hover:bg-accent px-3 py-1.5 text-xs font-medium text-foreground transition-all hover:scale-[1.02]"
                        >
                          <span>Консоль</span>
                          <ExternalLink className="size-3 text-muted-foreground" />
                        </a>
                      )}
                      <Link
                        href="/client/servers"
                        className="rounded-xl border border-border/60 hover:bg-accent/60 p-2 text-muted-foreground hover:text-foreground transition-all"
                        title="Управление сервером"
                      >
                        <ChevronRight className="size-4" />
                      </Link>
                    </div>
                  </div>
                )
              })}

              {/* Список VDS серверов */}
              {vdsServers.slice(0, 3).map((vds) => {
                const status = vdsStatusConfig[vds.status?.toLowerCase() || ''] || {
                  label: vds.status || 'Неизвестно',
                  badgeClass: 'bg-muted text-muted-foreground border border-border/40',
                  dotClass: 'bg-muted-foreground',
                  iconClass: 'bg-muted/40 border-border/40 text-muted-foreground',
                }
                return (
                  <div
                    key={`vds-${vds.id}`}
                    className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card/50 hover:bg-card/80 hover:border-border transition-all p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${status.iconClass}`}>
                        <Monitor className="size-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-heading font-semibold text-sm text-foreground truncate">{vds.name}</p>
                          <span className="text-[10px] bg-blue-500/10 border border-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded font-bold">
                            VDS
                          </span>
                          <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full ${status.badgeClass}`}>
                            <span className={`size-1.5 rounded-full ${status.dotClass}`} />
                            {status.label}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground/80">{vds.planName || 'VDS'}</span>
                          <span>•</span>
                          <span>{vds.price || 0} ₽/мес</span>
                          {(vds as any).ip && (
                            <>
                              <span>•</span>
                              <span className="font-mono text-muted-foreground/90">{(vds as any).ip}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <button
                        onClick={handleOpenVdsPanel}
                        className="flex items-center gap-1.5 rounded-xl bg-accent/60 hover:bg-accent px-3 py-1.5 text-xs font-medium text-foreground transition-all hover:scale-[1.02] cursor-pointer"
                      >
                        <span>Панель</span>
                        <ExternalLink className="size-3 text-muted-foreground" />
                      </button>
                      <Link
                        href="/client/servers"
                        className="rounded-xl border border-border/60 hover:bg-accent/60 p-2 text-muted-foreground hover:text-foreground transition-all"
                        title="Управление VDS"
                      >
                        <ChevronRight className="size-4" />
                      </Link>
                    </div>
                  </div>
                )
              })}

              {totalServers > 4 && (
                <div className="text-center pt-2">
                  <Link
                    href="/client/servers"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground py-2 px-4 rounded-xl hover:bg-accent/40 transition-colors"
                  >
                    Показать все ({totalServers}) <ChevronRight className="size-3" />
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Quick Finance & Tools (1 col) */}
        <div className="space-y-5">
          
          {/* Quick Topup Widget */}
          <div className="rounded-2xl border border-border/70 bg-card/60 backdrop-blur-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="size-4 text-emerald-400" />
                <h3 className="font-heading font-semibold text-sm text-foreground">Быстрое пополнение</h3>
              </div>
              <Link href="/client/billing" className="text-xs text-primary hover:underline font-medium">
                Подробнее
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[100, 300, 500, 1000].map((amt) => (
                <Link
                  key={amt}
                  href={`/payments?amount=${amt}`}
                  className="flex items-center justify-center gap-1 py-2.5 px-3 rounded-xl bg-accent/40 hover:bg-accent border border-border/50 hover:border-emerald-500/30 text-xs font-semibold text-foreground transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>+{amt} ₽</span>
                </Link>
              ))}
            </div>

            <div className="pt-2 border-t border-border/40">
              <Link
                href="/client/billing"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 py-2.5 text-xs font-semibold text-emerald-400 transition-all hover:scale-[1.01]"
              >
                <Plus className="size-3.5" />
                Другая сумма или промокод
              </Link>
            </div>
          </div>

          {/* Quick Tools Card */}
          <div className="rounded-2xl border border-border/70 bg-card/60 backdrop-blur-xl p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-primary" />
              <h3 className="font-heading font-semibold text-sm text-foreground">Быстрые инструменты</h3>
            </div>

            <div className="space-y-2">
              {/* Сброс пароля Pterodactyl */}
              <button
                onClick={handleResetPterodactylPassword}
                disabled={resettingPassword}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-accent/30 hover:bg-accent/60 border border-border/40 text-left transition-all hover:scale-[1.01] disabled:opacity-50 cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                    <KeyRound className="size-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">Сбросить пароль панели</p>
                    <p className="text-[11px] text-muted-foreground">Отправим новый пароль на email</p>
                  </div>
                </div>
                {resettingPassword ? (
                  <Loader2 className="size-4 animate-spin text-muted-foreground" />
                ) : (
                  <ChevronRight className="size-4 text-muted-foreground" />
                )}
              </button>

              {/* Вход в VDS */}
              <button
                onClick={handleOpenVdsPanel}
                disabled={openingVdsPanel}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-accent/30 hover:bg-accent/60 border border-border/40 text-left transition-all hover:scale-[1.01] disabled:opacity-50 cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400">
                    <Monitor className="size-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">VMmanager VDS</p>
                    <p className="text-[11px] text-muted-foreground">Быстрый беспарольный SSO вход</p>
                  </div>
                </div>
                {openingVdsPanel ? (
                  <Loader2 className="size-4 animate-spin text-muted-foreground" />
                ) : (
                  <ExternalLink className="size-4 text-muted-foreground" />
                )}
              </button>

              {/* Сообщество Discord */}
              <a
                href="https://discord.gg/ayeronode"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between p-3 rounded-xl bg-accent/30 hover:bg-accent/60 border border-border/40 text-left transition-all hover:scale-[1.01]"
              >
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                    <MessageSquare className="size-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">Сообщество Discord</p>
                    <p className="text-[11px] text-muted-foreground">Помощь, новости и чат игроков</p>
                  </div>
                </div>
                <ArrowUpRight className="size-4 text-muted-foreground" />
              </a>
            </div>
          </div>

          {/* Другие услуги (Dedicated, Домены, StorageBox) */}
          {(otherServices.dedicated.length > 0 || otherServices.domains.length > 0 || otherServices.storageBoxes.length > 0) && (
            <div className="rounded-2xl border border-border/70 bg-card/60 backdrop-blur-xl p-5 space-y-3">
              <h3 className="font-heading font-semibold text-sm text-foreground">Дополнительные услуги</h3>
              <div className="space-y-2 text-xs">
                {otherServices.dedicated.map((s) => (
                  <div key={s.id} className="flex items-center justify-between p-2 rounded-lg bg-accent/20">
                    <span className="font-medium">{s.name}</span>
                    <span className="text-purple-400">Dedicated</span>
                  </div>
                ))}
                {otherServices.domains.map((s) => (
                  <div key={s.id} className="flex items-center justify-between p-2 rounded-lg bg-accent/20">
                    <span className="font-medium">{s.name}</span>
                    <span className="text-cyan-400">Домен</span>
                  </div>
                ))}
                {otherServices.storageBoxes.map((s) => (
                  <div key={s.id} className="flex items-center justify-between p-2 rounded-lg bg-accent/20">
                    <span className="font-medium">{s.name}</span>
                    <span className="text-amber-400">StorageBox</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  )
}
