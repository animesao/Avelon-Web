"use client"

import { useEffect, useState, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import Image from "next/image"
import { Navbar } from "@/components/navbar"
import { LocationsStatus } from "@/components/locations-status"
import { Pricing } from "@/components/pricing"
import { FAQ } from "@/components/faq"
import { Footer } from "@/components/footer"
import { AuthModal } from "@/components/auth-modal"
import { HeroContainer } from "@/components/hero-container"
import { FoldersAnimation } from "@/components/folders-animation"
import { Testimonials } from "@/components/testimonials"
import { ShieldCheck, Cpu, Zap, MessageCircle, Server, Sparkles, Layers, HardDrive } from "lucide-react"

function HomeContent() {
  const searchParams = useSearchParams()
  const [authModalOpen, setAuthModalOpen] = useState(false)

  useEffect(() => {
    if (searchParams.get('auth') === 'open') {
      setAuthModalOpen(true)
      window.history.replaceState({}, '', window.location.pathname)
    }
  }, [searchParams])

  useEffect(() => {
    const hash = window.location.hash
    if (hash === '#pricing') {
      setTimeout(() => {
        document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' })
      }, 100)
    } else if (hash === '#faq') {
      setTimeout(() => {
        document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth' })
      }, 100)
    } else if (hash === '#features') {
      setTimeout(() => {
        document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })
      }, 100)
    }
  }, [])

  const scrollToPricing = () => {
    document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth" })
  }

  const scrollToFeatures = () => {
    document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      {/* Декоративная кибер-сетка и амбиентное свечение */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[500px] bg-gradient-to-b from-primary/10 via-purple-500/5 to-transparent blur-[140px] rounded-full" />
        <div className="absolute top-[40%] right-[-10%] w-[600px] h-[600px] bg-cyan-500/5 blur-[150px] rounded-full" />
        <div className="absolute top-[75%] left-[-10%] w-[600px] h-[600px] bg-primary/5 blur-[150px] rounded-full" />
        
        {/* Тонкие линии сетки */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff04_1px,transparent_1px),linear-gradient(to_bottom,#ffffff04_1px,transparent_1px)] bg-[size:48px_48px] opacity-70" />
      </div>

      <div className="relative z-10">
        <Navbar />

        {/* Hero Section */}
        <section className="relative flex flex-col items-center justify-center px-4 sm:px-6 md:px-8 pb-10 sm:pb-16 pt-24 sm:pt-28 md:pt-32">
          <HeroContainer 
            onPricingClick={scrollToPricing}
            onFeaturesClick={scrollToFeatures}
          />
        </section>

        {/* Features Bento Grid Section */}
        <section id="features" className="scroll-mt-24 px-4 py-16 sm:px-8 sm:py-24 md:px-16 lg:px-24">
          <div className="max-w-[1320px] mx-auto">
            {/* Заголовок секции */}
            <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary mb-3">
                <Sparkles className="size-3" />
                <span>Преимущества платформы</span>
              </div>
              <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground">
                Инфраструктура без компромиссов
              </h2>
              <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
                Передовое серверное железо, защита от DDoS атак корпоративного уровня и моментальное управление каждым параметром.
              </p>
            </div>
            
            {/* Bento Grid */}
            <div className="grid gap-4 sm:gap-5 grid-cols-1 md:grid-cols-2 lg:grid-cols-12">
              {/* Карточка 1: Процессоры и Железо (Большая, span 7) */}
              <div className="lg:col-span-7 relative overflow-hidden rounded-3xl border border-white/10 bg-card/40 backdrop-blur-xl p-6 sm:p-8 flex flex-col justify-between group hover:border-primary/40 hover:bg-card/60 transition-all duration-300 min-h-[360px]">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(59,130,246,0.12),transparent_70%)] pointer-events-none" />
                
                <div className="relative z-10 flex items-start justify-between gap-4 mb-6">
                  <div>
                    <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-xs font-semibold text-blue-400 inline-block mb-3">
                      Флагманское железо
                    </span>
                    <h3 className="font-heading text-xl sm:text-2xl font-bold text-foreground">
                      AMD Ryzen 9 & Intel Core i9
                    </h3>
                  </div>

                  <div className="size-11 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                    <Cpu className="size-6" />
                  </div>
                </div>

                {/* 3D Процессоры */}
                <div className="relative z-10 my-4 flex items-center justify-center -space-x-8 sm:-space-x-12 select-none">
                  <Image 
                    src="/ryzen.png" 
                    alt="AMD Ryzen 9" 
                    width={140} 
                    height={140} 
                    className="h-24 sm:h-32 md:h-36 w-auto object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)] group-hover:scale-105 transition-transform duration-300" 
                    draggable={false}
                  />
                  <Image 
                    src="/intel.png" 
                    alt="Intel Core i9" 
                    width={160} 
                    height={160} 
                    className="h-28 sm:h-36 md:h-42 w-auto object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)] group-hover:scale-105 transition-transform duration-300" 
                    draggable={false}
                  />
                </div>

                <div className="relative z-10 mt-auto">
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-4 max-w-lg">
                    Частота до 5.7 ГГц на ядро, высокоскоростная память DDR5 ECC и накопители PCIe 4.0 NVMe с чтением до 7000 МБ/с. Стабильный TPS даже на серверах со 100+ игроками и сложными модами.
                  </p>

                  <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                    <span className="px-2.5 py-1 rounded-lg bg-background/60 border border-white/5 text-foreground/80">
                      ⚡ 5.7 GHz Boost
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-background/60 border border-white/5 text-foreground/80">
                      💾 NVMe Gen4 SSD
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-background/60 border border-white/5 text-foreground/80">
                      🚀 DDR5 ECC RAM
                    </span>
                  </div>
                </div>
              </div>

              {/* Карточка 2: Защита от DDoS (span 5) */}
              <div className="lg:col-span-5 relative overflow-hidden rounded-3xl border border-white/10 bg-card/40 backdrop-blur-xl p-6 sm:p-8 flex flex-col justify-between group hover:border-emerald-500/40 hover:bg-card/60 transition-all duration-300 min-h-[360px]">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(16,185,129,0.12),transparent_70%)] pointer-events-none" />

                <div className="relative z-10 flex items-start justify-between gap-4 mb-4">
                  <div>
                    <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-400 inline-block mb-3">
                      Game Anti-DDoS
                    </span>
                    <h3 className="font-heading text-xl sm:text-2xl font-bold text-foreground">
                      Защита до 3.2 Тбит/с
                    </h3>
                  </div>

                  <div className="size-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                    <ShieldCheck className="size-6" />
                  </div>
                </div>

                <div className="relative z-10 my-4 rounded-2xl border border-white/5 bg-background/40 p-4 flex items-center justify-center overflow-hidden">
                  <div className="relative w-full h-32 flex items-center justify-center">
                    <img 
                      src="/antiddos.png" 
                      alt="DDoS Protection" 
                      className="max-h-full max-w-full object-contain drop-shadow-xl" 
                    />
                  </div>
                </div>

                <div className="relative z-10 mt-auto">
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-3">
                    Многоуровневая аппаратная фильтрация L3–L7 отсекает SYN Flood, UDP/TCP Amplification и ботнеты. Легитимный трафик игроков пропускается мгновенно без пинга и задержек.
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                    <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                    Круглосуточный автоматический мониторинг
                  </span>
                </div>
              </div>

              {/* Карточка 3: Простота и деплой за 60 сек (span 4) */}
              <div className="lg:col-span-4 relative overflow-hidden rounded-3xl border border-white/10 bg-card/40 backdrop-blur-xl p-6 sm:p-7 flex flex-col justify-between group hover:border-amber-500/40 hover:bg-card/60 transition-all duration-300">
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-xs font-semibold text-amber-400">
                      Мгновенный старт
                    </span>
                    <Zap className="size-5 text-amber-400" />
                  </div>
                  <h3 className="font-heading text-lg sm:text-xl font-bold text-foreground mb-2">
                    Деплой за 60 секунд
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Создать сервер у нас так же просто, как создать папку на рабочем столе. Автоматическая установка в пару кликов.
                  </p>
                </div>

                <div className="relative z-10 my-5 flex items-center justify-center pt-2">
                  <FoldersAnimation />
                </div>

                <div className="relative z-10 pt-3 border-t border-white/5 text-xs text-muted-foreground">
                  Готовые ядра: Paper, Purpur, Fabric, Forge, Node, Python
                </div>
              </div>

              {/* Карточка 4: Поддержка 24/7 (span 4) */}
              <div className="lg:col-span-4 relative overflow-hidden rounded-3xl border border-white/10 bg-card/40 backdrop-blur-xl p-6 sm:p-7 flex flex-col justify-between group hover:border-purple-500/40 hover:bg-card/60 transition-all duration-300">
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-xs font-semibold text-purple-400">
                      Всегда на связи
                    </span>
                    <MessageCircle className="size-5 text-purple-400" />
                  </div>
                  <h3 className="font-heading text-lg sm:text-xl font-bold text-foreground mb-2">
                    Поддержка 24/7
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Реальные специалисты, которые понимают специфику игровых серверов и VDS. Ответ в тикетах и Discord менее чем за 15 минут.
                  </p>
                </div>

                <div className="relative z-10 my-4 flex items-center justify-center h-28">
                  <img 
                    src="/support.png" 
                    alt="24/7 Support" 
                    className="max-h-full object-contain drop-shadow-lg" 
                  />
                </div>

                <div className="relative z-10 pt-3 border-t border-white/5 text-xs text-muted-foreground flex items-center justify-between">
                  <span>Помощь с настройкой плагинов</span>
                  <span className="text-purple-400 font-semibold">24/7</span>
                </div>
              </div>

              {/* Карточка 5: Панель Pterodactyl & VMmanager 6 (span 4) */}
              <div className="lg:col-span-4 relative overflow-hidden rounded-3xl border border-white/10 bg-card/40 backdrop-blur-xl p-6 sm:p-7 flex flex-col justify-between group hover:border-cyan-500/40 hover:bg-card/60 transition-all duration-300">
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-xs font-semibold text-cyan-400">
                      Управление в 1 клик
                    </span>
                    <Layers className="size-5 text-cyan-400" />
                  </div>
                  <h3 className="font-heading text-lg sm:text-xl font-bold text-foreground mb-2">
                    Pterodactyl & VMmanager 6
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Веб-консоль реального времени, встроенный файловый менеджер, доступ по SFTP, планировщик задач и автобэкапы.
                  </p>
                </div>

                <div className="relative z-10 my-4 space-y-2 text-xs">
                  <div className="rounded-xl border border-white/5 bg-background/50 p-2.5 flex items-center justify-between">
                    <span className="text-muted-foreground">Веб-консоль и логи</span>
                    <span className="text-emerald-400 font-mono">Live</span>
                  </div>
                  <div className="rounded-xl border border-white/5 bg-background/50 p-2.5 flex items-center justify-between">
                    <span className="text-muted-foreground">Резервные копии</span>
                    <span className="text-foreground font-semibold">1 клик</span>
                  </div>
                </div>

                <div className="relative z-10 pt-3 border-t border-white/5 text-xs text-muted-foreground flex items-center justify-between">
                  <span>Доступ с любых устройств</span>
                  <span className="text-cyan-400 font-semibold">SSL Protected</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Отзывы клиентов */}
        <Testimonials />

        {/* Тарифные планы */}
        <Pricing />

        {/* Локации и статус сети */}
        <LocationsStatus />

        {/* FAQ */}
        <FAQ />

        {/* Футер */}
        <Footer />

        {/* Модалка авторизации */}
        <AuthModal 
          isOpen={authModalOpen} 
          onClose={() => setAuthModalOpen(false)} 
          onSuccess={() => {
            setAuthModalOpen(false)
            window.location.href = '/client'
          }}
        />
      </div>
    </main>
  )
}

export default function Home() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    }>
      <HomeContent />
    </Suspense>
  )
}
