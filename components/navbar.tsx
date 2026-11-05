"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ThemeToggle } from "@/components/theme-toggle"
import { NotificationsDropdown } from "@/components/notifications-dropdown"
import { AuthModal } from "@/components/auth-modal"
import { Logo } from "@/components/logo"
import { FileText, LogIn, HelpCircle, Wallet, Shield, ChevronDown, Server, Code, Cloud, LayoutDashboard, Activity } from "lucide-react"

function DiscordIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
    </svg>
  )
}

interface UserData {
  id: string
  email: string
  name: string | null
  balance: number
  role: string
}

const services = [
  { name: "Minecraft", icon: Server, href: "/#pricing?type=game", type: "game" },
  { name: "Coding", icon: Code, href: "/#pricing?type=coding", type: "coding" },
  { name: "VDS", icon: Cloud, href: "/#pricing?type=vds", type: "vds" },
]

export function Navbar() {
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [user, setUser] = useState<UserData | null>(null)
  const [authDisabled, setAuthDisabled] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)
  const [servicesOpen, setServicesOpen] = useState(false)
  const servicesRef = useRef<HTMLDivElement>(null)
  const [docsOpen, setDocsOpen] = useState(false)
  const docsRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  const [serviceCategories, setServiceCategories] = useState<Array<{ name: string; type: string }>>([
    { name: "Minecraft", type: "game" },
    { name: "Coding", type: "coding" },
    { name: "VDS", type: "vds" },
  ])

  useEffect(() => {
    checkAuth()
    loadCategories()
  }, [])

  const loadCategories = async () => {
    try {
      const res = await fetch('/api/public/plans')
      if (res.ok) {
        const data = await res.json()
        if (data.categories && Array.isArray(data.categories)) {
          const visible = data.categories
            .filter((c: any) => c.visible !== false)
            .sort((a: any, b: any) => a.order - b.order)
            .map((c: any) => ({
              name: c.name,
              type: c.key.toLowerCase()
            }))
          if (visible.length > 0) {
            setServiceCategories(visible)
          }
        }
      }
    } catch {}
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (servicesRef.current && !servicesRef.current.contains(event.target as Node)) {
        setServicesOpen(false)
      }
      if (docsRef.current && !docsRef.current.contains(event.target as Node)) {
        setDocsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/me')
      if (res.ok) {
        const data = await res.json()
        if (data.user?.id === 'public') {
          setAuthDisabled(true)
          setUser(null)
        } else {
          setUser(data.user)
        }
      }
    } catch {}
    setAuthChecked(true)
  }

  const handleAuthSuccess = () => {
    checkAuth()
    router.push('/client')
  }

  const handleServiceClick = (type: string) => {
    setServicesOpen(false)
    const pricingSection = document.getElementById('pricing')
    if (pricingSection) {
      pricingSection.scrollIntoView({ behavior: 'smooth' })
      window.dispatchEvent(new CustomEvent('setPricingType', { detail: type }))
    } else {
      router.push(`/#pricing?type=${type}`)
    }
  }

  return (
    <>
      <nav className="fixed top-3.5 left-1/2 z-50 -translate-x-1/2 animate-in fade-in slide-in-from-top-3 duration-300">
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

          {/* Разделитель */}
          <div className="h-4 w-px bg-border/60 mx-0.5 shrink-0 hidden md:block" />

          {/* Навигационные ссылки */}
          <div className="hidden items-center gap-1 md:flex">
            <div ref={docsRef} className="relative">
              <button
                onClick={() => setDocsOpen(!docsOpen)}
                className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent/60 hover:text-foreground transition-all duration-200 cursor-pointer"
              >
                <FileText className="size-3.5 shrink-0" />
                <span>Документы</span>
                <ChevronDown className={`size-3 transition-transform duration-200 ${docsOpen ? "rotate-180" : ""}`} />
              </button>
              {docsOpen && (
                <div className="absolute left-0 top-full mt-2 w-52 rounded-xl border border-border/70 bg-card/95 p-1.5 shadow-xl backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-200 z-50">
                  <Link
                    href="/terms"
                    onClick={() => setDocsOpen(false)}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-all duration-150"
                  >
                    <FileText className="size-3.5 shrink-0 text-primary" />
                    <span>Пользовательское соглашение</span>
                  </Link>
                  <Link
                    href="/privacy"
                    onClick={() => setDocsOpen(false)}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-all duration-150"
                  >
                    <Shield className="size-3.5 shrink-0 text-emerald-400" />
                    <span>Политика конфиденциальности</span>
                  </Link>
                  <Link
                    href="/offer"
                    onClick={() => setDocsOpen(false)}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-all duration-150"
                  >
                    <FileText className="size-3.5 shrink-0" />
                    <span>Договор оферты</span>
                  </Link>
                  <Link
                    href="/refund"
                    onClick={() => setDocsOpen(false)}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-all duration-150"
                  >
                    <FileText className="size-3.5 shrink-0" />
                    <span>Возврат средств</span>
                  </Link>
                  <Link
                    href="/docs"
                    onClick={() => setDocsOpen(false)}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-all duration-150 border-t border-border/40 mt-1 pt-1.5"
                  >
                    <FileText className="size-3.5 shrink-0" />
                    <span>База знаний (Docs)</span>
                  </Link>
                </div>
              )}
            </div>

            <div ref={servicesRef} className="relative">
              <button
                onClick={() => setServicesOpen(!servicesOpen)}
                className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent/60 hover:text-foreground transition-all duration-200"
              >
                <Server className="size-3.5 shrink-0" />
                <span>Услуги</span>
                <ChevronDown className={`size-3 transition-transform duration-200 ${servicesOpen ? "rotate-180" : ""}`} />
              </button>
              {servicesOpen && (
                <div className="absolute left-0 top-full mt-2 w-44 rounded-xl border border-border/70 bg-card/95 p-1.5 shadow-xl backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-200 z-50">
                  {serviceCategories.map((service, index) => (
                    <button
                      key={service.type}
                      onClick={() => handleServiceClick(service.type)}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-all duration-150 text-left"
                    >
                      <Server className="size-3.5 shrink-0" />
                      <span>{service.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <a
              href="https://dsc.gg/ayeronode"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent/60 hover:text-foreground transition-all duration-200"
            >
              <DiscordIcon className="size-3.5 shrink-0" />
              <span>Поддержка</span>
            </a>

            <Link
              href="/#faq"
              className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent/60 hover:text-foreground transition-all duration-200"
            >
              <HelpCircle className="size-3.5 shrink-0" />
              <span>FAQ</span>
            </Link>

            <Link
              href="/status"
              className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent/60 hover:text-foreground transition-all duration-200"
            >
              <Activity className="size-3.5 shrink-0" />
              <span>Статус</span>
            </Link>
          </div>

          {/* Разделитель */}
          <div className="h-4 w-px bg-border/60 mx-0.5 shrink-0" />

          {/* Переключатель темы */}
          <ThemeToggle />

          {/* Колокольчик уведомлений (только для авторизованных пользователей) */}
          {user && (
            <>
              <div className="h-4 w-px bg-border/60 mx-0.5 shrink-0" />
              <NotificationsDropdown />
            </>
          )}

          {/* Разделитель перед блоком авторизации/профиля */}
          <div className="h-4 w-px bg-border/60 mx-0.5 shrink-0" />

          {user ? (
            <div className="flex items-center gap-1 sm:gap-1.5">
              {/* Баланс */}
              <Link
                href="/client/billing"
                className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold bg-accent/40 border border-border/50 text-foreground hover:bg-accent hover:border-foreground/20 transition-all duration-200 hover:scale-[1.02] shadow-sm shrink-0"
                title="Пополнить баланс"
              >
                <Wallet className="size-3.5 text-emerald-400 shrink-0" />
                <span className="font-semibold tabular-nums tracking-tight">{user.balance.toFixed(0)} ₽</span>
              </Link>

              {/* Кнопка Админ */}
              {user.role === 'ADMIN' && (
                <Link
                  href="/admin"
                  className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20 hover:bg-amber-500/20 transition-all duration-200 hover:scale-[1.02] shrink-0"
                  title="Панель администратора"
                >
                  <Shield className="size-3.5" />
                  <span className="hidden lg:inline">Админ</span>
                </Link>
              )}

              {/* Кнопка в кабинет */}
              <Link
                href="/client"
                className="flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-semibold bg-foreground text-background hover:opacity-90 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] shadow-sm shrink-0"
              >
                <LayoutDashboard className="size-3.5 shrink-0" />
                <span className="hidden sm:inline">Кабинет</span>
              </Link>
            </div>
          ) : (
            <button
              onClick={() => {
                if (!authDisabled) {
                  setIsAuthOpen(true)
                }
              }}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-200 shrink-0 ${
                authDisabled
                  ? "bg-muted text-muted-foreground cursor-not-allowed"
                  : "bg-foreground text-background hover:opacity-90 hover:scale-[1.02] active:scale-[0.98] shadow-sm"
              }`}
            >
              <LogIn className="size-3.5 shrink-0" />
              <span>{authDisabled ? "Вход закрыт" : "Войти"}</span>
            </button>
          )}
        </div>
      </nav>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </>
  )
}
