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
import { ShieldCheck, Cpu, Zap, MessageCircle, Server, Layers } from "lucide-react"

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
      {/* Декоративная тонкая сетка в глубокой темноте */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:48px_48px] opacity-60" />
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
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-muted border border-border text-xs font-mono text-muted-foreground mb-3">
                <Server className="size-3.5 text-muted-foreground" />
                <span>Архитектура и надежность</span>
              </div>
              <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-card-foreground">
                Железо корпоративного уровня под любые нагрузки
              </h2>
              <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
                Без троттлинга и скрытых лимитов. Выделенные процессорные потоки, аппаратная защита от атак L3–L7 и прямое подключение к точкам обмена трафиком.
              </p>
            </div>
            
            {/* Bento Grid (строгий темный стиль) */}
            <div className="grid gap-4 sm:gap-5 grid-cols-1 md:grid-cols-2 lg:grid-cols-12">
              {/* Карточка 1: Процессоры и Железо (Большая, span 7) */}
              <div className="lg:col-span-7 relative overflow-hidden rounded-3xl border border-border bg-card backdrop-blur-xl p-6 sm:p-8 flex flex-col justify-between group hover:border-border transition-all duration-300 min-h-[380px]">
                <div className="relative z-10 flex items-start justify-between gap-4 mb-6">
                  <div>
                    <span className="px-3 py-1 rounded-full bg-muted border border-border text-xs font-mono font-semibold text-muted-foreground inline-block mb-3">
                      High Single-Core Frequency
                    </span>
                    <h3 className="font-heading text-xl sm:text-2xl font-bold text-card-foreground">
                      Ryzen 9 5950X 4.9GHz
                    </h3>
                  </div>

                  <div className="size-11 rounded-2xl bg-muted border border-border flex items-center justify-center text-muted-foreground shrink-0">
                    <Cpu className="size-6" />
                  </div>
                </div>

                {/* 3D Процессоры */}
                <div className="relative z-10 my-4 flex items-center justify-center -space-x-8 sm:-space-x-12 select-none">
                  <Image 
                    src="/ryzen.png" 
                    alt="Ryzen 9 5950X 4.9GHz" 
                    width={140} 
                    height={140} 
                    className="h-24 sm:h-32 md:h-36 w-auto object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.8)] group-hover:scale-105 transition-transform duration-300" 
                    draggable={false}
                  />
                  <Image 
                    src="/intel.png" 
                    alt="Intel Core i9" 
                    width={160} 
                    height={160} 
                    className="h-28 sm:h-36 md:h-42 w-auto object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.8)] group-hover:scale-105 transition-transform duration-300" 
                    draggable={false}
                  />
                </div>

                <div className="relative z-10 mt-auto">
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-4 max-w-xl">
                    Частота до 5.7 ГГц в турбо-бусте и 128 МБ кэша 3D V-Cache ускоряют параллельные вычисления физики блоков и мобов. Память DDR5 ECC и NVMe Gen4 (до 7000 МБ/с) исключают просадки TPS при телепортации игроков и генерации чанков.
                  </p>

                  <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                    <span className="px-2.5 py-1 rounded-lg bg-muted border border-border text-muted-foreground">
                      5.7 GHz Boost
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-muted border border-border text-muted-foreground">
                      NVMe PCIe 4.0
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-muted border border-border text-muted-foreground">
                      DDR5 5600 MHz ECC
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-muted border border-border text-muted-foreground">
                      3D V-Cache
                    </span>
                  </div>
                </div>
              </div>

              {/* Карточка 2: Защита от DDoS (span 5) */}
              <div className="lg:col-span-5 relative overflow-hidden rounded-3xl border border-border bg-card backdrop-blur-xl p-6 sm:p-8 flex flex-col justify-between group hover:border-border transition-all duration-300 min-h-[380px]">
                <div className="relative z-10 flex items-start justify-between gap-4 mb-4">
                  <div>
                    <span className="px-3 py-1 rounded-full bg-muted border border-border text-xs font-mono font-semibold text-muted-foreground inline-block mb-3">
                      L3–L7 Hardware Mitigation
                    </span>
                    <h3 className="font-heading text-xl sm:text-2xl font-bold text-card-foreground">
                      Фильтрация Game Anti-DDoS
                    </h3>
                  </div>

                  <div className="size-11 rounded-2xl bg-muted border border-border flex items-center justify-center text-muted-foreground shrink-0">
                    <ShieldCheck className="size-6" />
                  </div>
                </div>

                <div className="relative z-10 my-4 rounded-2xl border border-border bg-surface p-4 flex items-center justify-center overflow-hidden">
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
                    Аппаратные анализаторы отсекают SYN/UDP Flood, амплификацию и атаки на сетевой протокол Minecraft (BungeeCord / Velocity / RakNet). Легитимный трафик игроков проходит без искусственного пинга.
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-emerald-400">
                    <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                    BGP Anycast & 3.2 Тбит/с пропускная способность
                  </span>
                </div>
              </div>

              {/* Карточка 3: Мгновенная выдача (span 4) */}
              <div className="lg:col-span-4 relative overflow-hidden rounded-3xl border border-border bg-card backdrop-blur-xl p-6 sm:p-7 flex flex-col justify-between group hover:border-border transition-all duration-300">
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-3 py-1 rounded-full bg-muted border border-border text-xs font-mono font-semibold text-muted-foreground">
                      Авто-деплой
                    </span>
                    <Zap className="size-5 text-muted-foreground" />
                  </div>
                  <h3 className="font-heading text-lg sm:text-xl font-bold text-card-foreground mb-2">
                    Готовый сервер за 45 секунд
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Сразу после оплаты создается контейнер в панели управления. Все доступы, SFTP и распределение портов настраиваются автоматически.
                  </p>
                </div>

                <div className="relative z-10 my-5 flex items-center justify-center pt-2">
                  <FoldersAnimation />
                </div>

                <div className="relative z-10 pt-3 border-t border-border text-xs font-mono text-muted-foreground">
                  Ядра: Paper, Purpur, Fabric, Forge, NeoForge, Node, Python
                </div>
              </div>

              {/* Карточка 4: Поддержка практиков (span 4) */}
              <div className="lg:col-span-4 relative overflow-hidden rounded-3xl border border-border bg-card backdrop-blur-xl p-6 sm:p-7 flex flex-col justify-between group hover:border-border transition-all duration-300">
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-3 py-1 rounded-full bg-muted border border-border text-xs font-mono font-semibold text-muted-foreground">
                      Discord & Тикеты
                    </span>
                    <MessageCircle className="size-5 text-muted-foreground" />
                  </div>
                  <h3 className="font-heading text-lg sm:text-xl font-bold text-card-foreground mb-2">
                    Поддержка от практиков
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Мы сами держим серверы и знаем стек. Поможем разобрать краш-лог, настроить права в LuckPerms или подключить GeyserMC.
                  </p>
                </div>

                <div className="relative z-10 my-4 flex items-center justify-center h-28">
                  <img 
                    src="/support.png" 
                    alt="24/7 Support" 
                    className="max-h-full object-contain drop-shadow-lg" 
                  />
                </div>

                <div className="relative z-10 pt-3 border-t border-border text-xs text-muted-foreground flex items-center justify-between font-mono">
                  <span>Средний ответ:</span>
                  <span className="text-card-foreground font-bold">10–15 минут</span>
                </div>
              </div>

              {/* Карточка 5: Панель Pterodactyl & VMmanager 6 (span 4) */}
              <div className="lg:col-span-4 relative overflow-hidden rounded-3xl border border-border bg-card backdrop-blur-xl p-6 sm:p-7 flex flex-col justify-between group hover:border-border transition-all duration-300">
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-3 py-1 rounded-full bg-muted border border-border text-xs font-mono font-semibold text-muted-foreground">
                      Интерфейс
                    </span>
                    <Layers className="size-5 text-muted-foreground" />
                  </div>
                  <h3 className="font-heading text-lg sm:text-xl font-bold text-card-foreground mb-2">
                    Pterodactyl & VMmanager 6
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Веб-консоль с цветными логами, веб-редактор файлов, менеджер бэкапов, распределение портов и доступ без паролей по SSH/SFTP.
                  </p>
                </div>

                <div className="relative z-10 my-4 space-y-2 text-xs font-mono">
                  <div className="rounded-xl border border-border bg-surface p-2.5 flex items-center justify-between">
                    <span className="text-muted-foreground">Веб-консоль в реальном времени</span>
                    <span className="text-emerald-400 font-bold">WebSocket Live</span>
                  </div>
                  <div className="rounded-xl border border-border bg-surface p-2.5 flex items-center justify-between">
                    <span className="text-muted-foreground">Резервные копии на S3</span>
                    <span className="text-card-foreground font-semibold">1 клик</span>
                  </div>
                </div>

                <div className="relative z-10 pt-3 border-t border-border text-xs text-muted-foreground flex items-center justify-between font-mono">
                  <span>SSL & 2FA защита:</span>
                  <span className="text-muted-foreground font-semibold">Включено</span>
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
