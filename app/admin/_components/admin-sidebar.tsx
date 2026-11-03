"use client"

import Link from "next/link"
import { Logo } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"
import { 
  LogOut, Search, X, ArrowLeft
} from "lucide-react"
import { navItems, type Tab } from "./admin-header"

interface AdminSidebarProps {
  activeTab: Tab
  setActiveTab: (tab: Tab) => void
  searchQuery: string
  setSearchQuery: (query: string) => void
  mobileOpen: boolean
  setMobileOpen: (open: boolean) => void
}

export function AdminSidebar({
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
  mobileOpen,
  setMobileOpen,
}: AdminSidebarProps) {
  return (
    <>
      {/* Мобильная подложка */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
        />
      )}

      {/* Сайдбар слева */}
      <aside
        className={`fixed left-0 top-0 h-screen w-64 border-r border-border/70 bg-card/70 backdrop-blur-xl z-50 flex flex-col transition-transform duration-300 ease-in-out ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Шапка сайдбара: Логотип и бейдж */}
        <div className="p-4 border-b border-border/50 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 hover:scale-105 transition-transform duration-200">
            <Logo className="size-7 text-foreground shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-heading font-bold text-base text-foreground tracking-tight">AyeroNode</span>
                <span className="px-1.5 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[10px] font-semibold tracking-wider uppercase">
                  Admin
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground/70 truncate">Панель управления</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden size-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Поиск */}
        <div className="p-3 border-b border-border/40">
          <div className="relative flex items-center">
            <Search className="size-3.5 absolute left-3 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              placeholder="Быстрый поиск..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-7 py-2 rounded-xl bg-accent/40 border border-border/40 text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/30 focus:bg-accent/60 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 text-muted-foreground hover:text-foreground cursor-pointer"
                title="Очистить"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
        </div>

        {/* Список вкладок навигации */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto [scrollbar-width:thin] [-ms-overflow-style:none]">
          <div className="text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-wider px-2 py-1 mb-1">
            Разделы управления
          </div>
          {navItems.map((item) => {
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id)
                  setMobileOpen(false)
                }}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition-all duration-200 cursor-pointer text-left ${
                  isActive
                    ? "bg-foreground text-background font-semibold shadow-sm scale-[1.01]"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-foreground hover:scale-[1.01]"
                }`}
              >
                <item.icon className="size-4 shrink-0" />
                <span className="truncate flex-1">{item.label}</span>
                {isActive && (
                  <span className="size-1.5 rounded-full bg-background shrink-0" />
                )}
              </button>
            )
          })}
        </nav>

        {/* Подвал сайдбара */}
        <div className="p-3 border-t border-border/50 space-y-2 bg-card/20">
          <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-accent/30 text-xs text-muted-foreground">
            <span>Оформление</span>
            <ThemeToggle />
          </div>

          <Link
            href="/client"
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium bg-accent/40 hover:bg-accent text-foreground transition-all hover:scale-[1.01]"
            title="Перейти в клиентскую панель"
          >
            <span className="flex items-center gap-2">
              <ArrowLeft className="size-3.5" />
              Клиентская панель
            </span>
            <span className="text-[10px] text-muted-foreground font-mono">/client</span>
          </Link>
        </div>
      </aside>
    </>
  )
}
