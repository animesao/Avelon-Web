"use client"

import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { ArrowLeft, Shield, Clock, CheckCircle2, AlertTriangle, ExternalLink } from "lucide-react"

export default function SlaPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <Navbar />

      <section className="px-4 sm:px-8 md:px-16 lg:px-24 pt-28 pb-20">
        <div className="max-w-4xl mx-auto space-y-8">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors group"
            >
              <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
              <span>На главную</span>
            </Link>
          </div>

          <div className="space-y-3 border-b border-border/60 pb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 text-xs font-medium text-emerald-400">
              <Shield className="size-3.5" />
              <span>Гарантия качества</span>
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Соглашение об уровне сервиса (SLA)
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Гарантии доступности оборудования, сетевой связности и регламент технической поддержки AyeroNode.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
              <span>Редакция от: <strong>1 ноября 2026 г.</strong></span>
              <span>•</span>
              <span>Гарантированный аптайм: <strong>99.5%</strong></span>
              <span>•</span>
              <span>Сервис: <strong>ayeronode.pw</strong></span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="rounded-2xl border border-border/60 bg-card/40 p-4 space-y-1">
              <div className="text-xs text-muted-foreground">Аптайм сети</div>
              <div className="font-heading text-2xl font-bold text-emerald-400">99.5%</div>
              <div className="text-[11px] text-muted-foreground">Гарантированная доступность в месяц</div>
            </div>

            <div className="rounded-2xl border border-border/60 bg-card/40 p-4 space-y-1">
              <div className="text-xs text-muted-foreground">Скорость ответа поддержки</div>
              <div className="font-heading text-2xl font-bold text-blue-400">15-30 мин</div>
              <div className="text-[11px] text-muted-foreground">Круглосуточный мониторинг 24/7</div>
            </div>

            <div className="rounded-2xl border border-border/60 bg-card/40 p-4 space-y-1">
              <div className="text-xs text-muted-foreground">Защита от DDoS</div>
              <div className="font-heading text-2xl font-bold text-purple-400">L3 / L4 / L7</div>
              <div className="text-[11px] text-muted-foreground">Автоматическая фильтрация атак</div>
            </div>
          </div>

          <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-sm p-6 sm:p-8 space-y-8 text-sm sm:text-base leading-relaxed">
            <div className="space-y-3">
              <h2 className="font-heading text-xl font-bold text-foreground">1. Доступность инфраструктуры</h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-4">
                <p>1.1. AyeroNode гарантирует сетевую доступность оборудования на уровне не ниже <strong>99.5%</strong> в расчете на календарный месяц.</p>
                <p>1.2. Проверка доступности производится автоматическими независимыми сенсорами каждые 30 секунд. Публичные метрики доступны на странице <Link href="/status" className="text-primary underline">/status</Link>.</p>
              </div>
            </div>

            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground">2. Плановые технические работы</h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-4">
                <p>2.1. Плановые работы по модернизации оборудования и обновлению ПО проводятся преимущественно в ночные часы с минимальной нагрузкой на сеть.</p>
                <p>2.2. Сервис уведомляет Клиентов о проведении плановых работ не менее чем за 12 часов через систему уведомлений и Discord-канал.</p>
              </div>
            </div>

            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground">3. Компенсации при нарушении SLA</h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-4">
                <p>3.1. В случае превышения допустимого времени незапланированного простоя по вине Исполнителя, Клиент имеет право на получение бонусных дней аренды либо компенсации на баланс аккаунта.</p>
                <p>3.2. Компенсация рассчитывается индивидуально пропорционально длительности фактического простоя серверов.</p>
              </div>
            </div>
          </div>

          <div className="pt-4">
            <Link
              href="/status"
              className="flex items-center justify-between p-5 rounded-2xl border border-border/60 bg-card/40 hover:bg-card/70 hover:border-emerald-500/40 transition-all group"
            >
              <div className="flex items-center gap-3.5">
                <div className="size-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <Shield className="size-5" />
                </div>
                <div>
                  <div className="font-semibold text-foreground group-hover:text-emerald-400 transition-colors">
                    Проверить статус систем в реальном времени
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Текущая доступность всех игровых узлов и веб-сервисов
                  </div>
                </div>
              </div>
              <ExternalLink className="size-5 text-muted-foreground group-hover:text-emerald-400 transition-colors" />
            </Link>
          </div>
        </div>
      </section>

      <Footer hideCta />
    </main>
  )
}
