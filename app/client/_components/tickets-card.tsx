"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { CheckCircle2, Clock, Headphones, Inbox, Loader2, MessageSquare, Send, X } from "lucide-react"
import { notify } from "@/lib/notify"

interface Ticket {
  id: string
  subject: string
  message: string
  reply: string | null
  status: "NEW" | "ANSWERED" | "CLOSED" | string
  source: string
  repliedAt: string | null
  repliedBy: string | null
  createdAt: string
  updatedAt: string
}

const statusStyles: Record<string, string> = {
  NEW: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  ANSWERED: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  CLOSED: "bg-muted text-muted-foreground border-border",
}

const statusLabels: Record<string, string> = {
  NEW: "Ожидает ответа",
  ANSWERED: "Есть ответ",
  CLOSED: "Закрыт",
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function TicketsCard() {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const load = async () => {
    try {
      const res = await fetch("/api/user/tickets", { cache: "no-store" })
      if (res.ok) {
        const data = await res.json()
        setTickets(Array.isArray(data.tickets) ? data.tickets : [])
      }
    } catch {}
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const createTicket = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject.trim() || message.trim().length < 5) {
      notify.error("Заполните тему и опишите проблему")
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch("/api/user/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: subject.trim(), message: message.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        notify.success("Тикет создан — поддержка ответит в биллинге")
        setTickets((prev) => [data.ticket, ...prev].filter(Boolean))
        setSubject("")
        setMessage("")
        setModalOpen(false)
      } else {
        notify.error(data.error || "Не удалось создать тикет")
      }
    } catch {
      notify.error("Ошибка сети")
    }
    setSubmitting(false)
  }

  return (
    <>
      <div className="rounded-3xl border border-border bg-card p-6 sm:p-7 shadow-xl space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="size-10 rounded-2xl bg-muted border border-border flex items-center justify-center text-muted-foreground">
              <Headphones className="size-5" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-base text-card-foreground">Мои тикеты</h3>
              <p className="text-xs text-muted-foreground">Обращения в поддержку и ответы по ним</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-foreground px-3.5 py-2 text-xs font-semibold text-background hover:bg-foreground/90 transition-colors cursor-pointer shrink-0"
          >
            <Send className="size-3.5" />
            Новый тикет
          </button>
        </div>

        {loading ? (
          <div className="py-10 flex items-center justify-center text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
          </div>
        ) : tickets.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-border rounded-2xl p-6">
            <Inbox className="size-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm font-medium text-card-foreground">Тикетов пока нет</p>
            <p className="text-xs text-muted-foreground mt-1">Создайте обращение — ответ появится здесь и придёт на email.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {tickets.slice(0, 8).map((ticket) => (
              <div key={ticket.id} className="rounded-2xl border border-border bg-muted/40 p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-card-foreground truncate">{ticket.subject}</p>
                    <p className="text-[11px] text-muted-foreground font-mono flex items-center gap-1.5 mt-0.5">
                      {ticket.status === "NEW" ? <Clock className="size-3" /> : <CheckCircle2 className="size-3" />}
                      {formatDate(ticket.createdAt)}
                    </p>
                  </div>
                  <span className={`text-[10px] px-2 py-1 rounded-full border font-mono shrink-0 ${statusStyles[ticket.status] || statusStyles.CLOSED}`}>
                    {statusLabels[ticket.status] || ticket.status}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground whitespace-pre-wrap break-words">{ticket.message}</p>

                {ticket.reply && (
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                    <p className="text-[10px] font-mono text-emerald-400 mb-1 flex items-center gap-1">
                      <MessageSquare className="size-3" />
                      Ответ поддержки{ticket.repliedBy ? ` • ${ticket.repliedBy}` : ""}
                    </p>
                    <p className="text-xs text-foreground whitespace-pre-wrap break-words">{ticket.reply}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && typeof document !== "undefined" && createPortal(
        (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div>
                <h3 className="font-heading font-bold text-sm text-card-foreground">Новый тикет</h3>
                <p className="text-[11px] text-muted-foreground">Ответ придёт в биллинг и на email</p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="size-8 rounded-lg flex items-center justify-center hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={createTicket} className="p-5 space-y-4">
              <div>
                <label className="block text-xs text-muted-foreground mb-1.5">Тема</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  maxLength={200}
                  placeholder="Например: не запускается сервер"
                  className="w-full px-3 py-2.5 rounded-xl bg-accent border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1.5">Описание проблемы</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={10000}
                  rows={6}
                  placeholder="Опишите, что случилось, и приложите ID сервера"
                  className="w-full px-3 py-2.5 rounded-xl bg-accent border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-y"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-border text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
                >
                  {submitting ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                  Отправить
                </button>
              </div>
            </form>
          </div>
        </div>
        ),
        document.body
      )}
    </>
  )
}
