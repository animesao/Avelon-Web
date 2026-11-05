"use client"

import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { 
  ArrowLeft, 
  RotateCcw, 
  ShieldCheck, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  CreditCard, 
  AlertTriangle,
  HelpCircle,
  ExternalLink
} from "lucide-react"

export default function RefundPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <Navbar />

      <section className="px-4 sm:px-8 md:px-16 lg:px-24 pt-28 pb-20">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Breadcrumb Navigation */}
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors group"
            >
              <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
              <span>На главную</span>
            </Link>
          </div>

          {/* Header */}
          <div className="space-y-3 border-b border-border/60 pb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 text-xs font-medium text-emerald-400">
              <RotateCcw className="size-3.5" />
              <span>Гарантия прозрачности</span>
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Политика возврата средств
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Условия, правила и порядок возврата денежных средств клиентам сервиса AyeroNode.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
              <span>Редакция от: <strong>1 ноября 2026 г.</strong></span>
              <span>•</span>
              <span>Сервис: <strong>ayeronode.pw</strong></span>
              <span>•</span>
              <span>Гарантия: <strong>Money-back 24ч / 14 дн.</strong></span>
            </div>
          </div>

          {/* Guarantee Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 space-y-2">
              <div className="flex items-center gap-2.5 text-emerald-400 font-bold text-sm">
                <CheckCircle2 className="size-5" />
                <span>24 часа на пробу сервера</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Если заказанный сервер не подошёл по характеристикам или у вас возникли сложности с конфигурацией, вы можете запросить полный возврат в течение 24 часов с момента первой активации.
              </p>
            </div>

            <div className="rounded-2xl border border-blue-500/30 bg-blue-500/5 p-5 space-y-2">
              <div className="flex items-center gap-2.5 text-blue-400 font-bold text-sm">
                <ShieldCheck className="size-5" />
                <span>14 дней на остаток баланса</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Неиспользованные денежные средства, внесённые на баланс личного кабинета, могут быть возвращены на ваши исходные платёжные реквизиты в течение 14 календарных дней.
              </p>
            </div>
          </div>

          {/* Detailed Document Content */}
          <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-sm p-6 sm:p-8 space-y-8 text-sm sm:text-base leading-relaxed">
            
            {/* Section 1 */}
            <div className="space-y-3">
              <h2 className="font-heading text-xl font-bold text-foreground flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-xs font-bold text-emerald-400">1</span>
                <span>Общие положения</span>
              </h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-9">
                <p>
                  1.1. Сервис <strong>AyeroNode</strong> (далее — «Сервис») придерживается политики честного и прозрачного обслуживания клиентов.
                </p>
                <p>
                  1.2. Возврат денежных средств осуществляется тем же способом и на те же реквизиты, с которых было произведено пополнение счёта (банковская карта, СБП, электронный кошелёк, криптовалюта).
                </p>
                <p>
                  1.3. При возврате средств комиссии платёжных систем, удержанные сторонними процессинговыми центрами при проведении платежа, могут не подлежать компенсации.
                </p>
              </div>
            </div>

            {/* Section 2 */}
            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-xs font-bold text-emerald-400">2</span>
                <span>Автоматический перерасчёт при удалении сервера</span>
              </h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-9">
                <p>
                  2.1. Если вы решили отказаться от услуги до окончания оплаченного срока аренды, вы можете самостоятельно удалить сервер через панель управления в разделе <strong>«Серверы»</strong>.
                </p>
                <p>
                  2.2. Система производит пропорциональный перерасчёт за оставшиеся полные дни неиспользованной аренды и автоматически зачисляет соответствующую сумму обратно на баланс вашего аккаунта.
                </p>
                <p>
                  2.3. За бесплатные и промо-серверы возврат средств на баланс не начисляется.
                </p>
              </div>
            </div>

            {/* Section 3 */}
            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-rose-500 flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-rose-500/10 text-xs font-bold text-rose-500">3</span>
                <span>Случаи, когда возврат НЕ осуществляется</span>
              </h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-9">
                <p>Возврат денежных средств не производится в следующих случаях:</p>
                <ul className="list-disc pl-5 space-y-1.5 text-foreground/90">
                  <li>Блокировка аккаунта или сервера за нарушение Правил допустимого использования (DDoS-атаки, спам, фишинг, вредоносное ПО).</li>
                  <li>Поступление обоснованных жалоб (Abuse-reports) от дата-центров или правоохранительных органов на деятельность клиента.</li>
                  <li>Отказ от индивидуально зарегистрированных доменных имён и SSL-сертификатов (в силу необратимости регистрации в международных реестрах).</li>
                  <li>Запрос на возврат средств по истечении 14 дней с момента пополнения баланса.</li>
                </ul>
              </div>
            </div>

            {/* Section 4 */}
            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-xs font-bold text-emerald-400">4</span>
                <span>Порядок подачи заявки на возврат</span>
              </h2>
              <div className="space-y-3 text-muted-foreground text-sm pl-9">
                <p>Для оформления вывода средств с баланса на внешние реквизиты:</p>
                <ol className="list-decimal pl-5 space-y-2 text-foreground/90">
                  <li>
                    Создайте тикет в нашем официальном Discord-сервере (<a href="https://dsc.gg/ayeronode" target="_blank" rel="noopener noreferrer" className="text-primary underline">dsc.gg/ayeronode</a>) в канале поддержки либо направьте письмо на <a href="mailto:support@ayeronode.pw" className="text-primary underline">support@ayeronode.pw</a>.
                  </li>
                  <li>
                    Укажите:
                    <ul className="list-disc pl-5 mt-1 text-xs text-muted-foreground space-y-1">
                      <li>Email вашего аккаунта в AyeroNode</li>
                      <li>Причину запроса на возврат</li>
                      <li>Номер транзакции пополнения и исходные платёжные реквизиты</li>
                    </ul>
                  </li>
                  <li>
                    Заявка рассматривается финансовым отделом в течение <strong>24 часов</strong>. После одобрения фактическое зачисление средств банком занимает от 1 до 5 рабочих дней.
                  </li>
                </ol>
              </div>
            </div>

          </div>

          {/* Quick Legal Links Grid */}
          <div className="pt-4">
            <h3 className="font-heading text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
              Связанные разделы
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Link
                href="/terms"
                className="flex items-center justify-between p-4 rounded-xl border border-border/60 bg-card/30 hover:bg-card/60 hover:border-primary/40 transition-all group"
              >
                <div>
                  <div className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                    Пользовательское соглашение
                  </div>
                  <div className="text-xs text-muted-foreground">Условия предоставления услуг</div>
                </div>
                <ExternalLink className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
              </Link>

              <Link
                href="/privacy"
                className="flex items-center justify-between p-4 rounded-xl border border-border/60 bg-card/30 hover:bg-card/60 hover:border-primary/40 transition-all group"
              >
                <div>
                  <div className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                    Конфиденциальность
                  </div>
                  <div className="text-xs text-muted-foreground">Защита личных данных</div>
                </div>
                <ExternalLink className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
              </Link>

              <Link
                href="/support"
                className="flex items-center justify-between p-4 rounded-xl border border-border/60 bg-card/30 hover:bg-card/60 hover:border-primary/40 transition-all group"
              >
                <div>
                  <div className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                    Поддержка 24/7
                  </div>
                  <div className="text-xs text-muted-foreground">Задать вопрос специалисту</div>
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
