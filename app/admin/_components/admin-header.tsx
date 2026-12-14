"use client"

import Link from "next/link"
import { Logo } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"
import { 
  Settings, Users, Server, CreditCard, Database, 
  Home, Search, Activity, Cloud, Mail, LogOut, FileText,
  HardDrive, Globe, Box, X, Bell, Gift, Headphones, MapPin
} from "lucide-react"

export type Tab = "dashboard" | "users" | "servers" | "plans" | "vds-stock" | "locations" | "promos" | "pterodactyl" | "vmmanager" | "dedicated" | "domains" | "storagebox" | "status" | "support" | "smtp" | "logs" | "notifications" | "settings"

interface NavItem {
  id: Tab
  icon: React.ComponentType<{ className?: string }>
  label: string
}

interface AdminHeaderProps {
  activeTab: Tab
  setActiveTab: (tab: Tab) => void
  searchQuery: string
  setSearchQuery: (query: string) => void
}

export const navItems: NavItem[] = [
  { id: "dashboard", icon: Home, label: "Обзор" },
  { id: "users", icon: Users, label: "Пользователи" },
  { id: "servers", icon: Server, label: "Серверы" },
  { id: "plans", icon: CreditCard, label: "Тарифы" },
  { id: "vds-stock", icon: Cloud, label: "VDS склад" },
  { id: "locations", icon: MapPin, label: "Локации" },
  { id: "promos", icon: Gift, label: "Промокоды" },
  { id: "pterodactyl", icon: Database, label: "Pterodactyl" },
  { id: "vmmanager", icon: Cloud, label: "VmManager" },
  { id: "dedicated", icon: HardDrive, label: "Дедики" },
  { id: "domains", icon: Globe, label: "Домены" },
  { id: "storagebox", icon: Box, label: "StorageBox" },
  { id: "status", icon: Activity, label: "Статус" },
  { id: "support", icon: Headphones, label: "Поддержка" },
  { id: "smtp", icon: Mail, label: "SMTP" },
  { id: "logs", icon: FileText, label: "Логи" },
  { id: "notifications", icon: Bell, label: "Уведомления" },
  { id: "settings", icon: Settings, label: "Настройки" },
]

export function AdminHeader({ activeTab, setActiveTab, searchQuery, setSearchQuery }: AdminHeaderProps) {
  return (
    <header className="fixed top-3 inset-x-0 z-50 px-3 sm:px-6 pointer-events-none animate-in fade-in slide-in-from-top-3 duration-300">
      <div className="w-full max-w-[1680px] mx-auto flex items-center justify-between gap-3">
        {/* Левый блок: Логотип + Навигационные вкладки */}
        <div className="flex items-center gap-1.5 rounded-2xl border border-border/70 bg-background/85 p-1.5 shadow-xl backdrop-blur-md pointer-events-auto min-w-0 max-w-[calc(100vw-300px)] lg:max-w-none overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <Link href="/" className="flex items-center gap-2 pl-2 pr-1.5 py-1 hover:scale-105 transition-transform duration-200 shrink-0">
            <Logo className="size-6 text-foreground" />
            <span className="font-heading font-bold text-sm text-foreground hidden sm:block">AyeroNode</span>
            <span className="px-1.5 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[10px] font-semibold tracking-wider uppercase">
              Admin
            </span>
          </Link>
          
          <div className="h-5 w-px bg-border/60 mx-1 shrink-0" />
          
          <div className="flex items-center gap-1 shrink-0">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-all duration-200 shrink-0 cursor-pointer ${
                  activeTab === item.id
                    ? "bg-foreground text-background font-semibold shadow-sm scale-[1.02]"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                }`}
              >
                <item.icon className="size-3.5" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
        
        {/* Правый блок: Поиск + Тема + Выход */}
        <div className="flex items-center gap-2 rounded-2xl border border-border/70 bg-background/85 p-1.5 shadow-xl backdrop-blur-md pointer-events-auto shrink-0 ml-auto">
          <div className="relative flex items-center">
            <Search className="size-3.5 absolute left-3 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              placeholder="Поиск..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-28 sm:w-44 pl-8 pr-7 py-1.5 rounded-xl bg-card/60 border border-border/40 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/30 focus:bg-card transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2 text-muted-foreground hover:text-foreground cursor-pointer"
                title="Очистить"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
          
          <div className="h-5 w-px bg-border/60" />
          
          <ThemeToggle />
          
          <div className="h-5 w-px bg-border/60" />
          
          <Link
            href="/client"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-all hover:scale-[1.02]"
            title="Перейти в клиентскую панель"
          >
            <LogOut className="size-3.5" />
            <span className="hidden sm:inline">Панель</span>
          </Link>
        </div>
      </div>
    </header>
  )
}
