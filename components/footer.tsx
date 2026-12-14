"use client"

import Link from "next/link"
import { Mail, Server, ArrowRight } from "lucide-react"

function DiscordIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
    </svg>
  )
}

export function Footer({ hideCta = false }: { hideCta?: boolean } = {}) {
  const currentYear = new Date().getFullYear()
  
  return (
    <footer className="relative border-t border-border bg-card backdrop-blur-2xl">
      <div className="px-4 sm:px-8 py-12 sm:py-16 md:px-16 lg:px-24 max-w-[1320px] mx-auto">
        {/* Призыв к действию перед футером */}
        {!hideCta && (
          <div className="relative mb-12 sm:mb-16 rounded-3xl border border-border bg-surface/90 p-6 sm:p-10 backdrop-blur-xl shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden">
            {/* Сетка на фоне */}
            <div 
              className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none opacity-40" 
              aria-hidden="true" 
            />

            <div className="text-center md:text-left relative z-10">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-mono text-emerald-400 mb-3">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Мгновенное развертывание 24/7</span>
              </div>
              <h3 className="font-heading text-xl sm:text-2xl md:text-3xl font-bold text-card-foreground tracking-tight">
                Готовы запустить свой сервер?
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-muted-foreground max-w-lg leading-relaxed">
                Автоматическая выдача ресурсов сразу после подтверждения оплаты. Начните прямо сейчас без задержек.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 relative z-10 w-full md:w-auto">
              <button 
                onClick={() => document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth" })}
                className="w-full sm:w-auto rounded-xl bg-primary px-6 py-3 text-xs sm:text-sm font-semibold text-primary-foreground transition-all duration-200 hover:bg-primary/90 hover:scale-[1.02] active:scale-[0.98] shadow-lg flex items-center justify-center gap-2 cursor-pointer font-heading"
              >
                <span>Выбрать тариф</span>
                <ArrowRight className="size-4" />
              </button>
              <Link
                href="/client"
                className="w-full sm:w-auto rounded-xl border border-border bg-muted px-6 py-3 text-xs sm:text-sm font-semibold text-foreground hover:bg-accent hover:text-foreground hover:border-border hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center font-heading"
              >
                Личный кабинет
              </Link>
            </div>
          </div>
        )}

        {/* Сетка футера */}
        <div className="grid gap-10 grid-cols-2 md:grid-cols-4 lg:grid-cols-5">
          {/* Бренд */}
          <div className="col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <div className="size-9 rounded-xl bg-muted border border-border flex items-center justify-center group-hover:scale-105 group-hover:border-border transition-all duration-200">
                <Server className="size-4.5 text-card-foreground" />
              </div>
              <span className="font-heading text-lg font-bold tracking-tight text-card-foreground">
                AyeroNode<span className="text-muted-foreground">.pw</span>
              </span>
            </Link>
            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-muted-foreground max-w-sm">
              Игровой и VDS хостинг нового поколения. Сверхмощные процессоры, скоростные NVMe Gen4 накопители и фильтрация DDoS-атак.
            </p>

            <div className="mt-5 flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-xs font-mono text-muted-foreground">
                Статус сети: <span className="text-emerald-400 font-semibold">100% Онлайн</span>
              </span>
            </div>
          </div>

          {/* Навигация */}
          <div>
            <h4 className="mb-4 text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground">
              Навигация
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li>
                <Link href="/docs" className="text-muted-foreground hover:text-foreground transition-colors">
                  Документация
                </Link>
              </li>
              <li>
                <Link href="/status" className="text-muted-foreground hover:text-foreground transition-colors">
                  Статус систем
                </Link>
              </li>
              <li>
                <Link href="/faq" className="text-muted-foreground hover:text-foreground transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/support" className="text-muted-foreground hover:text-foreground transition-colors">
                  Поддержка
                </Link>
              </li>
            </ul>
          </div>

          {/* Правовая информация */}
          <div>
            <h4 className="mb-4 text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground">
              Правовое
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li>
                <Link href="/terms" className="text-muted-foreground hover:text-foreground transition-colors">
                  Соглашение
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="text-muted-foreground hover:text-foreground transition-colors">
                  Конфиденциальность
                </Link>
              </li>
              <li>
                <Link href="/refund" className="text-muted-foreground hover:text-foreground transition-colors">
                  Возврат средств
                </Link>
              </li>
              <li>
                <Link href="/offer" className="text-muted-foreground hover:text-foreground transition-colors">
                  Оферта
                </Link>
              </li>
            </ul>
          </div>

          {/* Контакты */}
          <div className="col-span-2 sm:col-span-1">
            <h4 className="mb-4 text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground">
              Контакты
            </h4>
            <div className="space-y-2.5">
              <a 
                href="mailto:support@ayeronode.pw" 
                className="flex items-center gap-2.5 rounded-xl border border-border bg-muted p-2.5 hover:border-border hover:bg-accent transition-all text-xs group"
              >
                <Mail className="size-4 text-muted-foreground group-hover:text-foreground shrink-0 transition-colors" />
                <span className="text-muted-foreground group-hover:text-foreground truncate transition-colors">support@ayeronode.pw</span>
              </a>

              <a 
                href="https://dsc.gg/ayeronode" 
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-xl border border-border bg-muted p-2.5 hover:border-border hover:bg-accent transition-all text-xs group"
              >
                <DiscordIcon className="size-4 text-indigo-400 shrink-0" />
                <span className="text-muted-foreground group-hover:text-foreground transition-colors">Discord Сервер</span>
              </a>
            </div>
          </div>
        </div>

        {/* Копирайт и проверочные данные для банка */}
        <div className="mt-12 border-t border-border pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-center sm:text-left">
            <p>© 2025{currentYear > 2025 ? `-${currentYear}` : ''} AyeroNode.pw. Все права защищены.</p>
            <span className="hidden sm:inline text-border">•</span>
            <p>Самозанятый Носов Роман Александрович • ИНН 590852703889</p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] text-muted-foreground font-mono">Эквайринг Platega</span>
            <span className="px-2.5 py-0.5 rounded-full bg-muted border border-border text-[10px] font-mono text-muted-foreground">
              platega.io
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
