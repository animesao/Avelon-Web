"use client"

import Link from "next/link"
import Image from "next/image"
import { ArrowRight } from "lucide-react"

export function DocsSupport() {
  return (
    <section id="docs" className="relative scroll-mt-24 px-3 py-12 sm:px-4 sm:py-20 lg:px-6">
      <div className="mx-auto max-w-[1320px]">
        <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-card">
          <Image
            src="/waves.jpg"
            alt="Документация AyeroNode"
            fill
            sizes="100vw"
            className="object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-black/30" />

          <div className="relative z-10 flex flex-col gap-6 p-6 sm:p-10 lg:flex-row lg:items-center lg:justify-between lg:p-12">
            <div className="max-w-2xl">
              <h2 className="font-heading text-2xl font-extrabold tracking-tight text-white sm:text-3xl md:text-4xl">
                Подробная документация
              </h2>
              <p className="mt-2.5 text-xs leading-relaxed text-white/60 sm:text-sm">
                Пошаговые руководства: запуск сервера, установка плагинов и модов, настройка конфигов,
                резервные копии и решение частых ошибок.
              </p>
            </div>

            <Link
              href="/docs"
              className="inline-flex w-fit shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-bold text-black transition-all hover:bg-white/90 hover:scale-[1.02] active:scale-[0.98] font-heading"
            >
              Открыть документацию
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
