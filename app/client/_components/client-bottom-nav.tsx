"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Server, Plus, Wallet, Settings } from "lucide-react"

const navItems = [
  { href: "/client", icon: LayoutDashboard, label: "Обзор", exact: true },
  { href: "/client/servers", icon: Server, label: "Серверы" },
  { href: "/client/create", icon: Plus, label: "Создать", highlight: true },
  { href: "/client/billing", icon: Wallet, label: "Баланс" },
  { href: "/client/settings", icon: Settings, label: "Настройки" },
]

export function ClientBottomNav() {
  const pathname = usePathname()

  return (
    <nav aria-label="Мобильная навигация" className="fixed bottom-3 inset-x-3 z-50 md:hidden">
      <div className="mx-auto max-w-md rounded-2xl border border-border bg-card/95 backdrop-blur-xl p-1.5 shadow-lg shadow-black/20">
        <div className="flex items-end justify-between gap-1">
          {navItems.map((item) => {
            const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href)

            if (item.highlight) {
              return (
                <Link key={item.href} href={item.href} className="flex flex-col items-center px-2 -mt-5">
                  <div className={`size-12 rounded-2xl flex items-center justify-center border shadow-md transition-colors ${
                    isActive ? "bg-foreground text-background border-foreground" : "bg-primary text-primary-foreground border-primary/20"
                  }`}>
                    <Plus className="size-5" />
                  </div>
                  <span className={`text-[10px] mt-1 font-medium ${isActive ? "text-foreground" : "text-muted-foreground"}`}>{item.label}</span>
                </Link>
              )
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex-1 flex flex-col items-center justify-center rounded-xl py-2 min-h-[52px] transition-colors ${
                  isActive ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <item.icon className="size-4.5" />
                <span className="text-[10px] mt-1 font-medium">{item.label}</span>
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
