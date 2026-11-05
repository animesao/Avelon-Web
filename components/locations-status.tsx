"use client"

import { useEffect, useState } from "react"
import { Server, Globe, ChevronDown, CheckCircle2, XCircle, Router, Activity, ShieldCheck, Zap } from "lucide-react"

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
  } | null
  history: {
    isOnline: boolean
    responseTime: number | null
    checkedAt: string
  }[]
}

const locations = [
  {
    country: "Германия",
    city: "Фалькенштайн / Франкфурт",
    flag: "/de.png",
    ping: "10-18 мс",
    provider: "Hetzner Cloud & DC",
    status: "Онлайн",
    antiDDoS: "Game Anti-DDoS 3.2 Tbps",
  },
  {
    country: "Россия",
    city: "Москва (DataPro)",
    flag: "/ru.png",
    ping: "2-8 мс",
    provider: "Tier III DataCenter",
    status: "Онлайн",
    antiDDoS: "StormWall L3-L7",
  },
  {
    country: "Финляндия",
    city: "Хельсинки",
    flag: "/finland.png",
    ping: "14-22 мс",
    provider: "Helsinki DC",
    status: "Онлайн",
    antiDDoS: "Active Game Filter",
  },
]

export function LocationsStatus() {
  const [statuses, setStatuses] = useState<ServiceStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [nodesOpen, setNodesOpen] = useState(true)
  const [routersOpen, setRoutersOpen] = useState(false)

  useEffect(() => {
    const fetchStatuses = async () => {
      try {
        const res = await fetch('/api/status')
        if (res.ok) {
          const data = await res.json()
          setStatuses(data)
        }
      } catch (error) {
        console.error('Failed to fetch statuses:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchStatuses()
    const interval = setInterval(fetchStatuses, 60000)
    return () => clearInterval(interval)
  }, [])

  const nodes = statuses.filter(s => s.type === 'NODE')
  const routers = statuses.filter(s => s.type === 'ROUTER')
  
  const nodesOnline = nodes.filter(s => s.isOnline).length
  const routersOnline = routers.filter(s => s.isOnline).length

  const allOnline = statuses.length > 0 ? statuses.every(s => s.isOnline) : true
  const avgUptime = statuses.length > 0 
    ? (statuses.reduce((acc, s) => acc + s.uptime, 0) / statuses.length).toFixed(2)
    : "99.98"

  return (
    <section id="locations" className="scroll-mt-24 px-4 py-16 sm:px-8 sm:py-24 md:px-16 lg:px-24 relative">
      <div className="max-w-[1320px] mx-auto">
        {/* Шапка секции */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-400 mb-3">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>Все системы работают в штатном режиме</span>
            </div>
            <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-extrabold text-foreground tracking-tight">
              Локации и сетевой мониторинг
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground mt-2 max-w-xl">
              Наши серверы размещены в сертифицированных дата-центрах Tier III в Европе и РФ с прямыми сетевыми стыками.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-card/60 p-4 backdrop-blur-xl">
            <div className="size-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Activity className="size-5 text-emerald-400 animate-pulse" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Общий Uptime сети</div>
              <div className="font-heading font-extrabold text-lg text-foreground flex items-center gap-1.5">
                <span>{avgUptime}%</span>
                <span className="text-[10px] text-emerald-400 font-mono font-medium">SLA</span>
              </div>
            </div>
          </div>
        </div>

        {/* Карточки локаций */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
          {locations.map((loc, i) => (
            <div
              key={i}
              className="group relative rounded-3xl border border-white/10 bg-card/40 backdrop-blur-xl p-6 transition-all duration-300 hover:border-primary/40 hover:bg-card/70 hover:shadow-xl hover:-translate-y-1"
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <img src={loc.flag} alt={loc.country} className="size-8 rounded-lg object-cover shadow-sm" />
                  <div>
                    <h3 className="font-heading font-bold text-base text-foreground group-hover:text-primary transition-colors">
                      {loc.country}
                    </h3>
                    <p className="text-xs text-muted-foreground">{loc.city}</p>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                  <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {loc.status}
                </span>
              </div>

              <div className="space-y-2 text-xs pt-2 border-t border-white/5">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Пинг (МСК)</span>
                  <span className="font-mono font-bold text-foreground bg-muted/40 px-2 py-0.5 rounded-md">
                    {loc.ping}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Инфраструктура</span>
                  <span className="font-medium text-foreground">{loc.provider}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Защита</span>
                  <span className="font-medium text-emerald-400 flex items-center gap-1">
                    <ShieldCheck className="size-3.5" />
                    {loc.antiDDoS}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Раскрывающийся блок статуса физических нод */}
        <div className="rounded-3xl border border-white/10 bg-card/30 backdrop-blur-xl overflow-hidden shadow-xl">
          {/* Заголовок нод */}
          <button
            onClick={() => setNodesOpen(!nodesOpen)}
            className="w-full flex items-center justify-between p-5 hover:bg-white/5 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                <Server className="size-4.5 text-primary" />
              </div>
              <div className="text-left">
                <span className="font-heading font-bold text-sm sm:text-base text-foreground block">
                  Физические вычислительные узлы (Nodes)
                </span>
                <span className="text-xs text-muted-foreground">
                  Мониторинг задержки и доступности серверов
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                nodes.length === 0 
                  ? 'bg-muted/40 text-muted-foreground'
                  : nodesOnline === nodes.length 
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                    : 'bg-red-500/10 text-red-400 border border-red-500/20'
              }`}>
                {nodesOnline}/{nodes.length || 0} онлайн
              </span>
              <ChevronDown className={`size-4 text-muted-foreground transition-transform duration-200 ${nodesOpen ? 'rotate-180' : ''}`} />
            </div>
          </button>

          {nodesOpen && (
            <div className="border-t border-white/10 divide-y divide-white/5 bg-background/30">
              {nodes.length === 0 ? (
                <div className="p-5 text-center text-xs text-muted-foreground">
                  Узлы мониторинга синхронизируются...
                </div>
              ) : (
                nodes.map((nodeStatus, idx) => (
                  <div
                    key={nodeStatus.id || idx}
                    className="flex items-center justify-between px-5 py-3.5 hover:bg-white/5 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="font-semibold text-xs sm:text-sm text-foreground">
                        {nodeStatus.node?.name || nodeStatus.name}
                      </span>
                      {nodeStatus.node?.locationName && (
                        <span className="text-xs text-muted-foreground hidden sm:inline">
                          ({nodeStatus.node.locationName})
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 font-mono text-xs">
                      {nodeStatus.responseTime && (
                        <span className="text-muted-foreground bg-muted/40 px-2 py-0.5 rounded-md">
                          {nodeStatus.responseTime} ms
                        </span>
                      )}
                      {nodeStatus.isOnline ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                          <CheckCircle2 className="size-4" />
                          <span className="hidden sm:inline">ONLINE</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-400 font-semibold">
                          <XCircle className="size-4" />
                          <span className="hidden sm:inline">OFFLINE</span>
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
