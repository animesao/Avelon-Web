"use client"

import { useState } from "react"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Mail, MessageCircle, Clock, FileText, HelpCircle, Activity, Send, CheckCircle2, AlertCircle, Headphones } from "lucide-react"
import Link from "next/link"

export default function SupportPage() {
  const [formData, setFormData] = useState({
    senderName: "",
    senderEmail: "",
    subject: "",
    message: "",
  })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.senderEmail.trim() || !formData.subject.trim() || !formData.message.trim()) {
      setError("Пожалуйста, заполните email, тему и текст сообщения")
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      const res = await fetch("/api/support/incoming", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderEmail: formData.senderEmail.trim(),
          senderName: formData.senderName.trim() || undefined,
          subject: formData.subject.trim(),
          message: formData.message.trim(),
          source: "SITE_FORM",
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || "Не удалось отправить сообщение")
      }

      setSubmitted(true)
      setFormData({ senderName: "", senderEmail: "", subject: "", message: "" })
    } catch (err: any) {
      setError(err.message || "Произошла ошибка при отправке обращения")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-background">
      <Navbar />

      <div className="px-8 pt-32 pb-20 md:px-16 lg:px-24">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Headphones className="size-5" />
            </div>
            <div>
              <h1 className="font-heading text-3xl font-bold text-foreground md:text-4xl">Служба поддержки</h1>
              <p className="mt-1 text-muted-foreground text-sm">Мы на связи 24/7 и готовы помочь по любым вопросам</p>
            </div>
          </div>

          {/* Каналы связи */}
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            <Link 
              href="/client"
              className="flex flex-col gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-6 transition-all hover:border-primary/50 hover:bg-primary/10"
            >
              <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <FileText className="size-6" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-foreground">Тикет-система</h3>
                <p className="mt-1 text-sm text-muted-foreground">Обращения в личном кабинете</p>
                <p className="mt-2 text-sm text-primary font-medium">Открыть панель тикетов →</p>
              </div>
            </Link>

            <a 
              href="mailto:support@ayeronode.pw"
              className="flex flex-col gap-4 rounded-2xl border border-border/50 bg-card/30 p-6 transition-all hover:border-primary/30 hover:bg-card/50"
            >
              <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10">
                <Mail className="size-6 text-primary" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-foreground">Email поддержка</h3>
                <p className="mt-1 text-sm text-muted-foreground">Прямая связь с поддержкой</p>
                <p className="mt-2 text-sm text-primary font-mono">support@ayeronode.pw</p>
              </div>
            </a>

            <a 
              href="https://dsc.gg/ayeronode"
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col gap-4 rounded-2xl border border-border/50 bg-card/30 p-6 transition-all hover:border-indigo-500/30 hover:bg-card/50"
            >
              <div className="flex size-12 items-center justify-center rounded-xl bg-indigo-500/10">
                <MessageCircle className="size-6 text-indigo-500" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-foreground">Discord комьюнити</h3>
                <p className="mt-1 text-sm text-muted-foreground">Чат с администрацией</p>
                <p className="mt-2 text-sm text-indigo-500 font-mono">dsc.gg/ayeronode</p>
              </div>
            </a>
          </div>

          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-border/50 bg-card/30 p-5">
            <Clock className="size-5 text-emerald-400 shrink-0" />
            <div>
              <p className="font-medium text-foreground text-sm">Время работы: круглосуточно 24/7</p>
              <p className="text-xs text-muted-foreground">Среднее время первого ответа специалиста: 15–30 минут</p>
            </div>
          </div>

          {/* Форма прямого обращения */}
          <div className="mt-12 rounded-3xl border border-border/60 bg-card/40 p-6 sm:p-8 backdrop-blur-sm">
            <div className="mb-6">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">Быстрое сообщение</span>
              <h2 className="mt-1 font-heading text-2xl font-bold text-foreground">Написать в техническую поддержку</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Отправьте вопрос через форму ниже или напишите на{" "}
                <a href="mailto:support@ayeronode.pw" className="text-primary hover:underline font-mono">
                  support@ayeronode.pw
                </a>
                . Наш ответ придёт прямо на указанную вами электронную почту.
              </p>
            </div>

            {submitted ? (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center animate-in fade-in duration-300">
                <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 mb-3">
                  <CheckCircle2 className="size-6" />
                </div>
                <h3 className="font-heading text-lg font-bold text-emerald-400">Обращение успешно отправлено!</h3>
                <p className="mt-1 text-sm text-muted-foreground max-w-md mx-auto">
                  Специалист службы поддержки уже получил ваше сообщение. Ответ с подробными инструкциями будет выслан на ваш Email.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-5 px-5 py-2 rounded-xl bg-foreground text-background text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Отправить еще одно сообщение
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                      Ваше имя (или никнейм)
                    </label>
                    <input
                      type="text"
                      placeholder="Иван"
                      value={formData.senderName}
                      onChange={(e) => setFormData({ ...formData, senderName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-background/60 border border-border/60 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                      Ваш Email <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="ivan@example.com"
                      value={formData.senderEmail}
                      onChange={(e) => setFormData({ ...formData, senderEmail: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-background/60 border border-border/60 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Тема обращения <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Например: Вопрос по тарифу Ryzen 9 7950X или настройке сервера"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background/60 border border-border/60 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Текст сообщения <span className="text-destructive">*</span>
                  </label>
                  <textarea
                    required
                    rows={5}
                    placeholder="Подробно опишите возникший вопрос или проблему..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background/60 border border-border/60 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 transition-colors resize-y"
                  />
                </div>

                <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <p className="text-[11px] text-muted-foreground/70">
                    Нажимая кнопку, вы соглашаетесь на обработку персональных данных для ответа на обращение
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-95 disabled:opacity-50 transition-all cursor-pointer shadow-lg shadow-primary/20 shrink-0"
                  >
                    {submitting ? (
                      <>
                        <div className="size-4 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" />
                        <span>Отправка...</span>
                      </>
                    ) : (
                      <>
                        <Send className="size-4" />
                        <span>Отправить в поддержку</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Регламент и объем поддержки */}
          <div className="mt-12">
            <h2 className="font-heading text-2xl font-bold text-foreground">Что включает поддержка</h2>
            <div className="mt-6 space-y-4 text-sm text-muted-foreground">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                <p className="font-medium text-emerald-600 dark:text-emerald-400">✓ Включено в поддержку:</p>
                <ul className="mt-2 ml-4 list-disc space-y-1">
                  <li>Помощь с настройкой сервера и базовой конфигурацией</li>
                  <li>Решение технических проблем хостинг-инфраструктуры</li>
                  <li>Консультации по панели управления и функционалу биллинга</li>
                  <li>Помощь с бэкапами и аварийным восстановлением</li>
                  <li>Вопросы по платежам, чекам и тарифам</li>
                </ul>
              </div>
              <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4">
                <p className="font-medium text-red-600 dark:text-red-400">✗ Не входит в базовую поддержку:</p>
                <ul className="mt-2 ml-4 list-disc space-y-1">
                  <li>Настройка и отладка стороннего пользовательского кода и плагинов</li>
                  <li>Разработка скриптов и архитектуры проектов под ключ</li>
                  <li>Администрирование игровых сообществ</li>
                  <li>Обучение программированию и системному администрированию</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Быстрые ссылки */}
          <div className="mt-12">
            <h2 className="font-heading text-2xl font-bold text-foreground">Полезные разделы</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Link 
                href="/docs"
                className="flex items-center gap-3 rounded-xl border border-border/50 bg-card/30 p-4 transition-all hover:border-primary/40 hover:bg-card/60"
              >
                <FileText className="size-5 text-primary shrink-0" />
                <span className="text-sm text-foreground font-medium">Документация</span>
              </Link>
              <Link 
                href="/status"
                className="flex items-center gap-3 rounded-xl border border-border/50 bg-card/30 p-4 transition-all hover:border-emerald-500/40 hover:bg-card/60"
              >
                <Activity className="size-5 text-emerald-400 shrink-0" />
                <span className="text-sm text-foreground font-medium">Статус сервисов</span>
              </Link>
              <Link 
                href="/faq"
                className="flex items-center gap-3 rounded-xl border border-border/50 bg-card/30 p-4 transition-all hover:border-blue-500/40 hover:bg-card/60"
              >
                <HelpCircle className="size-5 text-blue-400 shrink-0" />
                <span className="text-sm text-foreground font-medium">Частые вопросы (FAQ)</span>
              </Link>
              <Link 
                href="/terms"
                className="flex items-center gap-3 rounded-xl border border-border/50 bg-card/30 p-4 transition-all hover:border-primary/40 hover:bg-card/60"
              >
                <FileText className="size-5 text-primary shrink-0" />
                <span className="text-sm text-foreground font-medium">Пользовательское соглашение</span>
              </Link>
              <Link 
                href="/privacy"
                className="flex items-center gap-3 rounded-xl border border-border/50 bg-card/30 p-4 transition-all hover:border-primary/40 hover:bg-card/60"
              >
                <FileText className="size-5 text-primary shrink-0" />
                <span className="text-sm text-foreground font-medium">Политика конфиденциальности</span>
              </Link>
              <Link 
                href="/refund"
                className="flex items-center gap-3 rounded-xl border border-border/50 bg-card/30 p-4 transition-all hover:border-primary/40 hover:bg-card/60"
              >
                <FileText className="size-5 text-primary shrink-0" />
                <span className="text-sm text-foreground font-medium">Политика возврата</span>
              </Link>
            </div>
          </div>

        </div>
      </div>

      <Footer hideCta />
    </main>
  )
}
