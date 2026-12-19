"use client"

import { useState } from "react"
import { ChevronDown, Zap, CreditCard, Shield, ArrowUpDown, Headphones, Database } from "lucide-react"

const faqItems = [
  {
    icon: Zap,
    question: "Как быстро активируется сервер после оплаты?",
    answer:
      "Сервер разворачивается автоматически за 45–60 секунд после поступления оплаты. Данные для входа в панель и SSH/SFTP мгновенно отображаются в вашем личном кабинете.",
  },
  {
    icon: CreditCard,
    question: "Какие способы оплаты доступны?",
    answer:
      "Мы поддерживаем банковские карты РФ (МИР, Visa, Mastercard), СБП (Система быстрых платежей с моментальным зачислением через Platega) и популярные криптовалюты (USDT, TON, BTC).",
  },
  {
    icon: Shield,
    question: "Какая защита от DDoS используется на серверах?",
    answer:
      "На всех тарифах активна многоуровневая аппаратная фильтрация Game Anti-DDoS (L3–L7) пропускной способностью до 3.2 Тбит/с. Защита эффективно фильтрует TCP/UDP Flood, SYN Flood и ботнет-атаки, не создавая задержек для игроков.",
  },
  {
    icon: ArrowUpDown,
    question: "Можно ли изменить тариф?",
    answer:
      "Да, вы можете масштабировать ресурсы прямо из клиентской панели. Система автоматически пересчитает неиспользованный остаток средств в вашу пользу.",
  },
  {
    icon: Headphones,
    question: "Как работает техническая поддержка?",
    answer:
      "Наша служба поддержки доступна 24/7 в Discord и тикет-системе личного кабинета. Среднее время первого ответа — менее 15 минут. Помогаем с переносом миров, настройкой плагинов и оптимизацией ядер.",
  },
  {
    icon: Database,
    question: "Как устроены резервные копии (бэкапы)?",
    answer:
      "В панели управления доступно создание бэкапов в один клик. Вы можете создавать точки восстановления перед установкой новых плагинов или модов и откатываться назад в любой момент.",
  },
]

export function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <section id="faq" className="scroll-mt-24 px-3 sm:px-8 md:px-16 lg:px-24 py-16">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="font-heading text-3xl sm:text-4xl font-bold text-foreground mb-3">
            Частые вопросы
          </h2>
          <p className="text-muted-foreground">
            Ответы на популярные вопросы о наших услугах
          </p>
        </div>

        {/* FAQ List */}
        <div className="space-y-3">
          {faqItems.map((item, index) => {
            const isOpen = openIndex === index
            const Icon = item.icon

            return (
              <div
                key={item.question}
                className={`rounded-2xl border transition-all duration-300 ${
                  isOpen
                    ? "border-border bg-card shadow-sm"
                    : "border-border/50 bg-card/30 hover:border-border hover:bg-card/50"
                }`}
              >
                <button
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className="flex w-full items-center gap-4 p-5 text-left transition-colors"
                >
                  <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 ${
                    isOpen ? "bg-muted" : "bg-muted/50"
                  }`}>
                    <Icon className={`size-5 transition-colors duration-300 ${
                      isOpen ? "text-foreground" : "text-muted-foreground"
                    }`} />
                  </div>

                  <span className={`flex-1 font-medium transition-colors duration-300 ${
                    isOpen ? "text-foreground" : "text-foreground/80"
                  }`}>
                    {item.question}
                  </span>

                  <div className={`size-9 rounded-lg flex items-center justify-center shrink-0 transition-all duration-300 ${
                    isOpen ? "bg-muted rotate-180" : "bg-muted/30"
                  }`}>
                    <ChevronDown className={`size-4 transition-colors duration-300 ${
                      isOpen ? "text-foreground" : "text-muted-foreground"
                    }`} />
                  </div>
                </button>

                <div className={`grid transition-all duration-300 ease-in-out ${
                  isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                }`}>
                  <div className="overflow-hidden">
                    <div className="border-t border-border/50">
                      <div className="px-5 pb-5 pt-4 pl-20">
                        <p className="text-muted-foreground leading-relaxed">
                          {item.answer}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Bottom CTA */}
        <div className="mt-12 text-center p-8 rounded-2xl border border-border/50 bg-card/30">
          <h3 className="font-semibold text-lg text-foreground mb-2">
            Не нашли ответ на свой вопрос?
          </h3>
          <p className="text-muted-foreground mb-6">
            Наша поддержка всегда готова помочь
          </p>
          <a
            href="https://dsc.gg/ayeronode"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-foreground px-6 py-3 text-sm font-medium text-background hover:bg-foreground/90 transition-colors"
          >
            <Headphones className="size-4" />
            Написать в поддержку
          </a>
        </div>
      </div>
    </section>
  )
}
