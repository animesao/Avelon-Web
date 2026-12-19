"use client"

import { useState, useEffect } from "react"
import { createPortal } from "react-dom"
import { CustomSelect } from "@/components/admin/custom-select"
import {
  Mail,
  Send,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  Trash2,
  Reply,
  Plus,
  X,
  ExternalLink,
  MessageSquare,
  User,
  Inbox,
  AlertCircle,
  HelpCircle,
  Check,
  Globe,
  Sparkles,
} from "lucide-react"
import { notify } from "@/lib/notify"

interface SupportMessage {
  id: string
  senderEmail: string
  senderName: string | null
  subject: string
  message: string
  reply: string | null
  status: "NEW" | "ANSWERED" | "CLOSED"
  source: string
  repliedAt: string | null
  repliedBy: string | null
  createdAt: string
  updatedAt: string
}

interface Stats {
  total: number
  newCount: number
  answeredCount: number
  closedCount: number
}

const quickTemplates = [
  "Здравствуйте! Ваш вопрос принят в работу специалистом технической поддержки.",
  "Проблема была успешно устранена. Пожалуйста, проверьте работу вашего сервера.",
  "Здравствуйте! Для решения вопроса уточните, пожалуйста, ID вашего сервера или пришлите логи ошибки.",
  "Оплата успешно поступила и зачислена на баланс вашего аккаунта.",
]

export function AdminSupportDesk() {
  const [messages, setMessages] = useState<SupportMessage[]>([])
  const [stats, setStats] = useState<Stats>({ total: 0, newCount: 0, answeredCount: 0, closedCount: 0 })
  const [loading, setLoading] = useState(true)
  const [selectedMessage, setSelectedMessage] = useState<SupportMessage | null>(null)
  const [statusFilter, setStatusFilter] = useState<"ALL" | "NEW" | "ANSWERED" | "CLOSED">("ALL")
  const [searchQuery, setSearchQuery] = useState("")

  // Поле ответа
  const [replyText, setReplyText] = useState("")
  const [sendingReply, setSendingReply] = useState(false)

  // Модалка создания нового письма
  const [mounted, setMounted] = useState(false)
  const [composeOpen, setComposeOpen] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (composeOpen) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
    }
    return () => {
      document.body.style.overflow = ""
    }
  }, [composeOpen])
  const [composeTo, setComposeTo] = useState("")
  const [composeSubject, setComposeSubject] = useState("")
  const [composeBody, setComposeBody] = useState("")
  const [sendingCompose, setSendingCompose] = useState(false)

  // Webhook инфо
  const [showWebhookInfo, setShowWebhookInfo] = useState(false)

  useEffect(() => {
    fetchMessages()
  }, [statusFilter])

  const fetchMessages = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== "ALL") params.append("status", statusFilter)
      if (searchQuery.trim()) params.append("search", searchQuery.trim())

      const res = await fetch(`/api/admin/support?${params.toString()}`)
      if (res.ok) {
        const data = await res.json()
        setMessages(data.messages || [])
        setStats(data.stats || { total: 0, newCount: 0, answeredCount: 0, closedCount: 0 })

        // Если выбранное сообщение есть в новом списке — обновим его
        if (selectedMessage) {
          const updated = (data.messages || []).find((m: SupportMessage) => m.id === selectedMessage.id)
          if (updated) setSelectedMessage(updated)
        } else if ((data.messages || []).length > 0 && !selectedMessage) {
          setSelectedMessage(data.messages[0])
        }
      } else {
        notify.error("Ошибка загрузки обращений поддержки")
      }
    } catch (err) {
      console.error(err)
      notify.error("Сетевая ошибка при загрузке сообщений")
    }
    setLoading(false)
  }

  const handleSelectMessage = (msg: SupportMessage) => {
    setSelectedMessage(msg)
    setReplyText(msg.reply ? "" : "")
  }

  const handleSendReply = async () => {
    if (!selectedMessage) return
    if (!replyText.trim()) {
      notify.error("Введите текст ответа")
      return
    }

    setSendingReply(true)
    try {
      const res = await fetch("/api/admin/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reply",
          id: selectedMessage.id,
          replyText: replyText.trim(),
        }),
      })

      const data = await res.json()
      if (res.ok) {
        if (data.warning) {
          notify.error(data.warning)
        } else {
          notify.success(`Ответ успешно отправлен на ${selectedMessage.senderEmail}!`)
        }
        setSelectedMessage(data.message)
        setReplyText("")
        fetchMessages()
      } else {
        notify.error(data.error || "Ошибка отправки ответа")
      }
    } catch {
      notify.error("Ошибка сети при отправке ответа")
    }
    setSendingReply(false)
  }

  const handleUpdateStatus = async (id: string, newStatus: "NEW" | "ANSWERED" | "CLOSED") => {
    try {
      const res = await fetch("/api/admin/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      })
      if (res.ok) {
        notify.success("Статус обновлен")
        fetchMessages()
      }
    } catch {
      notify.error("Ошибка обновления статуса")
    }
  }

  const handleDeleteMessage = async (id: string) => {
    if (!confirm("Удалить это обращение?")) return
    try {
      const res = await fetch("/api/admin/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "delete" }),
      })
      if (res.ok) {
        notify.success("Обращение удалено")
        if (selectedMessage?.id === id) {
          setSelectedMessage(null)
        }
        fetchMessages()
      }
    } catch {
      notify.error("Ошибка удаления")
    }
  }

  const handleSendCompose = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!composeTo.trim() || !composeSubject.trim() || !composeBody.trim()) {
      notify.error("Заполните все поля")
      return
    }

    setSendingCompose(true)
    try {
      const res = await fetch("/api/admin/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "compose",
          toEmail: composeTo.trim(),
          subject: composeSubject.trim(),
          message: composeBody.trim(),
        }),
      })

      const data = await res.json()
      if (res.ok) {
        notify.success(`Письмо успешно отправлено на ${composeTo}!`)
        setComposeOpen(false)
        setComposeTo("")
        setComposeSubject("")
        setComposeBody("")
        fetchMessages()
      } else {
        notify.error(data.error || "Ошибка отправки письма")
      }
    } catch {
      notify.error("Ошибка отправки")
    }
    setSendingCompose(false)
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Шапка статистики и действий */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card/50 p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Всего писем</span>
            <Inbox className="size-4 text-muted-foreground" />
          </div>
          <div className="mt-2 text-2xl font-bold font-heading">{stats.total}</div>
        </div>

        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs text-amber-400 font-semibold">Новые (ждут ответа)</span>
            <span className="size-2 rounded-full bg-amber-400 animate-pulse" />
          </div>
          <div className="mt-2 text-2xl font-bold font-heading text-amber-400">{stats.newCount}</div>
        </div>

        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs text-emerald-400 font-semibold">Отвечено</span>
            <CheckCircle2 className="size-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-heading text-emerald-400">{stats.answeredCount}</div>
        </div>

        <div className="rounded-2xl border border-border bg-card/50 p-4 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Закрытые</span>
            <Clock className="size-4 text-muted-foreground" />
          </div>
          <div className="mt-2 text-2xl font-bold font-heading text-muted-foreground">{stats.closedCount}</div>
        </div>
      </div>

      {/* Панель управления и кнопка «Написать письмо» */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {(["ALL", "NEW", "ANSWERED", "CLOSED"] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? "bg-foreground text-background shadow-md"
                  : "bg-accent/60 text-muted-foreground hover:text-foreground hover:bg-accent border border-border/50"
              }`}
            >
              {st === "ALL" && `Все (${stats.total})`}
              {st === "NEW" && `Новые (${stats.newCount})`}
              {st === "ANSWERED" && `Отвеченные (${stats.answeredCount})`}
              {st === "CLOSED" && `Закрытые (${stats.closedCount})`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowWebhookInfo(!showWebhookInfo)}
            className="px-3 py-2 rounded-xl text-xs font-medium border border-border/70 bg-card/50 hover:bg-card text-muted-foreground hover:text-foreground transition-all flex items-center gap-1.5 cursor-pointer"
            title="Настройка входящей почты"
          >
            <Globe className="size-3.5 text-primary" />
            <span>Webhook почты</span>
          </button>

          <button
            onClick={fetchMessages}
            disabled={loading}
            className="p-2 rounded-xl border border-border/70 bg-card/50 hover:bg-card text-muted-foreground hover:text-foreground transition-all cursor-pointer"
            title="Обновить список"
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
          </button>

          <button
            onClick={() => setComposeOpen(true)}
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-xs sm:text-sm hover:bg-primary/90 transition-all flex items-center gap-2 shadow-lg shadow-primary/20 cursor-pointer"
          >
            <Plus className="size-4" />
            <span>Написать письмо</span>
          </button>
        </div>
      </div>

      {/* Блок информации о Webhook */}
      {showWebhookInfo && (
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 text-xs text-muted-foreground space-y-2 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <span className="font-bold text-foreground flex items-center gap-2">
              <Mail className="size-4 text-primary" />
              Приём входящих писем на support@ayeronode.pw
            </span>
            <button onClick={() => setShowWebhookInfo(false)} className="text-muted-foreground hover:text-foreground">
              <X className="size-4" />
            </button>
          </div>
          <p>
            Любые письма, отправленные на почту <strong className="text-foreground">support@ayeronode.pw</strong> или через форму на странице <strong className="text-foreground">/support</strong>, автоматически появляются в этой панели.
          </p>
          <div className="flex items-center gap-2 font-mono text-[11px] bg-background/80 p-2 rounded-lg border border-border">
            <span className="text-muted-foreground">Webhook URL:</span>
            <span className="text-primary truncate">https://ayeronode.pw/api/support/incoming</span>
          </div>
          <p className="text-[11px] text-muted-foreground/80">
            В Cloudflare (раздел «Email Routing» ➔ «Email Workers») или вашем почтовом шлюзе можно настроить автоматический пересыл входящих писем на этот Webhook POST-запросом.
          </p>
        </div>
      )}

      {/* Основная рабочая область: 2 колонки (Список писем + Просмотр/Ответ) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[580px]">
        {/* Левая колонка: Список сообщений */}
        <div className="lg:col-span-5 rounded-3xl border border-border bg-card/40 backdrop-blur-xl overflow-hidden flex flex-col shadow-xl">
          {/* Поиск */}
          <div className="p-3 border-b border-border/60 bg-muted/20">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchMessages()}
                placeholder="Поиск по email, теме или тексту..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-border/50 bg-background/60 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/40"
              />
            </div>
          </div>

          {/* Список */}
          <div className="flex-1 overflow-y-auto divide-y divide-border/40 max-h-[620px]">
            {loading && messages.length === 0 ? (
              <div className="p-12 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
                <RefreshCw className="size-5 animate-spin text-primary" />
                <span>Загрузка почты...</span>
              </div>
            ) : messages.length === 0 ? (
              <div className="p-12 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
                <Inbox className="size-8 text-muted-foreground/40" />
                <span>В этой категории нет писем</span>
              </div>
            ) : (
              messages.map((msg) => {
                const isSelected = selectedMessage?.id === msg.id
                return (
                  <div
                    key={msg.id}
                    onClick={() => handleSelectMessage(msg)}
                    className={`p-4 transition-all cursor-pointer text-left ${
                      isSelected
                        ? "bg-primary/10 border-l-4 border-l-primary"
                        : "hover:bg-muted/30"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="size-7 rounded-full bg-primary/15 border border-primary/20 flex items-center justify-center font-bold text-xs text-primary shrink-0">
                          {(msg.senderName || msg.senderEmail).slice(0, 1).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <span className="font-semibold text-xs text-foreground truncate block">
                            {msg.senderName ? `${msg.senderName} (${msg.senderEmail})` : msg.senderEmail}
                          </span>
                        </div>
                      </div>

                      {/* Бейдж статуса */}
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                          msg.status === "NEW"
                            ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                            : msg.status === "ANSWERED"
                            ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                            : "bg-muted/50 text-muted-foreground border border-border"
                        }`}
                      >
                        {msg.status === "NEW" ? "Новое" : msg.status === "ANSWERED" ? "Отвечено" : "Закрыто"}
                      </span>
                    </div>

                    <h4 className="font-heading font-medium text-xs text-foreground truncate mt-1">
                      {msg.subject || "Без темы"}
                    </h4>
                    <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                      {msg.message}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-muted-foreground/60 mt-2">
                      <span>{new Date(msg.createdAt).toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                      <span className="font-mono bg-muted/30 px-1.5 py-0.5 rounded">
                        {msg.source === "EMAIL" ? "✉️ Email" : "🌐 Сайт"}
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Правая колонка: Просмотр письма и форма ответа */}
        <div className="lg:col-span-7 rounded-3xl border border-border bg-card/40 backdrop-blur-xl p-6 flex flex-col justify-between shadow-xl">
          {selectedMessage ? (
            <div className="space-y-6 flex-1 flex flex-col justify-between">
              <div className="space-y-4">
                {/* Шапка сообщения */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-border/60">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[11px] font-mono text-muted-foreground">ID: #{selectedMessage.id.slice(-6)}</span>
                      <span className="text-[11px] font-mono bg-muted/40 px-2 py-0.5 rounded text-muted-foreground">
                        {selectedMessage.source === "EMAIL" ? "Входящее письмо" : "Форма с сайта"}
                      </span>
                    </div>
                    <h2 className="font-heading text-lg font-bold text-foreground">
                      {selectedMessage.subject || "Без темы"}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground mt-1">
                      <span>От: <strong className="text-foreground">{selectedMessage.senderEmail}</strong></span>
                      {selectedMessage.senderName && <span>({selectedMessage.senderName})</span>}
                      <span>• {new Date(selectedMessage.createdAt).toLocaleString("ru-RU")}</span>
                    </div>
                  </div>

                  {/* Быстрые действия */}
                  <div className="flex items-center gap-2 shrink-0">
                    <CustomSelect
                      size="sm"
                      value={selectedMessage.status}
                      onChange={(val) => handleUpdateStatus(selectedMessage.id, val as any)}
                      className="w-36"
                      options={[
                        { value: "NEW", label: "Новое", icon: <Clock className="size-3.5 text-blue-400" /> },
                        { value: "ANSWERED", label: "Отвечено", icon: <CheckCircle2 className="size-3.5 text-emerald-400" /> },
                        { value: "CLOSED", label: "Закрыто", icon: <Check className="size-3.5 text-muted-foreground" /> }
                      ]}
                    />

                    <button
                      onClick={() => handleDeleteMessage(selectedMessage.id)}
                      className="p-1.5 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                      title="Удалить обращение"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>

                {/* Тело сообщения от клиента */}
                <div className="rounded-2xl border border-border/80 bg-background/50 p-4 space-y-2">
                  <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <User className="size-3" />
                    <span>Сообщение от клиента:</span>
                  </div>
                  <div className="text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed font-sans">
                    {selectedMessage.message}
                  </div>
                </div>

                {/* Ранее отправленный ответ (если уже отвечено) */}
                {selectedMessage.reply && (
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-400">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="size-3.5" />
                        <span>Ответ службы поддержки (отправлен на email):</span>
                      </span>
                      {selectedMessage.repliedAt && (
                        <span className="text-muted-foreground font-mono text-[10px]">
                          {new Date(selectedMessage.repliedAt).toLocaleString("ru-RU")}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed">
                      {selectedMessage.reply}
                    </div>
                  </div>
                )}
              </div>

              {/* Форма ответа */}
              <div className="pt-4 border-t border-border/60 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-semibold text-foreground flex items-center gap-1.5">
                    <Reply className="size-3.5 text-primary" />
                    <span>Ответить клиенту на {selectedMessage.senderEmail}</span>
                  </label>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    Отправитель: support@ayeronode.pw
                  </span>
                </div>

                {/* Быстрые шаблоны */}
                <div className="flex flex-wrap gap-1.5">
                  {quickTemplates.map((tmpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setReplyText(tmpl)}
                      className="text-[10px] px-2 py-1 rounded-lg border border-border/60 bg-muted/30 hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors truncate max-w-[260px] cursor-pointer"
                    >
                      {tmpl}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={4}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Напишите ответ клиенту. Он будет мгновенно отправлен письмом на его электронную почту..."
                  className="w-full p-3 rounded-2xl border border-border bg-background/80 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 leading-relaxed"
                />

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-muted-foreground">
                    Письмо будет отправлено через SMTP порт 2525
                  </span>

                  <button
                    onClick={handleSendReply}
                    disabled={sendingReply || !replyText.trim()}
                    className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 disabled:opacity-50 transition-all flex items-center gap-2 shadow-lg shadow-primary/20 cursor-pointer"
                  >
                    {sendingReply ? (
                      <>
                        <RefreshCw className="size-3.5 animate-spin" />
                        <span>Отправка ответа...</span>
                      </>
                    ) : (
                      <>
                        <Send className="size-3.5" />
                        <span>Отправить ответ на email</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-muted-foreground gap-3">
              <div className="size-14 rounded-2xl bg-muted/40 border border-border flex items-center justify-center text-muted-foreground">
                <Mail className="size-7" />
              </div>
              <h3 className="font-heading font-bold text-base text-foreground">
                Выберите обращение для просмотра
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm">
                Здесь будет отображена история переписки, а также форма прямого ответа клиенту на email.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Модалка «Написать новое письмо» */}
      {mounted && composeOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
          <div className="w-full max-w-lg my-auto rounded-3xl border border-border bg-card p-6 shadow-2xl relative animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-border mb-4">
              <div className="flex items-center gap-2">
                <Mail className="size-5 text-primary" />
                <h3 className="font-heading font-bold text-base text-foreground">
                  Новое письмо от support@ayeronode.pw
                </h3>
              </div>
              <button
                onClick={() => setComposeOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSendCompose} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Кому (Email получателя):
                </label>
                <input
                  type="email"
                  required
                  value={composeTo}
                  onChange={(e) => setComposeTo(e.target.value)}
                  placeholder="client@example.com"
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Тема письма:
                </label>
                <input
                  type="text"
                  required
                  value={composeSubject}
                  onChange={(e) => setComposeSubject(e.target.value)}
                  placeholder="Информация по вашему серверу / сервису"
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Текст сообщения:
                </label>
                <textarea
                  required
                  rows={6}
                  value={composeBody}
                  onChange={(e) => setComposeBody(e.target.value)}
                  placeholder="Здравствуйте! Пишем вам по поводу..."
                  className="w-full p-3 rounded-xl border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setComposeOpen(false)}
                  className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={sendingCompose}
                  className="px-5 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 disabled:opacity-50 transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-primary/20"
                >
                  {sendingCompose ? (
                    <>
                      <RefreshCw className="size-3.5 animate-spin" />
                      <span>Отправка...</span>
                    </>
                  ) : (
                    <>
                      <Send className="size-3.5" />
                      <span>Отправить письмо</span>
                    </>
                  )}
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
