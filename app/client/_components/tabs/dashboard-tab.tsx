"use client"

import Link from "next/link"
import { 
  Server, Plus, Wallet, ExternalLink, ChevronRight, Gauge, Layers, 
  Cpu, HardDrive, Zap, CreditCard, Banknote, KeyRound, Loader2, 
  Monitor, Globe, Box, X, ShieldCheck, Activity, Clock, 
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
    iconClass: 'bg-white/[0.03] border-white/[0.08] text-emerald-400',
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
    badgeClass: 'bg-white/[0.04] text-zinc-300 border border-white/[0.08]',
    dotClass: 'bg-zinc-300 animate-pulse',
    iconClass: 'bg-white/[0.03] border-white/[0.08] text-zinc-300',
  },
  SUSPENDED: {
    label: 'Отключен',
    badgeClass: 'bg-white/[0.03] text-zinc-400 border border-white/[0.08]',
    dotClass: 'bg-zinc-500',
    iconClass: 'bg-white/[0.03] border-white/[0.08] text-zinc-400',
  },
  RESTARTING: {
    label: 'Перезагрузка',
    badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    dotClass: 'bg-emerald-400 animate-pulse',
    iconClass: 'bg-white/[0.03] border-white/[0.08] text-emerald-400',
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
    badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    dotClass: 'bg-emerald-400 animate-pulse',
    iconClass: 'bg-white/[0.03] border-white/[0.08] text-emerald-400',
  },
  active: {
    label: 'Активен',
    badgeClass: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    dotClass: 'bg-emerald-400 animate-pulse',
    iconClass: 'bg-white/[0.03] border-white/[0.08] text-emerald-400',
  },
  stopped: {
    label: 'Остановлен',
    badgeClass: 'bg-white/[0.03] text-zinc-400 border border-white/[0.08]',
    dotClass: 'bg-zinc-500',
    iconClass: 'bg-white/[0.03] border-white/[0.08] text-zinc-400',
  },
  suspended: {
    label: 'Приостановлен',
    badgeClass: 'bg-white/[0.03] text-zinc-400 border border-white/[0.08]',
    dotClass: 'bg-zinc-500',
    iconClass: 'bg-white/[0.03] border-white/[0.08] text-zinc-400',
  },
  installing: {
    label: 'Установка',
    badgeClass: 'bg-white/[0.04] text-zinc-300 border border-white/[0.08]',
    dotClass: 'bg-zinc-300 animate-pulse',
    iconClass: 'bg-white/[0.03] border-white/[0.08] text-zinc-300',
  },
  creating: {
    label: 'Создание',
    badgeClass: 'bg-white/[0.04] text-zinc-300 border border-white/[0.08]',
    dotClass: 'bg-zinc-300 animate-pulse',
    iconClass: 'bg-white/[0.03] border-white/[0.08] text-zinc-300',
  },
  pending: {
    label: 'Ожидание',
    badgeClass: 'bg-white/[0.03] text-zinc-400 border border-white/[0.08]',
    dotClass: 'bg-zinc-500',
    iconClass: 'bg-white/[0.03] border-white/[0.08] text-zinc-400',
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

  const totalServers = servers.length + vdsServers.length
  const totalActiveServers = 
    servers.filter(s => s.status === 'ACTIVE').length + 
    vdsServers.filter(s => s.status?.toLowerCase() === 'running' || s.status?.toLowerCase() === 'active').length

  const monthlySpend = 
    servers.reduce((acc, s) => acc + (s.plan.price || 0), 0) + 
    vdsServers.reduce((acc, s) => acc + (s.price || 0), 0)

  const dailySpend = monthlySpend > 0 ? (monthlySpend / 30) : 0
  const daysRemaining = monthlySpend > 0 ? Math.floor(user.balance / dailySpend) : null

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

      {/* Hero Welcome Card - глубокий темный тон без цветных пятен */}
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#07090e]/95 p-6 sm:p-8 backdrop-blur-2xl shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium text-[11px]">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Инфраструктура активна
              </span>
              <span>•</span>
              <span>{getGreeting()}</span>
            </div>

            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
              {user.name || user.email.split('@')[0]}
              {user.role === 'ADMIN' && (
                <span className="text-xs px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.1] text-zinc-300 font-mono">
                  Admin
                </span>
              )}
            </h1>

            <p className="text-sm text-zinc-400 max-w-xl">
              Управляйте игровыми серверами, VDS инстансами и тарифами в едином личном кабинете AyeroNode.
            </p>
          </div>

          {/* Быстрые действия в Hero */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link 
              href="/client/create"
              className="flex items-center gap-2 rounded-xl bg-white px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-black hover:bg-zinc-200 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-md"
            >
              <Zap className="size-4" />
              Создать сервер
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

      {/* KPI Cards Grid - монохромные темные карточки */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Баланс счёта */}
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07090e]/90 p-5 hover:border-white/20 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-zinc-400">Баланс счёта</span>
            <div className="size-9 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-300">
              <Wallet className="size-4.5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold tabular-nums text-white tracking-tight">
              {user.balance.toFixed(0)} <span className="text-base text-zinc-500 font-mono">₽</span>
            </div>
            <p className="mt-1 text-xs text-zinc-400 flex items-center gap-1.5 font-mono">
              {daysRemaining !== null ? (
                <>
                  <Clock className="size-3 text-zinc-400" />
                  <span>Хватит на <strong className="text-white">{daysRemaining} дн.</strong></span>
                </>
              ) : (
                <span>Нет активных списаний</span>
              )}
            </p>
          </div>
        </div>

        {/* Активные сервисы */}
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07090e]/90 p-5 hover:border-white/20 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-zinc-400">Активные услуги</span>
            <div className="size-9 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-300">
              <Layers className="size-4.5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold tabular-nums text-white tracking-tight">
              {totalActiveServers} <span className="text-sm font-mono text-zinc-500">/ {totalServers} всего</span>
            </div>
            <p className="mt-1 text-xs text-zinc-400 flex items-center gap-1.5 font-mono">
              <span className={`size-1.5 rounded-full ${totalActiveServers > 0 ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-600'}`} />
              <span>{totalActiveServers > 0 ? "Работают стабильно" : "Нет активных серверов"}</span>
            </p>
          </div>
        </div>

        {/* Расход в месяц */}
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07090e]/90 p-5 hover:border-white/20 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-zinc-400">Расход в месяц</span>
            <div className="size-9 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-300">
              <Banknote className="size-4.5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold tabular-nums text-white tracking-tight">
              {monthlySpend} <span className="text-base text-zinc-500 font-mono">₽/мес</span>
            </div>
            <p className="mt-1 text-xs text-zinc-500 font-mono truncate">
              Game: {servers.reduce((a, s) => a + s.plan.price, 0)}₽ • VDS: {vdsServers.reduce((a, s) => a + (s.price || 0), 0)}₽
            </p>
          </div>
        </div>

        {/* Быстрый доступ в панели */}
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#07090e]/90 p-5 hover:border-white/20 transition-all flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-zinc-400">Панели управления</span>
            <div className="size-9 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-300">
              <ExternalLink className="size-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <a
              href={process.env.NEXT_PUBLIC_PTERODACTYL_URL || 'https://panel.ayeronode.pw'}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center py-1.5 px-2.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] text-xs font-mono text-zinc-300 hover:text-white transition-all"
            >
              Pterodactyl ↗
            </a>
            <button
              onClick={handleOpenVdsPanel}
              disabled={openingVdsPanel}
              className="flex-1 text-center py-1.5 px-2.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] text-xs font-mono text-zinc-300 hover:text-white transition-all disabled:opacity-50 cursor-pointer"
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
              <Server className="size-4.5 text-zinc-400" />
              <h2 className="font-heading text-lg font-bold text-white">Мои серверы и инстансы</h2>
              <span className="px-2 py-0.5 rounded-full bg-white/[0.04] text-[11px] font-mono text-zinc-400 border border-white/[0.08]">
                {totalServers}
              </span>
            </div>
            {totalServers > 0 && (
              <Link
                href="/client/servers"
                className="text-xs font-medium text-zinc-400 hover:text-white hover:underline flex items-center gap-1"
              >
                Все серверы <ChevronRight className="size-3.5" />
              </Link>
            )}
          </div>

          {totalServers === 0 ? (
            /* Empty State */
            <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#07090e]/60 p-8 text-center flex flex-col items-center justify-center">
              <div className="size-14 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-400 mb-4">
                <Cpu className="size-7" />
              </div>
              <h3 className="font-heading font-semibold text-white text-base">У вас пока нет активных серверов</h3>
              <p className="text-xs text-zinc-400 mt-1 max-w-sm">
                Разверните производительный игровой сервер с защитой от DDoS или масштабируемый VDS инстанс всего за пару кликов.
              </p>
              <Link
                href="/client/create"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-black hover:bg-zinc-200 transition-all shadow-md"
              >
                <Plus className="size-4" />
                Создать первый сервер
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Список серверов Pterodactyl */}
              {servers.slice(0, 4).map((server) => {
                const status = serverStatusConfig[server.status] || {
                  label: server.status || 'Ожидание',
                  badgeClass: 'bg-white/[0.03] text-zinc-400 border border-white/[0.08]',
                  dotClass: 'bg-zinc-500',
                  iconClass: 'bg-white/[0.03] border-white/[0.08] text-zinc-400',
                }
                return (
                  <div
                    key={server.id}
                    className="group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#05070c] hover:bg-[#080a10] hover:border-white/15 transition-all p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${status.iconClass}`}>
                        <HardDrive className="size-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-heading font-semibold text-sm text-white truncate">{server.name}</p>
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
              })}

              {/* Список VDS серверов */}
              {vdsServers.slice(0, 3).map((vds) => {
                const status = vdsStatusConfig[vds.status?.toLowerCase() || ''] || {
                  label: vds.status || 'Неизвестно',
                  badgeClass: 'bg-white/[0.03] text-zinc-400 border border-white/[0.08]',
                  dotClass: 'bg-zinc-500',
                  iconClass: 'bg-white/[0.03] border-white/[0.08] text-zinc-400',
                }
                return (
                  <div
                    key={`vds-${vds.id}`}
                    className="group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#05070c] hover:bg-[#080a10] hover:border-white/15 transition-all p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${status.iconClass}`}>
                        <Monitor className="size-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-heading font-semibold text-sm text-white truncate">{vds.name}</p>
                          <span className="text-[10px] bg-white/[0.05] border border-white/[0.1] text-zinc-300 px-1.5 py-0.5 rounded font-mono font-bold">
                            VDS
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
              })}

              {totalServers > 4 && (
                <div className="text-center pt-2">
                  <Link
                    href="/client/servers"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white py-2 px-4 rounded-xl hover:bg-white/[0.04] transition-colors"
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
          <div className="rounded-2xl border border-white/[0.08] bg-[#07090e]/95 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="size-4 text-zinc-400" />
                <h3 className="font-heading font-semibold text-sm text-white">Быстрое пополнение</h3>
              </div>
              <Link href="/client/billing" className="text-xs text-zinc-400 hover:text-white hover:underline font-mono">
                Подробнее
              </Link>
            </div>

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

            <div className="pt-2 border-t border-white/[0.06]">
              <Link
                href="/client/billing"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] py-2.5 text-xs font-mono font-semibold text-zinc-300 hover:text-white transition-all"
              >
                <Plus className="size-3.5" />
                Другая сумма или промокод
              </Link>
            </div>
          </div>

          {/* Quick Tools Card */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#07090e]/95 p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <KeyRound className="size-4 text-zinc-400" />
              <h3 className="font-heading font-semibold text-sm text-white">Быстрые инструменты</h3>
            </div>

            <div className="space-y-2">
              {/* Сброс пароля Pterodactyl */}
              <button
                onClick={handleResetPterodactylPassword}
                disabled={resettingPassword}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.06] text-left transition-all disabled:opacity-50 cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-300">
                    <KeyRound className="size-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white">Сбросить пароль панели</p>
                    <p className="text-[11px] text-zinc-500">Отправим новый пароль на email</p>
                  </div>
                </div>
                {resettingPassword ? (
                  <Loader2 className="size-4 animate-spin text-zinc-500" />
                ) : (
                  <ChevronRight className="size-4 text-zinc-500" />
                )}
              </button>

              {/* Вход в VDS */}
              <button
                onClick={handleOpenVdsPanel}
                disabled={openingVdsPanel}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.06] text-left transition-all disabled:opacity-50 cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-300">
                    <Monitor className="size-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white">VMmanager VDS</p>
                    <p className="text-[11px] text-zinc-500">Беспарольный вход через SSO</p>
                  </div>
                </div>
                {openingVdsPanel ? (
                  <Loader2 className="size-4 animate-spin text-zinc-500" />
                ) : (
                  <ExternalLink className="size-4 text-zinc-500" />
                )}
              </button>

              {/* Сообщество Discord */}
              <a
                href="https://discord.gg/ayero"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.06] text-left transition-all"
              >
                <div className="flex items-center gap-2.5">
                  <div className="size-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-zinc-300">
                    <MessageSquare className="size-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white">Сообщество Discord</p>
                    <p className="text-[11px] text-zinc-500">Помощь, новости и чат игроков</p>
                  </div>
                </div>
                <ArrowUpRight className="size-4 text-zinc-500" />
              </a>
            </div>
          </div>

          {/* Дополнительные услуги */}
          {(otherServices.dedicated.length > 0 || otherServices.domains.length > 0 || otherServices.storageBoxes.length > 0) && (
            <div className="rounded-2xl border border-white/[0.08] bg-[#07090e]/95 p-5 space-y-3">
              <h3 className="font-heading font-semibold text-sm text-white">Дополнительные услуги</h3>
              <div className="space-y-2 text-xs">
                {otherServices.dedicated.map((s) => (
                  <div key={s.id} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                    <span className="font-medium text-zinc-200">{s.name}</span>
                    <span className="text-zinc-400 font-mono">Dedicated</span>
                  </div>
                ))}
                {otherServices.domains.map((s) => (
                  <div key={s.id} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                    <span className="font-medium text-zinc-200">{s.name}</span>
                    <span className="text-zinc-400 font-mono">Домен</span>
                  </div>
                ))}
                {otherServices.storageBoxes.map((s) => (
                  <div key={s.id} className="flex items-center justify-between p-2 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                    <span className="font-medium text-zinc-200">{s.name}</span>
                    <span className="text-zinc-400 font-mono">StorageBox</span>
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
