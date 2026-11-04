"use client"

import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { FAQ } from "@/components/faq"
import { ArrowLeft, HelpCircle, MessageCircle, Mail, BookOpen } from "lucide-react"

export default function FaqPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <Navbar />

      <section className="px-4 sm:px-8 md:px-16 lg:px-24 pt-28 pb-20">
        <div className="max-w-4xl mx-auto space-y-6">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors group"
            >
              <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
              <span>На главную</span>
            </Link>
          </div>

          <div className="space-y-3 border-b border-border/60 pb-6 text-center sm:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-blue-500/20 bg-blue-500/10 text-xs font-medium text-blue-400">
              <HelpCircle className="size-3.5" />
              <span>База знаний</span>
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Часто задаваемые вопросы
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Ответы на самые популярные вопросы об аренде, настройке, оплате и возможностях хостинга AyeroNode.
            </p>
          </div>

          {/* Embedded FAQ Accordion Component */}
          <div className="-mt-8">
            <FAQ />
          </div>

          {/* Still have questions banner */}
          <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-sm p-6 sm:p-8 text-center space-y-4">
            <h3 className="font-heading text-xl font-bold text-foreground">
              Не нашли ответ на свой вопрос?
            </h3>
            <p className="text-sm text-muted-foreground max-w-lg mx-auto">
              Наша служба технической поддержки работает круглосуточно. Напишите нам в Discord или на почту, и мы поможем в течение 15 минут.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/support"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-foreground text-background text-xs font-semibold hover:opacity-90 transition-all"
              >
                <HelpCircle className="size-4" />
                <span>Центр поддержки</span>
              </Link>
              <a
                href="https://dsc.gg/ayeronode"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 text-indigo-400 text-xs font-semibold hover:bg-indigo-500/20 transition-all"
              >
                <MessageCircle className="size-4" />
                <span>Discord сообщество</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  )
}
