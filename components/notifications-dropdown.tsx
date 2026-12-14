"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  Wrench,
  X,
  ExternalLink,
  CheckCheck,
} from "lucide-react"

export interface SystemNotification {
  id: string
  title: string
  message: string
  type: "INFO" | "WARNING" | "SUCCESS" | "ERROR" | "MAINTENANCE"
  showOnHome: boolean
  showOnClient: boolean
  showOnAdmin: boolean
  linkText?: string | null
  linkUrl?: string | null
  dismissible: boolean
  isActive: boolean
  startsAt: string
  expiresAt?: string | null
  createdAt: string
  priority?: number
}

const typeStyles = {
  INFO: {
    icon: Info,
    color: "text-blue-400 bg-blue-500/10 border-blue-500/20",
    badge: "Инфо",
  },
  SUCCESS: {
    icon: CheckCircle2,
    color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    badge: "Успех",
  },
  WARNING: {
    icon: AlertTriangle,
    color: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    badge: "Внимание",
  },
  ERROR: {
    icon: AlertCircle,
    color: "text-red-400 bg-red-500/10 border-red-500/20",
    badge: "Срочно",
  },
  MAINTENANCE: {
    icon: Wrench,
    color: "text-purple-400 bg-purple-500/10 border-purple-500/20",
    badge: "Работы",
  },
}

export function NotificationsDropdown() {
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<SystemNotification[]>([])
  const [readIds, setReadIds] = useState<string[]>([])
  const [dismissedIds, setDismissedIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Читаем прочитанные и скрытые ID из localStorage
    try {
      const storedRead = localStorage.getItem("ayeronode_read_notifications")
      if (storedRead) {
        setReadIds(JSON.parse(storedRead))
      }
      const storedDismissed = localStorage.getItem("ayeronode_dismissed_notifications")
      if (storedDismissed) {
        setDismissedIds(JSON.parse(storedDismissed))
      }
    } catch {}

    loadNotifications(true)

    // Периодический тихий опрос раз в 45 сек (без переключения loading, чтобы не моргало)
    const interval = setInterval(() => loadNotifications(false), 45000)
    return () => clearInterval(interval)
  }, [])

  // Закрытие по клику вне компонента
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside)
    }
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [open])

  const loadNotifications = async (isFirst = false) => {
    try {
      const res = await fetch("/api/notifications")
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data)) {
          setNotifications(data)
        }
      }
    } catch (error) {
      console.error("[Notifications] Load error:", error)
    } finally {
      if (isFirst) {
        setLoading(false)
      }
    }
  }

  // Фильтруем скрытые пользователем уведомления
  const visibleNotifications = notifications.filter((n) => !dismissedIds.includes(n.id))
  const unreadNotifications = visibleNotifications.filter((n) => !readIds.includes(n.id))
  const unreadCount = unreadNotifications.length

  // Проверяем наличие критических ошибок среди непрочитанных
  const hasCritical = unreadNotifications.some((n) => n.type === "ERROR")
  const hasWarning = unreadNotifications.some((n) => n.type === "WARNING")

  const markAsRead = (id: string) => {
    const next = Array.from(new Set([...readIds, id]))
    setReadIds(next)
    try {
      localStorage.setItem("ayeronode_read_notifications", JSON.stringify(next))
    } catch {}
  }

  const dismissNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const nextRead = Array.from(new Set([...readIds, id]))
    const nextDismissed = Array.from(new Set([...dismissedIds, id]))
    setReadIds(nextRead)
    setDismissedIds(nextDismissed)
    try {
      localStorage.setItem("ayeronode_read_notifications", JSON.stringify(nextRead))
      localStorage.setItem("ayeronode_dismissed_notifications", JSON.stringify(nextDismissed))
    } catch {}
  }

  const markAllAsRead = () => {
    const allIds = visibleNotifications.map((n) => n.id)
    const next = Array.from(new Set([...readIds, ...allIds]))
    setReadIds(next)
    try {
      localStorage.setItem("ayeronode_read_notifications", JSON.stringify(next))
    } catch {}
  }

  return (
    <div className="relative" ref={containerRef}>
      {/* Кнопка колокольчика */}
      <button
        onClick={() => setOpen(!open)}
        className="relative size-8 sm:size-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-all cursor-pointer shrink-0"
        title="Уведомления"
        aria-label="Уведомления"
      >
        <Bell className="size-4" />
        {/* Статичный четкий бейдж без моргания / ping-анимации */}
        {unreadCount > 0 && (
          <span
            className={`absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full text-card-foreground font-mono text-[9px] font-bold flex items-center justify-center ring-2 ring-[#07090e] shadow-sm transition-all duration-200 ${
              hasCritical
                ? "bg-red-500"
                : hasWarning
                ? "bg-amber-500"
                : "bg-emerald-500"
            }`}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Выпадающее окно уведомлений */}
      {open && (
        <div className="absolute right-0 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 mt-3 w-80 sm:w-96 rounded-3xl border border-border bg-card backdrop-blur-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          {/* Шапка дропдауна */}
          <div className="p-3.5 border-b border-border flex items-center justify-between bg-muted">
            <div className="flex items-center gap-2">
              <span className="font-heading font-semibold text-sm text-card-foreground">Уведомления</span>
              {unreadCount > 0 ? (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold font-mono border ${
                    hasCritical
                      ? "bg-red-500/10 text-red-400 border-red-500/20"
                      : hasWarning
                      ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                      : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                  }`}
                >
                  {unreadCount} новых
                </span>
              ) : (
                <span className="text-[11px] text-muted-foreground font-mono">Все прочитаны</span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors cursor-pointer font-mono"
                title="Отметить все прочитанными"
              >
                <CheckCheck className="size-3.5" />
                <span>Прочитать все</span>
              </button>
            )}
          </div>

          {/* Список уведомлений */}
          <div className="max-h-96 overflow-y-auto p-2 space-y-1.5 [scrollbar-width:thin]">
            {loading ? (
              <div className="p-8 text-center text-xs text-muted-foreground font-mono">Загрузка уведомлений...</div>
            ) : visibleNotifications.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <div className="size-10 mx-auto rounded-full bg-muted border border-border flex items-center justify-center text-muted-foreground">
                  <Bell className="size-5 opacity-40" />
                </div>
                <p className="text-xs text-card-foreground font-medium">Уведомлений пока нет</p>
                <p className="text-[10px] text-muted-foreground max-w-[240px] mx-auto font-mono">
                  Здесь будут появляться статусы ваших серверов, напоминания об оплате и важные новости
                </p>
              </div>
            ) : (
              visibleNotifications.map((item) => {
                const config = typeStyles[item.type] || typeStyles.INFO
                const IconComponent = config.icon
                const isRead = readIds.includes(item.id)

                return (
                  <div
                    key={item.id}
                    className={`p-3 rounded-2xl border transition-all relative font-mono ${
                      isRead
                        ? "bg-muted border-border opacity-70 hover:opacity-100"
                        : "bg-muted border-border shadow-sm"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {/* Иконка типа */}
                      <div className={`size-7 rounded-xl border flex items-center justify-center shrink-0 ${config.color}`}>
                        <IconComponent className="size-3.5" />
                      </div>

                      {/* Текст уведомления */}
                      <div className="flex-1 min-w-0 pr-4">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="font-heading font-semibold text-xs text-card-foreground truncate">
                            {item.title}
                          </span>
                          {!isRead && (
                            <span
                              className={`size-1.5 rounded-full shrink-0 ${
                                item.type === "ERROR"
                                  ? "bg-red-500"
                                  : item.type === "WARNING"
                                  ? "bg-amber-500"
                                  : "bg-emerald-500"
                              }`}
                            />
                          )}
                        </div>

                        <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                          {item.message}
                        </p>

                        {/* Кнопка-ссылка если есть */}
                        {item.linkUrl && (
                          <div className="mt-2">
                            <Link
                              href={item.linkUrl}
                              onClick={() => {
                                markAsRead(item.id)
                                setOpen(false)
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-card-foreground hover:underline"
                            >
                              <span>{item.linkText || "Подробнее"}</span>
                              <ExternalLink className="size-3" />
                            </Link>
                          </div>
                        )}

                        <p className="text-[10px] text-muted-foreground mt-1.5 font-mono">
                          {new Date(item.createdAt).toLocaleDateString("ru-RU", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>

                      {/* Кнопка закрытия / отметки прочитанным */}
                      <button
                        onClick={(e) => dismissNotification(item.id, e)}
                        className="absolute right-2.5 top-2.5 size-5 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
                        title="Скрыть уведомление"
                      >
                        <X className="size-3" />
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
