"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { Logo } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"
import {
  Settings, Users, Server, Database,
  Home, Search, Activity, Cloud, Mail, FileText,
  HardDrive, Globe, Box, X, Bell, Gift, Headphones, MapPin,
  CalendarClock, ArrowLeft, Menu, Shield, LogOut,
} from "lucide-react"
import { isStaffRole, roleLabel } from "@/lib/roles"

export type Tab = "dashboard" | "users" | "servers" | "expiring" | "plans" | "vds-stock" | "locations" | "promos" | "pterodactyl" | "vmmanager" | "dedicated" | "domains" | "storagebox" | "status" | "support" | "smtp" | "logs" | "notifications" | "settings"

export interface NavItem {
  id: Tab
  icon: React.ComponentType<{ className?: string }>
  label: string
  description?: string
  adminOnly?: boolean
}

interface NavGroup {
  id: string
  label: string
  items: NavItem[]
}

interface AdminHeaderProps {
  activeTab: Tab
  setActiveTab: (tab: Tab) => void
  searchQuery: string
  setSearchQuery: (query: string) => void
  supportUnread?: number
  userRole?: string
  role?: string
  onLogout?: () => void
}

const navItems: NavItem[] = [
  { id: "dashboard", icon: Home, label: "Обзор", description: "Сводка и метрики" },
  { id: "users", icon: Users, label: "Пользователи", description: "Аккаунты и доступы" },
  { id: "servers", icon: Server, label: "Серверы", description: "Игровые серверы" },
  { id: "expiring", icon: CalendarClock, label: "Истекающие", description: "Скоро окончание срока" },
  { id: "plans", icon: Database, label: "Тарифы", description: "Планы и цены" },
  { id: "vds-stock", icon: HardDrive, label: "VDS Stock", description: "Остатки VDS" },
  { id: "locations", icon: MapPin, label: "Локации", description: "Локации и узлы" },
  { id: "promos", icon: Gift, label: "Промокоды", description: "Скидки и акции" },
  { id: "pterodactyl", icon: Database, label: "Pterodactyl", description: "Панель игр" },
  { id: "status", icon: Activity, label: "Статусы", description: "Мониторинг сервисов" },
  { id: "smtp", icon: Mail, label: "SMTP", description: "Почта" },
  { id: "dedicated", icon: HardDrive, label: "Выделенные", description: "Dedicated" },
  { id: "domains", icon: Globe, label: "Домены", description: "Доменные зоны" },
  { id: "storagebox", icon: Box, label: "StorageBox", description: "Хранилища" },
  { id: "support", icon: Headphones, label: "Поддержка", description: "Тикеты" },
  { id: "logs", icon: FileText, label: "Логи", description: "Действия админов", adminOnly: true },
  { id: "notifications", icon: Bell, label: "Уведомления", description: "Рассылки", adminOnly: true },
  { id: "settings", icon: Settings, label: "Настройки", description: "Система", adminOnly: true },
]

const navGroups: NavGroup[] = [
  { id: "main", label: "Главное", items: navItems.filter((i) => ["dashboard", "support"].includes(i.id)) },
  { id: "clients", label: "Клиенты", items: navItems.filter((i) => ["users", "servers", "expiring", "notifications"].includes(i.id)) },
  { id: "catalog", label: "Каталог", items: navItems.filter((i) => ["plans", "vds-stock", "locations", "promos"].includes(i.id)) },
  { id: "infra", label: "Инфраструктура", items: navItems.filter((i) => ["pterodactyl", "status", "smtp", "dedicated", "domains", "storagebox"].includes(i.id)) },
  { id: "system", label: "Система", items: navItems.filter((i) => ["logs", "settings"].includes(i.id)) },
]

function visibleForRole(item: NavItem, userRole?: string) {
  if (item.adminOnly && userRole !== "ADMIN") return false
  if (userRole === "CURATOR" && ["logs", "settings", "notifications"].includes(item.id)) return false
  if (userRole === "SUPPORT") return item.id === "support"
  return true
}

export function AdminHeader({
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
  supportUnread = 0,
  userRole,
  role,
  onLogout,
}: AdminHeaderProps) {
  const resolvedRole = userRole || role
  const [mobileOpen, setMobileOpen] = useState(false)
  const isAdmin = resolvedRole === "ADMIN"
  const groups = useMemo(() => navGroups
    .map((g) => ({ ...g, items: g.items.filter((item) => visibleForRole(item, resolvedRole)) }))
    .filter((g) => g.items.length > 0), [resolvedRole])

  const activeItem = navItems.find((item) => item.id === activeTab)

  const Nav = ({ mobile = false }: { mobile?: boolean }) => (
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group.id}>
          <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/70">
            {group.label}
          </div>
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon
              const active = activeTab === item.id
              const showBadge = item.id === "support" && supportUnread > 0
              return (
                <button
                  key={item.id}
                  onClick={() => { setActiveTab(item.id); if (mobile) setMobileOpen(false) }}
                  className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors cursor-pointer ${
                    active
                      ? "bg-foreground text-background shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  }`}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="flex-1 text-left font-medium">{item.label}</span>
                  {showBadge && (
                    <span className={`min-w-5 h-5 px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${
                      active ? "bg-background text-foreground" : "bg-red-500 text-white"
                    }`}>
                      {supportUnread > 9 ? "9+" : supportUnread}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )

  return (
    <>
      <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-72 flex-col border-r border-border bg-card/60 backdrop-blur-xl">
        <div className="px-5 py-5 border-b border-border">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="flex items-center gap-3 min-w-0">
              <Logo className="size-8 text-card-foreground shrink-0" />
              <div className="min-w-0">
                <div className="font-heading font-bold text-foreground leading-none">AyeroNode</div>
                <div className="text-xs text-muted-foreground mt-1">Админ-панель</div>
              </div>
            </Link>
            <ThemeToggle />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          <Nav />
        </div>

        <div className="p-4 border-t border-border space-y-3">
          <div className="rounded-xl bg-accent/50 border border-border px-3 py-3">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Shield className="size-4 text-primary" />
              {roleLabel(resolvedRole)}
            </div>
            <div className="text-xs text-muted-foreground mt-1">Доступ по роли</div>
          </div>
          <div className="flex gap-2">
            <Link href="/client" className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">
              <ArrowLeft className="size-4" /> Кабинет
            </Link>
            {onLogout && (
              <button onClick={onLogout} className="inline-flex items-center justify-center rounded-xl border border-border px-3 py-2 text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer" title="Выйти">
                <LogOut className="size-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      <div className="lg:hidden sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur-xl">
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <button onClick={() => setMobileOpen(true)} className="size-10 rounded-xl border border-border flex items-center justify-center text-foreground cursor-pointer">
            <Menu className="size-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-foreground truncate">{activeItem?.label || "Админка"}</div>
            <div className="text-[11px] text-muted-foreground truncate">{activeItem?.description || "Управление"}</div>
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            {onLogout && (
              <button onClick={onLogout} className="size-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-red-400 hover:bg-red-500/10 cursor-pointer">
                <LogOut className="size-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-[60]">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[min(320px,calc(100vw-24px))] bg-card border-r border-border p-4 overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Logo className="size-7 text-card-foreground" />
                <span className="font-heading font-bold text-foreground">AyeroNode</span>
              </div>
              <button onClick={() => setMobileOpen(false)} className="size-9 rounded-xl border border-border flex items-center justify-center cursor-pointer">
                <X className="size-4" />
              </button>
            </div>
            <Nav mobile />
          </div>
        </div>
      )}
    </>
  )
}
