"use client"

import { useState } from "react"
import { ChevronDown, Zap, CreditCard, ShieldCheck, ArrowUpDown, Headphones, Database, HelpCircle, MessageSquare } from "lucide-react"

const faqItems = [
  {
    icon: Zap,
    color: "text-amber-400",
    question: "Как быстро активируется сервер после оплаты?",
    answer: "Сервер разворачивается автоматически за 45–60 секунд после поступления оплаты. Данные для входа в панель и SSH/SFTP мгновенно отображаются в вашем личном кабинете."
  },
  {
    icon: CreditCard,
    color: "text-emerald-400",
    question: "Какие способы оплаты доступны?",
    answer: "Мы поддерживаем банковские карты РФ (МИР, Visa, Mastercard), СБП (Система быстрых платежей с моментальным зачислением), QIWI, ЮMoney, эквайринг KASSA и популярные криптовалюты (USDT, TON, BTC)."
  },
  {
    icon: ShieldCheck,
    color: "text-cyan-400",
    question: "Какая защита от DDoS используется на серверах?",
    answer: "На всех тарифах активна многоуровневая аппаратная фильтрация Game Anti-DDoS (L3–L7) пропускной способностью до 3.2 Тбит/с. Защита эффективно фильтрует TCP/UDP Flood, SYN Flood и ботнет-атаки, не создавая задержек для игроков."
  },
  {
    icon: ArrowUpDown,
    color: "text-blue-400",
    question: "Можно ли в любой момент повысить или понизить тариф?",
    answer: "Да, вы можете масштабировать ресурсы прямо из клиентской панели. Система автоматически пересчитает неиспользованный остаток средств в вашу пользу."
  },
  {
    icon: Headphones,
    color: "text-purple-400",
    question: "Как работает техническая поддержка?",
    answer: "Наша служба поддержки доступна 24/7 в Discord и тикет-системе личного кабинета. Среднее время первого ответа — менее 15 минут. Помогаем с переносом миров, настройкой плагинов и оптимизацией ядер."
  },
  {
    icon: Database,
    color: "text-rose-400",
    question: "Как устроены резервные копии (бэкапы)?",
    answer: "В панели управления доступно создание бэкапов в один клик. Вы можете создавать точки восстановления перед установкой новых плагинов или модов и откатываться назад в любой момент."
  },
]

export function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  return (
    <section id="faq" className="scroll-mt-24 px-4 py-16 sm:px-8 sm:py-24 md:px-16 lg:px-24 relative">
      <div className="max-w-4xl mx-auto">
        {/* Заголовок */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs font-mono text-zinc-300 mb-3">
            <HelpCircle className="size-3" />
            <span>База знаний и частые вопросы</span>
          </div>
          <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-extrabold text-foreground tracking-tight">
            Часто задаваемые вопросы
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground mt-2 max-w-lg mx-auto">
            Собрали всё самое главное о работе наших серверов, способах оплаты и защите
          </p>
        </div>

        {/* Список вопросов */}
        <div className="space-y-3.5">
          {faqItems.map((item, index) => {
            const isOpen = openIndex === index
            const Icon = item.icon
            
            return (
              <div
                key={index}
                className={`rounded-2xl border transition-all duration-300 overflow-hidden ${
                  isOpen 
                    ? "border-primary/40 bg-card/70 shadow-xl shadow-primary/5 ring-1 ring-primary/20" 
                    : "border-white/10 bg-card/30 backdrop-blur-xl hover:border-white/20 hover:bg-card/50"
                }`}
              >
                <button
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className="flex w-full items-center gap-4 p-5 sm:p-6 text-left transition-colors cursor-pointer"
                >
                  <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 ${
                    isOpen 
                      ? "bg-primary/20 text-primary border border-primary/30" 
                      : "bg-muted/40 text-muted-foreground border border-white/5"
                  }`}>
                    <Icon className={`size-5 ${isOpen ? item.color : "text-muted-foreground"}`} />
                  </div>
                  
                  <span className={`flex-1 font-heading font-semibold text-sm sm:text-base transition-colors duration-200 ${
                    isOpen ? "text-foreground" : "text-foreground/90"
                  }`}>
                    {item.question}
                  </span>
                  
                  <div className={`size-8 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-300 bg-muted/30 ${
                    isOpen ? "rotate-180 text-primary bg-primary/10" : "text-muted-foreground"
                  }`}>
                    <ChevronDown className="size-4" />
                  </div>
                </button>
                
                <div className={`grid transition-all duration-300 ease-in-out ${
                  isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                }`}>
                  <div className="overflow-hidden">
                    <div className="px-5 sm:px-6 pb-5 pt-1 border-t border-white/5 pl-5 sm:pl-21">
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Дополнительный блок поддержки */}
        <div className="mt-12 text-center p-6 sm:p-8 rounded-3xl border border-white/10 bg-card/30 backdrop-blur-xl">
          <h3 className="font-heading font-bold text-base sm:text-lg text-foreground mb-2">
            Остались вопросы или нужна индивидуальная конфигурация?
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground mb-5 max-w-md mx-auto">
            Напишите нам в Discord или службу поддержки — мы с радостью поможем подобрать конфигурацию.
          </p>
          <a
            href="https://dsc.gg/ayeronode"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-2xl bg-foreground px-6 py-3 text-xs sm:text-sm font-bold text-background hover:bg-foreground/90 transition-all cursor-pointer shadow-md font-heading"
          >
            <MessageSquare className="size-4" />
            <span>Задать вопрос в Discord</span>
          </a>
        </div>
      </div>
    </section>
  )
}
