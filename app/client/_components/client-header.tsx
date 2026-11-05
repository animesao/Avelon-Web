"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ThemeToggle } from "@/components/theme-toggle"
import { NotificationsDropdown } from "@/components/notifications-dropdown"
import { Logo } from "@/components/logo"
import { Server, Plus, Settings, LogOut, LayoutDashboard, Wallet, Shield } from "lucide-react"
import { User } from "./types"

interface ClientHeaderProps {
  user: User
  onLogout: () => void
}

const navItems = [
  { href: "/client", icon: LayoutDashboard, label: "Обзор", exact: true },
  { href: "/client/servers", icon: Server, label: "Серверы" },
  { href: "/client/create", icon: Plus, label: "Создать" },
  { href: "/client/billing", icon: Wallet, label: "Финансы" },
  { href: "/client/settings", icon: Settings, label: "Настройки" },
]

export function ClientHeader({ user, onLogout }: ClientHeaderProps) {
  const pathname = usePathname()

  return (
    <nav className="fixed top-3 left-1/2 z-50 -translate-x-1/2 w-[calc(100%-1.25rem)] sm:w-auto max-w-fit mx-auto animate-in fade-in slide-in-from-top-3 duration-300">
      <div className="flex items-center gap-1 sm:gap-1.5 rounded-2xl border border-border/70 bg-card/85 backdrop-blur-xl p-1.5 shadow-2xl">
        
        {/* Логотип */}
        <Link
          href="/"
          className="flex items-center gap-2 pl-2 pr-1.5 py-1 hover:scale-105 transition-transform duration-200 shrink-0"
        >
          <Logo className="size-6 text-foreground shrink-0" />
          <span className="font-heading font-bold text-sm tracking-tight text-foreground hidden sm:block">
            AyeroNode
          </span>
        </Link>

        {/* Разделитель (только на экранах md+) */}
        <div className="h-4 w-px bg-border/60 mx-0.5 shrink-0 hidden md:block" />

        {/* Навигационные вкладки (только для md+, на мобильных вынесены в ClientBottomNav) */}
        <div className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-foreground text-background font-semibold shadow-sm scale-[1.02]"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                }`}
              >
                <item.icon className="size-3.5 shrink-0" />
                <span className="hidden lg:inline">{item.label}</span>
              </Link>
            )
          })}
        </div>

        {/* Разделитель */}
        <div className="h-4 w-px bg-border/60 mx-0.5 shrink-0" />

        {/* Баланс счёта */}
        <Link
          href="/client/billing"
          className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold bg-accent/40 border border-border/50 text-foreground hover:bg-accent hover:border-foreground/20 transition-all duration-200 hover:scale-[1.02] shadow-sm shrink-0"
          title="Пополнить баланс"
        >
          <Wallet className="size-3.5 text-emerald-400 shrink-0" />
          <span className="font-semibold tabular-nums tracking-tight">{user.balance.toFixed(0)} ₽</span>
        </Link>

        {/* Колокольчик уведомлений */}
        <NotificationsDropdown />

        {/* Переключатель темы */}
        <ThemeToggle />

        {/* Кнопка Админ (только для роли ADMIN) */}
        {user.role === "ADMIN" && (
          <Link
            href="/admin"
            className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20 hover:bg-amber-500/20 transition-all duration-200 hover:scale-[1.02] shrink-0"
            title="Панель администратора"
          >
            <Shield className="size-3.5" />
            <span className="hidden lg:inline">Админ</span>
          </Link>
        )}

        {/* Разделитель перед выходом */}
        <div className="h-4 w-px bg-border/60 mx-0.5 shrink-0" />

        {/* Кнопка выхода */}
        <button
          onClick={onLogout}
          className="size-8 rounded-xl flex items-center justify-center text-red-400 bg-red-500/10 hover:bg-red-500/20 transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer shrink-0"
          title="Выйти"
        >
          <LogOut className="size-3.5" />
        </button>
      </div>
    </nav>
  )
}
