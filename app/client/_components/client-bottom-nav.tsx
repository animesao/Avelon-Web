"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Server, Plus, Wallet, Settings } from "lucide-react"

const navItems = [
  { href: "/client", icon: LayoutDashboard, label: "Обзор", exact: true },
  { href: "/client/servers", icon: Server, label: "Серверы" },
  { href: "/client/create", icon: Plus, label: "Создать", highlight: true },
  { href: "/client/billing", icon: Wallet, label: "Финансы" },
  { href: "/client/settings", icon: Settings, label: "Настройки" },
]

export function ClientBottomNav() {
  const pathname = usePathname()

  return (
    <nav 
      aria-label="Мобильная навигация" 
      className="fixed bottom-3 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-50 sm:w-full sm:max-w-md md:hidden"
    >
      <div className="flex items-center justify-around gap-1 rounded-2xl border border-border/80 bg-card/90 backdrop-blur-2xl p-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.45)]">
        {navItems.map((item) => {
          const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href)

          if (item.highlight) {
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group relative flex flex-col items-center justify-center -my-3 focus:outline-none"
              >
                <div 
                  className={`size-12 rounded-2xl flex items-center justify-center transition-all duration-300 shadow-lg ${
                    isActive
                      ? "bg-primary text-primary-foreground shadow-primary/30 scale-105"
                      : "bg-foreground text-background shadow-foreground/20 hover:scale-105 active:scale-95"
                  }`}
                >
                  <Plus className="size-6 stroke-[2.5]" />
                </div>
                <span className={`text-[10px] font-semibold mt-1 transition-colors ${
                  isActive ? "text-foreground font-bold" : "text-muted-foreground group-hover:text-foreground"
                }`}>
                  {item.label}
                </span>
              </Link>
            )
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex-1 flex flex-col items-center justify-center py-1.5 px-2 rounded-xl transition-all duration-200 min-h-[44px] ${
                isActive
                  ? "bg-accent/80 text-foreground font-bold shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/40 active:scale-95"
              }`}
            >
              <item.icon className={`size-4.5 transition-transform duration-200 ${isActive ? "scale-110" : ""}`} />
              <span className="text-[10px] font-medium tracking-tight mt-0.5">
                {item.label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
