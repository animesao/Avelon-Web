"use client"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { CustomSelect } from "@/components/admin/custom-select"
import { notify } from "@/lib/notify"
import {
  Bell,
  Plus,
  Trash2,
  Edit,
  Save,
  RefreshCw,
  Send,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  Wrench,
  ExternalLink,
  X,
  MessageSquare,
  Globe,
  Check,
  Power,
  Users,
  User,
  Mail,
} from "lucide-react"

export interface AdminNotification {
  id: string
  userId?: string | null
  user?: { id: string; email: string; name: string | null } | null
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
}

interface NotificationConfig {
  telegramBotToken: string
  telegramChatId: string
  telegramNotificationsEnabled: boolean
  discordWebhookUrl: string
}

const typeConfig = {
  INFO: {
    label: "Инфо",
    icon: Info,
    badge: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  },
  SUCCESS: {
    label: "Успех",
    icon: CheckCircle2,
    badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  },
  WARNING: {
    label: "Внимание",
    icon: AlertTriangle,
    badge: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  },
  ERROR: {
    label: "Ошибка",
    icon: AlertCircle,
    badge: "bg-red-500/10 text-red-400 border-red-500/20",
  },
  MAINTENANCE: {
    label: "Техработы",
    icon: Wrench,
    badge: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  },
}

export function AdminNotificationsTab() {
  const [activeSubTab, setActiveSubTab] = useState<"site" | "integrations">("site")
  const [notifications, setNotifications] = useState<AdminNotification[]>([])
  const [users, setUsers] = useState<Array<{ id: string; email: string; name: string | null }>>([])
  const [loading, setLoading] = useState(true)

  // External config state
  const [config, setConfig] = useState<NotificationConfig>({
    telegramBotToken: "",
    telegramChatId: "",
    telegramNotificationsEnabled: true,
    discordWebhookUrl: "",
  })
  const [savingConfig, setSavingConfig] = useState(false)
  const [testingTelegram, setTestingTelegram] = useState(false)
  const [testingDiscord, setTestingDiscord] = useState(false)

  // Modal state
  const [mounted, setMounted] = useState(false)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (showModal) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [showModal])
  const [editingItem, setEditingItem] = useState<AdminNotification | null>(null)
  const [savingItem, setSavingItem] = useState(false)

  const [form, setForm] = useState({
    title: "",
    message: "",
    type: "INFO" as "INFO" | "WARNING" | "SUCCESS" | "ERROR" | "MAINTENANCE",
    targetType: "all" as "all" | "user",
    userId: "",
    sendEmail: false,
    showOnHome: true,
    showOnClient: true,
    showOnAdmin: false,
    linkText: "",
    linkUrl: "",
    dismissible: true,
    isActive: true,
    expiresAt: "",
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/notifications")
      if (res.ok) {
        const data = await res.json()
        setNotifications(data.notifications || [])
        if (data.users && Array.isArray(data.users)) {
          setUsers(data.users)
        }
        if (data.config) {
          setConfig(data.config)
        }
      } else {
        notify.error("Ошибка загрузки уведомлений")
      }
    } catch {
      notify.error("Ошибка сети")
    } finally {
      setLoading(false)
    }
  }

  const openCreateModal = () => {
    setEditingItem(null)
    setForm({
      title: "",
      message: "",
      type: "INFO",
      targetType: "all",
      userId: "",
      sendEmail: false,
      showOnHome: true,
      showOnClient: true,
      showOnAdmin: false,
      linkText: "",
      linkUrl: "",
      dismissible: true,
      isActive: true,
      expiresAt: "",
    })
    setShowModal(true)
  }

  const openEditModal = (item: AdminNotification) => {
    setEditingItem(item)
    setForm({
      title: item.title,
      message: item.message,
      type: item.type,
      targetType: item.userId ? "user" : "all",
      userId: item.userId || "",
      sendEmail: false,
      showOnHome: item.showOnHome,
      showOnClient: item.showOnClient,
      showOnAdmin: item.showOnAdmin,
      linkText: item.linkText || "",
      linkUrl: item.linkUrl || "",
      dismissible: item.dismissible,
      isActive: item.isActive,
      expiresAt: item.expiresAt ? item.expiresAt.slice(0, 16) : "",
    })
    setShowModal(true)
  }

  const handleSaveNotification = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim() || !form.message.trim()) {
      notify.error("Заполните заголовок и текст сообщения")
      return
    }

    if (form.targetType === "user" && !form.userId) {
      notify.error("Выберите получателя уведомления")
      return
    }

    setSavingItem(true)
    try {
      const payload = {
        ...form,
        userId: form.targetType === "user" ? form.userId : null,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      }

      const url = editingItem
        ? `/api/admin/notifications/${editingItem.id}`
        : "/api/admin/notifications"
      const method = editingItem ? "PATCH" : "POST"

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (res.ok && data.success) {
        if (data.emailSent) {
          notify.success(
            form.targetType === "user"
              ? "Уведомление создано и отправлено пользователю на Email!"
              : "Уведомление создано и запущена рассылка на Email всем пользователям!"
          )
        } else {
          notify.success(editingItem ? "Уведомление обновлено" : "Уведомление создано!")
        }
        setShowModal(false)
        loadData()
      } else {
        notify.error(data.error || "Ошибка сохранения")
      }
    } catch {
      notify.error("Ошибка сети")
    } finally {
      setSavingItem(false)
    }
  }

  const handleToggleActive = async (item: AdminNotification) => {
    try {
      const res = await fetch(`/api/admin/notifications/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      })
      if (res.ok) {
        notify.success(item.isActive ? "Уведомление скрыто" : "Уведомление активировано")
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isActive: !item.isActive } : n))
        )
      } else {
        notify.error("Ошибка обновления статуса")
      }
    } catch {
      notify.error("Ошибка сети")
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Вы уверены, что хотите удалить это уведомление?")) return

    try {
      const res = await fetch(`/api/admin/notifications/${id}`, {
        method: "DELETE",
      })
      if (res.ok) {
        notify.success("Уведомление удалено")
        setNotifications((prev) => prev.filter((n) => n.id !== id))
      } else {
        notify.error("Ошибка удаления")
      }
    } catch {
      notify.error("Ошибка сети")
    }
  }

  const handleSaveConfig = async () => {
    setSavingConfig(true)
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_config",
          ...config,
        }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        notify.success("Настройки интеграций сохранены")
      } else {
        notify.error(data.error || "Ошибка сохранения настроек")
      }
    } catch {
      notify.error("Ошибка сети")
    } finally {
      setSavingConfig(false)
    }
  }

  const handleTestTelegram = async () => {
    if (!config.telegramBotToken || !config.telegramChatId) {
      notify.error("Введите токен бота и Chat ID")
      return
    }

    setTestingTelegram(true)
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_telegram",
          token: config.telegramBotToken,
          chatId: config.telegramChatId,
        }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        notify.success(data.message || "Тестовое сообщение отправлено в Telegram!")
      } else {
        notify.error(data.error || "Ошибка отправки в Telegram")
      }
    } catch {
      notify.error("Ошибка сети")
    } finally {
      setTestingTelegram(false)
    }
  }

  const handleTestDiscord = async () => {
    if (!config.discordWebhookUrl) {
      notify.error("Введите Discord Webhook URL")
      return
    }

    setTestingDiscord(true)
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_discord",
          webhookUrl: config.discordWebhookUrl,
        }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        notify.success(data.message || "Тестовое сообщение отправлено в Discord!")
      } else {
        notify.error(data.error || "Ошибка отправки в Discord")
      }
    } catch {
      notify.error("Ошибка сети")
    } finally {
      setTestingDiscord(false)
    }
  }

  const activeCount = notifications.filter((n) => n.isActive).length
  const clientCount = notifications.filter((n) => n.showOnClient).length

  return (
    <div className="space-y-6">
      {/* Заголовок */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground flex items-center gap-2.5">
            <Bell className="size-6 text-foreground" />
            Уведомления
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Системные баннеры на сайте, колокольчик и внешние оповещения (Telegram, Discord)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            disabled={loading}
            className="size-9 rounded-xl border border-border/60 bg-accent/40 hover:bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground transition-all cursor-pointer"
            title="Обновить"
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 transition-all hover:scale-[1.02] cursor-pointer"
          >
            <Plus className="size-4" />
            Создать уведомление
          </button>
        </div>
      </div>

      {/* Переключатель разделов */}
      <div className="flex border-b border-border/50 gap-6">
        <button
          onClick={() => setActiveSubTab("site")}
          className={`pb-3 text-sm font-medium transition-colors relative cursor-pointer ${
            activeSubTab === "site" ? "text-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Уведомления на сайте ({notifications.length})
          {activeSubTab === "site" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground" />
          )}
        </button>
        <button
          onClick={() => setActiveSubTab("integrations")}
          className={`pb-3 text-sm font-medium transition-colors relative cursor-pointer ${
            activeSubTab === "integrations"
              ? "text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Интеграции (Telegram & Discord)
          {activeSubTab === "integrations" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground" />
          )}
        </button>
      </div>

      {/* 1. ВКЛАДКА: Уведомления на сайте */}
      {activeSubTab === "site" && (
        <div className="space-y-6">
          {/* Статистика */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl border border-border/50 bg-card/40">
              <p className="text-xs text-muted-foreground">Всего уведомлений</p>
              <p className="font-heading text-2xl font-bold text-foreground mt-1">{notifications.length}</p>
            </div>
            <div className="p-4 rounded-2xl border border-border/50 bg-card/40">
              <p className="text-xs text-muted-foreground">Активных сейчас</p>
              <p className="font-heading text-2xl font-bold text-emerald-400 mt-1">{activeCount}</p>
            </div>
            <div className="p-4 rounded-2xl border border-border/50 bg-card/40">
              <p className="text-xs text-muted-foreground">В панели клиента</p>
              <p className="font-heading text-2xl font-bold text-foreground mt-1">{clientCount}</p>
            </div>
            <div className="p-4 rounded-2xl border border-border/50 bg-card/40">
              <p className="text-xs text-muted-foreground">Статус показа</p>
              <p className="text-xs font-semibold text-emerald-400 mt-2 flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                Работает штатно
              </p>
            </div>
          </div>

          {/* Список уведомлений */}
          {loading ? (
            <div className="py-12 text-center text-muted-foreground text-sm">Загрузка уведомлений...</div>
          ) : notifications.length === 0 ? (
            <div className="py-16 text-center rounded-2xl border border-dashed border-border/60 bg-card/20 space-y-3">
              <div className="size-12 mx-auto rounded-full bg-accent/40 flex items-center justify-center text-muted-foreground">
                <Bell className="size-6 opacity-40" />
              </div>
              <p className="text-sm font-medium text-foreground">Уведомлений пока нет</p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Создайте первое объявление, и оно сразу появится в колокольчике пользователей и в шапке клиентской панели.
              </p>
              <button
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-foreground text-background text-xs font-semibold hover:bg-foreground/90 transition-all cursor-pointer"
              >
                <Plus className="size-3.5" />
                Создать уведомление
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((item) => {
                const conf = typeConfig[item.type] || typeConfig.INFO
                const IconComponent = conf.icon

                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      item.isActive
                        ? "border-border/60 bg-card/50 shadow-sm"
                        : "border-border/30 bg-card/20 opacity-60"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`size-9 rounded-xl border flex items-center justify-center shrink-0 ${conf.badge}`}
                        >
                          <IconComponent className="size-4" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="font-heading font-semibold text-sm text-foreground">
                              {item.title}
                            </span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${conf.badge}`}
                            >
                              {conf.label}
                            </span>
                            {/* Адресат: Всем или конкретному пользователю */}
                            {item.user ? (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium inline-flex items-center gap-1" title="Персональное уведомление">
                                <User className="size-2.5" />
                                {item.user.email}
                              </span>
                            ) : (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20 font-medium inline-flex items-center gap-1" title="Для всех пользователей">
                                <Users className="size-2.5" />
                                Всем
                              </span>
                            )}
                            {item.isActive ? (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                                Активно
                              </span>
                            ) : (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted/40 text-muted-foreground border border-border/40 font-medium">
                                Скрыто
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
                            {item.message}
                          </p>

                          {/* Дополнительная инфо: ссылки, сроки, где показывается */}
                          <div className="flex flex-wrap items-center gap-3 mt-3 text-[11px] text-muted-foreground">
                            {item.linkUrl && (
                              <span className="inline-flex items-center gap-1 text-primary">
                                <ExternalLink className="size-3" />
                                {item.linkText || item.linkUrl}
                              </span>
                            )}

                            <span className="flex items-center gap-1">
                              <Globe className="size-3" />
                              Показ: {[
                                item.showOnClient && "Клиенты",
                                item.showOnHome && "Главная",
                                item.showOnAdmin && "Админ",
                              ]
                                .filter(Boolean)
                                .join(", ")}
                            </span>

                            <span className="text-muted-foreground/60">
                              Создано:{" "}
                              {new Date(item.createdAt).toLocaleDateString("ru-RU", {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>

                            {item.expiresAt && (
                              <span className="text-amber-400">
                                Истекает:{" "}
                                {new Date(item.expiresAt).toLocaleDateString("ru-RU", {
                                  day: "numeric",
                                  month: "short",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Кнопки управления */}
                      <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                        <button
                          onClick={() => handleToggleActive(item)}
                          className={`size-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                            item.isActive
                              ? "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                              : "bg-muted/40 text-muted-foreground hover:bg-muted"
                          }`}
                          title={item.isActive ? "Скрыть" : "Активировать"}
                        >
                          <Power className="size-3.5" />
                        </button>
                        <button
                          onClick={() => openEditModal(item)}
                          className="size-8 rounded-lg bg-accent/40 hover:bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                          title="Редактировать"
                        >
                          <Edit className="size-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="size-8 rounded-lg bg-red-500/10 hover:bg-red-500/20 flex items-center justify-center text-red-400 transition-colors cursor-pointer"
                          title="Удалить"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* 2. ВКЛАДКА: Интеграции (Telegram & Discord) */}
      {activeSubTab === "integrations" && (
        <div className="space-y-6 max-w-3xl">
          {/* Telegram блок */}
          <div className="p-6 rounded-2xl border border-border/60 bg-card/40 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center">
                  <Send className="size-5" />
                </div>
                <div>
                  <h3 className="font-heading font-semibold text-base text-foreground">Telegram Оповещения</h3>
                  <p className="text-xs text-muted-foreground">
                    Бот присылает уведомления о новых серверах, пополнениях и событиях
                  </p>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs">
                <input
                  type="checkbox"
                  checked={config.telegramNotificationsEnabled}
                  onChange={(e) =>
                    setConfig({ ...config, telegramNotificationsEnabled: e.target.checked })
                  }
                  className="rounded border-border text-primary focus:ring-primary"
                />
                <span className="text-foreground">Включено</span>
              </label>
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">
                  Telegram Bot Token (от @BotFather)
                </label>
                <input
                  type="password"
                  value={config.telegramBotToken}
                  onChange={(e) => setConfig({ ...config, telegramBotToken: e.target.value })}
                  placeholder="1234567890:ABCdefGHIjklMNOpqrsTUVwxyz..."
                  className="w-full px-4 py-2.5 rounded-xl border border-border/50 bg-card/60 text-xs font-mono text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/30 transition-all"
                />
              </div>

              <div>
                <label className="text-xs text-muted-foreground block mb-1">
                  Telegram Chat ID (ваш личный ID или ID группы)
                </label>
                <input
                  type="text"
                  value={config.telegramChatId}
                  onChange={(e) => setConfig({ ...config, telegramChatId: e.target.value })}
                  placeholder="-100123456789 или 123456789"
                  className="w-full px-4 py-2.5 rounded-xl border border-border/50 bg-card/60 text-xs font-mono text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/30 transition-all"
                />
              </div>

              <div className="pt-2 flex items-center justify-between">
                <p className="text-[11px] text-muted-foreground/70">
                  Узнать свой Chat ID можно у бота @userinfobot
                </p>
                <button
                  type="button"
                  onClick={handleTestTelegram}
                  disabled={testingTelegram || !config.telegramBotToken || !config.telegramChatId}
                  className="px-3.5 py-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400 hover:bg-sky-500/20 text-xs font-medium transition-all disabled:opacity-40 cursor-pointer"
                >
                  {testingTelegram ? "Отправка..." : "Отправить тест в Telegram"}
                </button>
              </div>
            </div>
          </div>

          {/* Discord блок */}
          <div className="p-6 rounded-2xl border border-border/60 bg-card/40 space-y-4">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                <MessageSquare className="size-5" />
              </div>
              <div>
                <h3 className="font-heading font-semibold text-base text-foreground">Discord Webhook</h3>
                <p className="text-xs text-muted-foreground">
                  Логирование событий и уведомления на вашем Discord сервере
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Discord Webhook URL</label>
                <input
                  type="password"
                  value={config.discordWebhookUrl}
                  onChange={(e) => setConfig({ ...config, discordWebhookUrl: e.target.value })}
                  placeholder="https://discord.com/api/webhooks/..."
                  className="w-full px-4 py-2.5 rounded-xl border border-border/50 bg-card/60 text-xs font-mono text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/30 transition-all"
                />
              </div>

              <div className="pt-2 flex items-center justify-between">
                <p className="text-[11px] text-muted-foreground/70">
                  Создайте вебхук в настройках интеграций вашего Discord канала
                </p>
                <button
                  type="button"
                  onClick={handleTestDiscord}
                  disabled={testingDiscord || !config.discordWebhookUrl}
                  className="px-3.5 py-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 text-xs font-medium transition-all disabled:opacity-40 cursor-pointer"
                >
                  {testingDiscord ? "Отправка..." : "Отправить тест в Discord"}
                </button>
              </div>
            </div>
          </div>

          {/* Кнопка сохранения настроек интеграций */}
          <button
            onClick={handleSaveConfig}
            disabled={savingConfig}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          >
            <Save className="size-4" />
            {savingConfig ? "Сохранение..." : "Сохранить настройки интеграций"}
          </button>
        </div>
      )}

      {/* МОДАЛЬНОЕ ОКНО: Создание / Редактирование уведомления */}
      {mounted && showModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
          <div className="w-full max-w-lg my-auto rounded-2xl border border-border/70 bg-card p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <h2 className="font-heading font-semibold text-lg text-foreground">
                {editingItem ? "Редактировать уведомление" : "Новое уведомление"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="size-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-accent"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNotification} className="space-y-4">
              {/* Заголовок */}
              <div>
                <label className="text-xs font-medium text-foreground block mb-1">Заголовок *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Например: Технические работы или Скидка 20%"
                  className="w-full px-4 py-2.5 rounded-xl border border-border/50 bg-accent/30 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/30 transition-all"
                />
              </div>

              {/* Тип уведомления */}
              <div>
                <label className="text-xs font-medium text-foreground block mb-1">Тип уведомления</label>
                <CustomSelect
                  value={form.type}
                  onChange={(val) => setForm({ ...form, type: val as any })}
                  options={[
                    { value: "INFO", label: "Инфо (Синий)", icon: <Info className="size-3.5 text-blue-400" /> },
                    { value: "SUCCESS", label: "Успех / Акция (Зелёный)", icon: <CheckCircle2 className="size-3.5 text-emerald-400" /> },
                    { value: "WARNING", label: "Внимание (Жёлтый)", icon: <AlertTriangle className="size-3.5 text-amber-400" /> },
                    { value: "MAINTENANCE", label: "Технические работы (Фиолетовый)", icon: <Wrench className="size-3.5 text-purple-400" /> },
                    { value: "ERROR", label: "Ошибка (Красный)", icon: <AlertCircle className="size-3.5 text-rose-400" /> },
                  ]}
                />
              </div>

              {/* Кому отправить (Всем или отдельному пользователю) */}
              <div className="space-y-2 p-3 rounded-xl border border-border/50 bg-accent/20">
                <label className="text-xs font-semibold text-foreground block">Кому отправить *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, targetType: "all", userId: "" })}
                    className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                      form.targetType === "all"
                        ? "bg-foreground text-background border-foreground font-semibold shadow-sm"
                        : "bg-card/40 border-border/50 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Users className="size-3.5" />
                    <span>Всем пользователям</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setForm({ ...form, targetType: "user" })}
                    className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                      form.targetType === "user"
                        ? "bg-foreground text-background border-foreground font-semibold shadow-sm"
                        : "bg-card/40 border-border/50 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <User className="size-3.5" />
                    <span>Одному пользователю</span>
                  </button>
                </div>

                {form.targetType === "user" && (
                  <div className="pt-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                    <label className="text-[11px] text-muted-foreground block mb-1">Выберите пользователя:</label>
                    <CustomSelect
                      value={form.userId}
                      onChange={(val) => setForm({ ...form, userId: val })}
                      placeholder={`-- Выберите пользователя (${users.length} зарегистрировано) --`}
                      searchable={true}
                      clearable={true}
                      options={users.map((u) => ({
                        value: u.id,
                        label: u.name ? `${u.name} (${u.email})` : u.email,
                        sublabel: u.id,
                        icon: <User className="size-3.5 text-muted-foreground" />
                      }))}
                    />
                  </div>
                )}
              </div>

              {/* Дублировать на Email */}
              <div className="p-3 rounded-xl border border-blue-500/20 bg-blue-500/5 space-y-1">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.sendEmail}
                    onChange={(e) => setForm({ ...form, sendEmail: e.target.checked })}
                    className="size-4 rounded border-border text-foreground focus:ring-foreground cursor-pointer"
                  />
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Mail className="size-3.5 text-blue-400" />
                    <span>Отправить также на Email (на почту)</span>
                  </div>
                </label>
                <p className="text-[11px] text-muted-foreground pl-6">
                  {form.targetType === "user"
                    ? "Уведомление будет немедленно отправлено на email выбранного пользователя"
                    : "Уведомление будет отправлено на электронную почту всем пользователям"}
                </p>
              </div>

              {/* Текст сообщения */}
              <div>
                <label className="text-xs font-medium text-foreground block mb-1">Текст сообщения *</label>
                <textarea
                  required
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Подробный текст уведомления для пользователей..."
                  className="w-full px-4 py-2.5 rounded-xl border border-border/50 bg-accent/30 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/30 transition-all resize-none"
                />
              </div>

              {/* Ссылка (опционально) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-foreground block mb-1">Текст ссылки (опц.)</label>
                  <input
                    type="text"
                    value={form.linkText}
                    onChange={(e) => setForm({ ...form, linkText: e.target.value })}
                    placeholder="Подробнее / Перейти"
                    className="w-full px-3 py-2 rounded-xl border border-border/50 bg-accent/30 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/30 transition-all"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-foreground block mb-1">URL ссылки (опц.)</label>
                  <input
                    type="text"
                    value={form.linkUrl}
                    onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
                    placeholder="/client/billing или https://..."
                    className="w-full px-3 py-2 rounded-xl border border-border/50 bg-accent/30 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/30 transition-all"
                  />
                </div>
              </div>

              {/* Срок действия */}
              <div>
                <label className="text-xs font-medium text-foreground block mb-1">
                  Срок действия (необязательно)
                </label>
                <input
                  type="datetime-local"
                  value={form.expiresAt}
                  onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-border/50 bg-accent/30 text-xs text-foreground focus:outline-none focus:border-foreground/30 transition-all"
                />
                <p className="text-[10px] text-muted-foreground mt-1">
                  Если не указано, уведомление будет активно бессрочно (пока не отключите вручную)
                </p>
              </div>

              {/* Чекбоксы показа */}
              <div className="space-y-2 pt-2 border-t border-border/40">
                <p className="text-xs font-medium text-foreground mb-1">Где отображать:</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.showOnClient}
                      onChange={(e) => setForm({ ...form, showOnClient: e.target.checked })}
                      className="rounded border-border text-primary focus:ring-primary"
                    />
                    <span>В панели клиентов (/client)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.showOnHome}
                      onChange={(e) => setForm({ ...form, showOnHome: e.target.checked })}
                      className="rounded border-border text-primary focus:ring-primary"
                    />
                    <span>На главной странице</span>
                  </label>
                </div>
              </div>

              {/* Опции активности и закрытия */}
              <div className="flex items-center justify-between pt-2 border-t border-border/40 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.dismissible}
                    onChange={(e) => setForm({ ...form, dismissible: e.target.checked })}
                    className="rounded border-border text-primary focus:ring-primary"
                  />
                  <span>Пользователь может закрыть</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer font-medium text-emerald-400">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="rounded border-border text-emerald-500 focus:ring-emerald-500"
                  />
                  <span>Сразу активно</span>
                </label>
              </div>

              {/* Кнопки модалки */}
              <div className="flex justify-end gap-2 pt-4 border-t border-border/40">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-border/50 text-xs font-medium hover:bg-accent transition-colors cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={savingItem}
                  className="px-5 py-2 rounded-xl bg-foreground text-background text-xs font-semibold hover:bg-foreground/90 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {savingItem ? "Сохранение..." : editingItem ? "Сохранить изменения" : "Создать и опубликовать"}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
