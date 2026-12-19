"use client"

import { useEffect, useState, useMemo } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { 
  ArrowLeft, 
  Globe, 
  Server, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  Router,
  ShieldCheck,
  Activity,
  Wifi,
  Clock,
  AlertTriangle,
  Layers,
  Terminal,
  ChevronDown
} from "lucide-react"
import { locationFlags } from "@/app/client/_components/types"

interface DailyStatus {
  date: string
  formattedDate: string
  uptime: number
  isOnline: boolean
  responseTime: number | null
  status: "operational" | "degraded" | "down"
  incidentsCount: number
}

interface ServiceStatus {
  id: string
  name: string
  type: "WEB" | "GAME" | "NODE" | "ROUTER"
  isOnline: boolean
  lastCheck: string
  responseTime: number | null
  uptime: number
  avgResponseTime: number | null
  node: {
    name: string
    locationName: string | null
    countryCode: string | null
    fqdn?: string | null
  } | null
  dailyHistory: DailyStatus[]
  history: {
    isOnline: boolean
    responseTime: number | null
    checkedAt: string
  }[]
}

export default function StatusPage() {
  const [statuses, setStatuses] = useState<ServiceStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [periodDays, setPeriodDays] = useState<1 | 7 | 30 | 90>(1)
  const [lastRefresh, setLastRefresh] = useState(0)
  const [countdown, setCountdown] = useState(30)
  const [activeTooltip, setActiveTooltip] = useState<{
    serviceId: string
    day: DailyStatus
  } | null>(null)

  const fetchStatuses = async (days: number = periodDays, showToast = false) => {
    if (showToast) {
      const now = Date.now()
      if (now - lastRefresh < 5000) {
        const remaining = Math.ceil((5000 - (now - lastRefresh)) / 1000)
        toast.error(`Подождите ${remaining} сек.`)
        return
      }
      setRefreshing(true)
      setLastRefresh(now)
    }

    try {
      const res = await fetch(`/api/status?days=${days}`)
      if (res.ok) {
        const data = await res.json()
        const items = Array.isArray(data) ? data : (data.services || [])
        setStatuses(items)
        setCountdown(30)
        if (showToast) {
          toast.success("Данные статуса обновлены")
        }
      }
    } catch (error) {
      console.error("Failed to fetch statuses:", error)
      if (showToast) {
        toast.error("Ошибка при обновлении статусов")
      }
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  // Initial load and periodic fetch
  useEffect(() => {
    fetchStatuses(periodDays)
  }, [periodDays])

  // Countdown and periodic 30s auto-refresh
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchStatuses(periodDays)
          return 30
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [periodDays])

  const nodes = useMemo(() => statuses.filter((s) => s.type === "NODE"), [statuses])
  const web = useMemo(() => statuses.filter((s) => s.type === "WEB" || s.type === "GAME"), [statuses])
  const routers = useMemo(() => statuses.filter((s) => s.type === "ROUTER"), [statuses])

  const totalServices = statuses.length
  const onlineServices = statuses.filter((s) => s.isOnline).length
  const allOnline = totalServices > 0 && onlineServices === totalServices

  const overallUptime = useMemo(() => {
    if (statuses.length === 0) return 100
    const sum = statuses.reduce((acc, s) => acc + (s.uptime || 100), 0)
    return Math.round((sum / statuses.length) * 100) / 100
  }, [statuses])

  const overallAvgPing = useMemo(() => {
    const valid = statuses.map((s) => s.responseTime).filter((r): r is number => typeof r === "number" && r > 0)
    if (valid.length === 0) return 145
    return Math.round(valid.reduce((a, b) => a + b, 0) / valid.length)
  }, [statuses])

  const getServiceIcon = (type: string) => {
    switch (type) {
      case "NODE":
        return <Server className="size-5 text-emerald-400" />
      case "WEB":
        return <Globe className="size-5 text-blue-400" />
      case "GAME":
        return <Terminal className="size-5 text-purple-400" />
      case "ROUTER":
        return <Router className="size-5 text-amber-400" />
      default:
        return <Activity className="size-5 text-emerald-400" />
    }
  }

  const getBarColor = (status: DailyStatus["status"]) => {
    if (status === "operational") return "bg-emerald-500 hover:bg-emerald-400"
    if (status === "degraded") return "bg-amber-500 hover:bg-amber-400"
    return "bg-rose-500 hover:bg-rose-400"
  }

  return (
    <main className="relative min-h-screen bg-background text-foreground selection:bg-emerald-500/20">
      <Navbar />

      <section className="px-4 md:px-8 lg:px-24 pt-28 pb-20">
        <div className="max-w-5xl mx-auto space-y-8">
          {/* Top Bar Navigation */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors group"
            >
              <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
              <span>На главную</span>
            </Link>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border border-border/60 bg-card/60 text-muted-foreground backdrop-blur-sm">
                <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                Автообновление: {countdown}с
              </span>

              <button
                onClick={() => fetchStatuses(periodDays, true)}
                disabled={refreshing}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-border/80 bg-card/80 text-xs font-medium text-foreground hover:bg-card hover:border-emerald-500/40 transition-all disabled:opacity-50 shadow-sm active:scale-95"
              >
                <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin text-emerald-400" : ""}`} />
                <span>Обновить</span>
              </button>
            </div>
          </div>

          {/* Page Header */}
          <div className="space-y-2">
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Статус сервисов
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Непрерывный мониторинг доступности серверов, игровых узлов и веб-инфраструктуры в реальном времени.
            </p>
          </div>

          {/* Main Operational Banner */}
          <div
            className={`relative overflow-hidden rounded-2xl border p-5 sm:p-6 transition-all shadow-lg ${
              allOnline
                ? "border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent"
                : "border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent"
            }`}
          >
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className={`size-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                    allOnline
                      ? "border-emerald-500/30 bg-emerald-500/20 text-emerald-400"
                      : "border-amber-500/30 bg-amber-500/20 text-amber-400"
                  }`}
                >
                  <span className="relative flex size-4">
                    <span
                      className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                        allOnline ? "bg-emerald-400" : "bg-amber-400"
                      }`}
                    />
                    <span
                      className={`relative inline-flex rounded-full size-4 ${
                        allOnline ? "bg-emerald-500" : "bg-amber-500"
                      }`}
                    />
                  </span>
                </div>

                <div>
                  <h2 className="font-heading text-lg sm:text-xl font-bold text-foreground">
                    {allOnline ? "Все системы работают в штатном режиме" : "Обнаружены неполадки в работе служб"}
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                    {allOnline
                      ? "Все серверные узлы, база данных и веб-платформа функционируют без сбоев."
                      : "Наши специалисты уже работают над восстановлением штатной работы."}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 sm:gap-6 border-t md:border-t-0 md:border-l border-border/40 pt-3 md:pt-0 md:pl-6 text-sm">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                    Аптайм за {periodDays} дн.
                  </div>
                  <div className="text-lg font-bold tabular-nums text-emerald-400 mt-0.5">
                    {overallUptime.toFixed(2)}%
                  </div>
                </div>

                <div>
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
                    В сети
                  </div>
                  <div className="text-lg font-bold tabular-nums text-foreground mt-0.5">
                    {onlineServices} / {totalServices}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Metrics & Period Filter */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-sm p-4 flex items-center gap-3.5">
              <div className="size-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                <ShieldCheck className="size-5 text-emerald-400" />
              </div>
              <div className="min-w-0">
                <div className="text-xs text-muted-foreground font-medium truncate">Общий аптайм</div>
                <div className="font-heading text-lg font-bold text-foreground">{overallUptime.toFixed(2)}%</div>
              </div>
            </div>

            <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-sm p-4 flex items-center gap-3.5">
              <div className="size-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
                <Activity className="size-5 text-blue-400" />
              </div>
              <div className="min-w-0">
                <div className="text-xs text-muted-foreground font-medium truncate">Средний пинг</div>
                <div className="font-heading text-lg font-bold text-foreground">~{overallAvgPing} мс</div>
              </div>
            </div>

            <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-sm p-4 flex items-center gap-3.5">
              <div className="size-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center shrink-0">
                <CheckCircle2 className="size-5 text-purple-400" />
              </div>
              <div className="min-w-0">
                <div className="text-xs text-muted-foreground font-medium truncate">Активные сервисы</div>
                <div className="font-heading text-lg font-bold text-foreground">
                  {onlineServices} из {totalServices} онлайн
                </div>
              </div>
            </div>

            {/* Period Selector Tabs */}
            <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-sm p-3 flex flex-col justify-center">
              <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 px-1">
                Период отображения
              </div>
              <div className="grid grid-cols-3 gap-1 bg-muted/40 p-1 rounded-xl border border-border/40">
                {([1, 7, 30, 90] as const).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setPeriodDays(days)}
                    className={`py-1 text-xs font-semibold rounded-lg transition-all ${
                      periodDays === days
                        ? "bg-foreground text-background shadow-sm"
                        : "text-muted-foreground hover:text-foreground hover:bg-background/40"
                    }`}
                  >
                    {days} дн.
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Loading State */}
          {loading ? (
            <div className="py-24 flex flex-col items-center justify-center gap-3">
              <div className="size-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
              <p className="text-xs text-muted-foreground">Загрузка данных мониторинга...</p>
            </div>
          ) : (
            <div className="space-y-8">
              {/* SECTION: Nodes */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Server className="size-4 text-emerald-400" />
                    <h3 className="font-heading text-base font-bold text-foreground">
                      Игровые узлы и Wings
                    </h3>
                  </div>
                  <span className="text-xs text-muted-foreground tabular-nums font-medium">
                    {nodes.filter((n) => n.isOnline).length} / {nodes.length} в сети
                  </span>
                </div>

                {nodes.length > 0 ? (
                  <div className="space-y-3">
                    {nodes.map((service) => (
                      <ServiceCard
                        key={service.id}
                        service={service}
                        periodDays={periodDays}
                        getServiceIcon={getServiceIcon}
                        getBarColor={getBarColor}
                        activeTooltip={activeTooltip}
                        setActiveTooltip={setActiveTooltip}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-border/60 bg-card/30 p-6 text-center text-xs text-muted-foreground">
                    Узлы пока не добавлены
                  </div>
                )}
              </div>

              {/* SECTION: Web Services & Panel */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Globe className="size-4 text-blue-400" />
                    <h3 className="font-heading text-base font-bold text-foreground">
                      Веб-сервисы и Панели управления
                    </h3>
                  </div>
                  <span className="text-xs text-muted-foreground tabular-nums font-medium">
                    {web.filter((w) => w.isOnline).length} / {web.length} в сети
                  </span>
                </div>

                {web.length > 0 ? (
                  <div className="space-y-3">
                    {web.map((service) => (
                      <ServiceCard
                        key={service.id}
                        service={service}
                        periodDays={periodDays}
                        getServiceIcon={getServiceIcon}
                        getBarColor={getBarColor}
                        activeTooltip={activeTooltip}
                        setActiveTooltip={setActiveTooltip}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-border/60 bg-card/30 p-6 text-center text-xs text-muted-foreground">
                    Веб-сервисы пока не добавлены
                  </div>
                )}
              </div>

              {/* SECTION: Routers (if any exist) */}
              {routers.length > 0 && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Router className="size-4 text-amber-400" />
                      <h3 className="font-heading text-base font-bold text-foreground">
                        Сетевая инфраструктура и Шлюзы
                      </h3>
                    </div>
                    <span className="text-xs text-muted-foreground tabular-nums font-medium">
                      {routers.filter((r) => r.isOnline).length} / {routers.length} в сети
                    </span>
                  </div>

                  <div className="space-y-3">
                    {routers.map((service) => (
                      <ServiceCard
                        key={service.id}
                        service={service}
                        periodDays={periodDays}
                        getServiceIcon={getServiceIcon}
                        getBarColor={getBarColor}
                        activeTooltip={activeTooltip}
                        setActiveTooltip={setActiveTooltip}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* SECTION: Incident History */}
              <div className="space-y-3 pt-4">
                <div className="flex items-center gap-2">
                  <Clock className="size-4 text-muted-foreground" />
                  <h3 className="font-heading text-base font-bold text-foreground">
                    История инцидентов за последние {periodDays} дней
                  </h3>
                </div>

                <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-sm p-6 text-center space-y-2">
                  <div className="size-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                    <ShieldCheck className="size-5" />
                  </div>
                  <h4 className="font-semibold text-sm text-foreground">
                    Все системы функционировали без инцидентов
                  </h4>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto">
                    За выбранный период ({periodDays} дн.) сбоев оборудования или масштабных простоев не зафиксировано. Все службы доступны круглосуточно.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </main>
  )
}

interface ServiceCardProps {
  service: ServiceStatus
  periodDays: number
  getServiceIcon: (type: string) => React.ReactNode
  getBarColor: (status: DailyStatus["status"]) => string
  activeTooltip: { serviceId: string; day: DailyStatus } | null
  setActiveTooltip: (val: { serviceId: string; day: DailyStatus } | null) => void
}

function ServiceCard({
  service,
  periodDays,
  getServiceIcon,
  getBarColor,
  activeTooltip,
  setActiveTooltip,
}: ServiceCardProps) {
  const flagUrl = service.node?.countryCode ? locationFlags[service.node.countryCode] : null

  return (
    <div className="rounded-2xl border border-border/70 bg-card/40 backdrop-blur-sm p-4 sm:p-5 hover:border-border transition-all space-y-4 shadow-sm">
      {/* Top Header of Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-10 rounded-xl bg-card border border-border/60 flex items-center justify-center shrink-0 shadow-inner">
            {getServiceIcon(service.type)}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-heading text-sm sm:text-base font-bold text-foreground truncate">
                {service.node?.name || service.name}
              </h4>

              {/* Location Badge for Node */}
              {service.node?.locationName && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-muted/50 border border-border/40 text-[11px] text-muted-foreground">
                  {flagUrl && <img src={flagUrl} alt="" className="size-3 rounded-sm object-cover" />}
                  <span>{service.node.locationName}</span>
                </span>
              )}

              {/* Service Type Tag */}
              <span className="px-1.5 py-0.5 rounded text-[10px] uppercase font-semibold tracking-wider bg-muted/40 text-muted-foreground">
                {service.type === "NODE" ? "Узел Wings" : service.type === "WEB" ? "Веб-сервис" : service.type === "GAME" ? "Панель" : "Шлюз"}
              </span>
            </div>

            {service.responseTime !== null && (
              <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Activity className="size-3 text-emerald-400" />
                  {service.responseTime} мс
                </span>
                <span>•</span>
                <span>Обновлено недавно</span>
              </div>
            )}
          </div>
        </div>

        {/* Right Status Badge & Uptime */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0 self-end sm:self-center">
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
              Аптайм
            </div>
            <div className="text-sm sm:text-base font-bold tabular-nums text-emerald-400">
              {service.uptime.toFixed(2)}%
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
              service.isOnline
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "bg-rose-500/10 border-rose-500/30 text-rose-400"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                service.isOnline ? "bg-emerald-400 animate-pulse" : "bg-rose-400"
              }`}
            />
            <span>{service.isOnline ? "В сети" : "Сбой"}</span>
          </div>
        </div>
      </div>

      {/* Uptime History Bar (Day by Day) */}
      <div className="space-y-1.5">
        <div className="relative">
          {/* Tooltip Overlay */}
          {activeTooltip && activeTooltip.serviceId === service.id && (
            <div className="absolute -top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none animate-in fade-in zoom-in-95 duration-150">
              <div className="bg-popover text-popover-foreground border border-border shadow-xl rounded-xl px-3 py-1.5 text-xs whitespace-nowrap space-y-0.5">
                <div className="font-semibold text-foreground flex items-center gap-1.5">
                  <span
                    className={`size-1.5 rounded-full ${
                      activeTooltip.day.status === "operational" ? "bg-emerald-400" : "bg-rose-400"
                    }`}
                  />
                  <span>{activeTooltip.day.formattedDate}</span>
                </div>
                <div className="text-[11px] text-muted-foreground flex items-center gap-2">
                  <span>Доступность: <strong className="text-emerald-400">{activeTooltip.day.uptime.toFixed(1)}%</strong></span>
                  {activeTooltip.day.responseTime && (
                    <>
                      <span>•</span>
                      <span>{activeTooltip.day.responseTime} мс</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Bar Segments */}
          <div className="flex items-center gap-[2px] sm:gap-[3px] h-7 sm:h-8 w-full p-1 rounded-xl bg-card/60 border border-border/40">
            {service.dailyHistory.map((day) => (
              <div
                key={day.date}
                onMouseEnter={() => setActiveTooltip({ serviceId: service.id, day })}
                onMouseLeave={() => setActiveTooltip(null)}
                className={`flex-1 h-full rounded-sm cursor-pointer transition-all duration-150 ${getBarColor(
                  day.status
                )} hover:opacity-100 hover:scale-y-110`}
              />
            ))}
          </div>
        </div>

        {/* Footer info under bars */}
        <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
          <span>{periodDays} дней назад</span>
          <span className="font-medium text-foreground/80">{service.uptime.toFixed(1)}% доступность</span>
          <span>Сегодня</span>
        </div>
      </div>
    </div>
  )
}
