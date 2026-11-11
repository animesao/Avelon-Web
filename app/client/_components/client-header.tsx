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
  { href: "/client/billing", icon: Wallet, label: "Финансы" },
  { href: "/client/settings", icon: Settings, label: "Настройки" },
]

export function ClientHeader({ user, onLogout }: ClientHeaderProps) {
  const pathname = usePathname()

  return (
    <nav className="fixed top-3 left-1/2 z-50 -translate-x-1/2 w-[calc(100%-1.25rem)] sm:w-auto max-w-fit mx-auto animate-in fade-in slide-in-from-top-3 duration-300">
      <div className="flex items-center gap-1 sm:gap-1.5 rounded-2xl border border-white/[0.08] bg-[#07090e]/95 backdrop-blur-2xl p-1.5 shadow-2xl shadow-black/60">
        
        {/* Логотип */}
        <Link
          href="/"
          className="flex items-center gap-2 pl-2 pr-1.5 py-1 hover:scale-105 transition-transform duration-200 shrink-0"
        >
          <Logo className="size-6 text-white shrink-0" />
          <span className="font-heading font-bold text-sm tracking-tight text-white hidden sm:block">
            AyeroNode
          </span>
        </Link>

        {/* Разделитель (только на экранах md+) */}
        <div className="h-4 w-px bg-white/[0.08] mx-0.5 shrink-0 hidden md:block" />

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
                    ? "bg-white/[0.08] text-white font-semibold border border-white/[0.1] shadow-sm"
                    : "text-zinc-400 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                <item.icon className="size-3.5 shrink-0" />
                <span className="hidden lg:inline">{item.label}</span>
              </Link>
            )
          })}
        </div>

        {/* Разделитель */}
        <div className="h-4 w-px bg-white/[0.08] mx-0.5 shrink-0" />

        {/* Переключатель темы */}
        <ThemeToggle />

        {/* Разделитель перед колокольчиком */}
        <div className="h-4 w-px bg-white/[0.08] mx-0.5 shrink-0" />

        {/* Колокольчик уведомлений */}
        <NotificationsDropdown />

        {/* Разделитель перед балансом */}
        <div className="h-4 w-px bg-white/[0.08] mx-0.5 shrink-0" />

        {/* Баланс счёта */}
        <Link
          href="/client/billing"
          className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold bg-white/[0.03] border border-white/[0.08] text-white hover:bg-white/[0.06] hover:border-white/20 transition-all duration-200 hover:scale-[1.02] shadow-sm shrink-0 font-mono"
          title="Пополнить баланс"
        >
          <Wallet className="size-3.5 text-emerald-400 shrink-0" />
          <span className="font-semibold tabular-nums tracking-tight">{user.balance.toFixed(0)} ₽</span>
        </Link>

        {/* Кнопка Админ (только для роли ADMIN) */}
        {user.role === "ADMIN" && (
          <Link
            href="/admin"
            className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 transition-all duration-200 hover:scale-[1.02] shrink-0 font-mono"
            title="Панель администратора"
          >
            <Shield className="size-3.5" />
            <span className="hidden lg:inline">Админ</span>
          </Link>
        )}

        {/* Кнопка На сайт */}
        <Link
          href="/"
          className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold bg-white text-black hover:bg-zinc-200 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] shadow-sm shrink-0 font-heading"
          title="Перейти на главную страницу сайта"
        >
          <Globe className="size-3.5 shrink-0" />
          <span className="hidden sm:inline">На сайт</span>
        </Link>

        {/* Кнопка выхода */}
        <button
          onClick={onLogout}
          className="size-8 sm:size-9 rounded-xl flex items-center justify-center text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer shrink-0"
          title="Выйти из аккаунта"
        >
          <LogOut className="size-3.5" />
        </button>
      </div>
    </nav>
  )
}
