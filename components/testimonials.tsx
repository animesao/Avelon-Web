"use client"

import { useState } from "react"
import { Star, Quote, CheckCircle2, Heart } from "lucide-react"
import Image from "next/image"

const testimonials = [
  {
    id: 1,
    name: "Adobe_AnimV3",
    avatar: "/adobev3.png",
    game: "Minecraft Тариф: Эндермен",
    specs: "8 ГБ RAM • 400% CPU",
    rating: 5,
    text: "Держим сервер с друзьями на 10+ человек, 60+ модов, сборка работает как часы. Ни одного краша или просадки TPS!",
  },
  {
    id: 2,
    name: "Xinevi",
    avatar: "/Xinevi.png",
    game: "Minecraft Тариф: Эндермен",
    specs: "8 ГБ RAM • 400% CPU",
    rating: 5,
    text: "Очень мощное железо! Наша тяжелая серверная сборка на 250+ модов буквально летает, а за буст сервера в дискорде еще и накинули доп. ресурсы. Поддержка топовая ❤️",
  },
  {
    id: 3,
    name: "MersyCSwag",
    avatar: "/mersyez.png",
    game: "Minecraft Тариф: Зомби",
    specs: "4 ГБ RAM • 200% CPU",
    rating: 5,
    text: "Перешел с другого хостинга, разница в скорости диска и пинга ощутима сразу. Панель Птеродактиля летает, перезапуск сервера за секунды.",
  },
]

export function Testimonials() {
  return (
    <section id="reviews" className="scroll-mt-24 px-4 py-16 sm:px-8 sm:py-24 md:px-16 lg:px-24 relative">
      <div className="max-w-[1320px] mx-auto">
        {/* Заголовок */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs font-mono text-zinc-300 mb-3">
              <Star className="size-3 fill-amber-400 text-amber-400" />
              <span>Реальные отзывы игроков и владельцев проектов</span>
            </div>
            <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-extrabold text-foreground tracking-tight">
              Что говорят наши клиенты
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground mt-2 max-w-xl">
              Сотни серверов уже работают на базе AyeroNode. Вот впечатления тех, кто доверил нам свои проекты.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <span className="flex items-center gap-1 text-amber-400">
              <Star className="size-4 fill-amber-400" />
              <Star className="size-4 fill-amber-400" />
              <Star className="size-4 fill-amber-400" />
              <Star className="size-4 fill-amber-400" />
              <Star className="size-4 fill-amber-400" />
            </span>
            <span className="font-bold text-foreground">5.0</span>
            <span>из 5 на основе оценок</span>
          </div>
        </div>

        {/* Сетка отзывов */}
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((t, index) => (
            <div
              key={t.id}
              className="group relative rounded-3xl border border-white/[0.08] bg-[#07090e]/90 backdrop-blur-xl p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 hover:border-primary/40 hover:bg-card/70 hover:shadow-2xl hover:-translate-y-1 overflow-hidden"
            >
              {/* Цитата иконка на фоне */}
              <Quote className="absolute -bottom-2 -right-2 size-24 text-white/5 pointer-events-none group-hover:text-primary/10 transition-colors" />

              <div>
                {/* Автор отзыва */}
                <div className="flex items-center gap-3.5 mb-4">
                  <div className="relative size-12 rounded-2xl overflow-hidden bg-muted/50 border border-white/10 shrink-0 shadow-md">
                    <Image
                      src={t.avatar}
                      alt={t.name}
                      width={48}
                      height={48}
                      className="size-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-heading font-bold text-sm sm:text-base text-foreground truncate">
                        {t.name}
                      </h3>
                      <CheckCircle2 className="size-3.5 text-blue-400 shrink-0" />
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{t.game}</p>
                  </div>
                </div>

                {/* Рейтинг звездами */}
                <div className="flex items-center gap-1 mb-3.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`size-3.5 ${
                        i < t.rating
                          ? "fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]"
                          : "fill-muted/30 text-muted/30"
                      }`}
                    />
                  ))}
                  <span className="text-[11px] font-medium text-muted-foreground ml-1.5 bg-muted/40 px-1.5 py-0.5 rounded">
                    {t.specs}
                  </span>
                </div>

                {/* Текст */}
                <p className="text-xs sm:text-sm text-foreground/80 leading-relaxed relative z-10">
                  «{t.text}»
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-muted-foreground">
                <span className="text-emerald-400 font-medium">✓ Проверенная покупка</span>
                <span className="font-medium text-foreground">Активен</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
