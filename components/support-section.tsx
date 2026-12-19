"use client"

import Link from "next/link"
import { ChevronRight, LifeBuoy, Mail } from "lucide-react"

function DiscordIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  )
}

const rows = [
  {
    title: "Личный кабинет",
    description: "Создать тикет и посмотреть ответы поддержки",
    href: "/client/billing",
    external: false,
    icon: LifeBuoy,
    iconClass: "bg-violet-500/15 border-violet-500/25 text-violet-400",
  },
  {
    title: "Discord-сообщество",
    description: "Живое общение, анонсы и быстрые ответы",
    href: "https://dsc.gg/ayeronode",
    external: true,
    icon: DiscordIcon,
    iconClass: "bg-indigo-500/15 border-indigo-500/25 text-indigo-400",
  },
  {
    title: "support@ayeronode.pw",
    description: "Среднее время ответа — 15 минут",
    href: "mailto:support@ayeronode.pw",
    external: false,
    icon: Mail,
    iconClass: "bg-emerald-500/15 border-emerald-500/25 text-emerald-400",
  },
]

export function SupportSection() {
  return (
    <section id="support" className="relative scroll-mt-24 px-3 py-12 sm:px-4 sm:py-20 lg:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 text-center sm:mb-10">
          <h2 className="font-heading text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl md:text-5xl">
            Поддержка
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
            Возникли вопросы? Мы на связи — поможем с запуском, настройкой и решением любых задач.
          </p>
        </div>

        <div className="space-y-3">
          {rows.map((row) => {
            const Icon = row.icon
            const content = (
              <>
                <div className={`flex size-12 shrink-0 items-center justify-center rounded-2xl border ${row.iconClass}`}>
                  <Icon className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-heading text-sm font-bold text-foreground sm:text-base">{row.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground sm:text-xs">{row.description}</p>
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
              </>
            )

            const className =
              "group flex items-center gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5 transition-all hover:border-white/20 hover:bg-accent"

            return row.external ? (
              <a
                key={row.title}
                href={row.href}
                target="_blank"
                rel="noopener noreferrer"
                className={className}
              >
                {content}
              </a>
            ) : (
              <Link key={row.title} href={row.href} className={className}>
                {content}
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
