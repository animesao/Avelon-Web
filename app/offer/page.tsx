"use client"

import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { ArrowLeft, ScrollText, ShieldCheck, ExternalLink } from "lucide-react"

export default function OfferPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <Navbar />

      <section className="px-4 sm:px-8 md:px-16 lg:px-24 pt-28 pb-20">
        <div className="max-w-4xl mx-auto space-y-8">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors group"
            >
              <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
              <span>На главную</span>
            </Link>
          </div>

          <div className="space-y-3 border-b border-border/60 pb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-purple-500/20 bg-purple-500/10 text-xs font-medium text-purple-400">
              <ScrollText className="size-3.5" />
              <span>Договор-оферта</span>
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Публичная оферта
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Официальное предложение сервиса AyeroNode о заключении договора на оказание услуг хостинга.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
              <span>Редакция от: <strong>1 ноября 2026 г.</strong></span>
              <span>•</span>
              <span>Сервис: <strong>ayeronode.pw</strong></span>
            </div>
          </div>

          <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-sm p-6 sm:p-8 space-y-8 text-sm sm:text-base leading-relaxed">
            <div className="space-y-3">
              <h2 className="font-heading text-xl font-bold text-foreground">1. Общие положения</h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-4">
                <p>1.1. Настоящий документ представляет собой официальное предложение (публичную оферту) сервиса AyeroNode в лице самозанятого Носова Романа Александровича (ИНН: 590852703889, далее — «Исполнитель») о заключении договора возмездного оказания услуг хостинга на указанных ниже условиях.</p>
                <p>1.2. Акцептом настоящей Оферты признается факт совершения Пользователем любых действий по регистрации учетной записи или оплате услуг на сайте ayeronode.pw.</p>
              </div>
            </div>

            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground">2. Предмет договора</h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-4">
                <p>2.1. Исполнитель обязуется предоставить Заказчику вычислительные ресурсы (игровые серверы, виртуальные машины VDS/VPS, сетевые подключения) согласно выбранному тарифному плану.</p>
                <p>2.2. Заказчик обязуется своевременно производить оплату услуг в соответствии с действующими тарифами.</p>
              </div>
            </div>

            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground">3. Порядок расчетов</h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-4">
                <p>3.1. Услуги оказываются на условиях предоплаты. Списание средств производится с внутреннего баланса личного кабинета Пользователя.</p>
                <p>3.2. Все платежи принимаются через официальные процессинговые центры в безналичном порядке.</p>
              </div>
            </div>

            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground">4. Срок действия и прекращение оферты</h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-4">
                <p>4.1. Договор вступает в силу с момента акцепта Оферты и действует до полного исполнения Сторонами своих обязательств.</p>
                <p>4.2. Сервис вправе расторгнуть договор в случае нарушения Заказчиком правил допустимого использования (DDoS, вредоносное ПО, спам).</p>
              </div>
            </div>

            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground">5. Реквизиты и контакты Исполнителя</h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-4">
                <p><strong className="text-foreground">Исполнитель:</strong> Самозанятый Носов Роман Александрович (ИНН: 590852703889)</p>
                <p><strong className="text-foreground">Сайт сервиса:</strong> https://ayeronode.pw</p>
                <p><strong className="text-foreground">Служба поддержки:</strong> support@ayeronode.pw</p>
              </div>
            </div>
          </div>

          <div className="pt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                href="/terms"
                className="flex items-center justify-between p-4 rounded-xl border border-border/60 bg-card/30 hover:bg-card/60 hover:border-primary/40 transition-all group"
              >
                <div>
                  <div className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                    Пользовательское соглашение
                  </div>
                  <div className="text-xs text-muted-foreground">Правила и ограничения сервиса</div>
                </div>
                <ExternalLink className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
              </Link>

              <Link
                href="/refund"
                className="flex items-center justify-between p-4 rounded-xl border border-border/60 bg-card/30 hover:bg-card/60 hover:border-primary/40 transition-all group"
              >
                <div>
                  <div className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                    Политика возврата
                  </div>
                  <div className="text-xs text-muted-foreground">Гарантии и условия возврата средств</div>
                </div>
                <ExternalLink className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer hideCta />
    </main>
  )
}
