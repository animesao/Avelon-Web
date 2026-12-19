"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ThemeToggle } from "@/components/theme-toggle"
import { NotificationsDropdown } from "@/components/notifications-dropdown"
import { Logo } from "@/components/logo"
import { Server, Plus, Settings, LogOut, LayoutDashboard, Wallet, Shield, Globe } from "lucide-react"
import { User } from "./types"

interface ClientHeaderProps {
  user: User
  onLogout: () => void
}

const navItems = [
  { href: "/client", icon: LayoutDashboard, label: "Обзор", exact: true },
  { href: "/client/servers", icon: Server, label: "Серверы" },
  { href: "/client/create", icon: Plus, label: "Создать" },
  { href: "/client/billing", icon: Wallet, label: "Баланс" },
  { href: "/client/settings", icon: Settings, label: "Настройки" },
]

export function ClientHeader({ user, onLogout }: ClientHeaderProps) {
  const pathname = usePathname()

  return (
    <header className="fixed top-0 inset-x-0 z-50 px-3 sm:px-6 pt-3">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card/90 backdrop-blur-xl px-3 sm:px-4 py-2.5 shadow-lg shadow-black/10">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <Logo className="size-7 text-card-foreground shrink-0" />
              <div className="hidden sm:block leading-none">
                <div className="font-heading font-bold text-sm text-card-foreground">AyeroNode</div>
                <div className="text-[10px] text-muted-foreground mt-1">Личный кабинет</div>
              </div>
            </Link>

            <div className="hidden md:block h-6 w-px bg-border shrink-0" />

            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent"
                    }`}
                  >
                    <item.icon className="size-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </nav>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              href="/client/billing"
              className="hidden sm:flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold bg-muted/60 border border-border text-foreground hover:bg-accent transition-colors"
              title="Баланс"
            >
              <Wallet className="size-4 text-emerald-500 shrink-0" />
              <span className="tabular-nums">{user.balance.toFixed(0)} ₽</span>
            </Link>

            {user.role === "ADMIN" && (
              <Link
                href="/admin"
                className="hidden sm:flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20 hover:bg-amber-500/15 transition-colors"
                title="Админ-панель"
              >
                <Shield className="size-4" />
                <span className="hidden lg:inline">Админ</span>
              </Link>
            )}

            <ThemeToggle />
            <NotificationsDropdown />

            <Link
              href="/"
              className="hidden lg:flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              title="На сайт"
            >
              <Globe className="size-4" />
              <span>Сайт</span>
            </Link>

            <button
              onClick={onLogout}
              className="size-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
              title="Выйти"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>

        <div className="md:hidden mt-2 flex items-center justify-between gap-2 px-1">
          <div className="text-sm font-medium text-foreground">
            {navItems.find((item) => (item.exact ? pathname === item.href : pathname.startsWith(item.href)))?.label || "Кабинет"}
          </div>
          <Link
            href="/client/billing"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold bg-muted/60 border border-border text-foreground"
          >
            <Wallet className="size-3.5 text-emerald-500" />
            <span className="tabular-nums">{user.balance.toFixed(0)} ₽</span>
          </Link>
        </div>
      </div>
    </header>
  )
}
