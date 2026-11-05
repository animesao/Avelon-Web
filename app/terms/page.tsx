"use client"

import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { 
  ArrowLeft, 
  FileText, 
  ShieldCheck, 
  AlertCircle, 
  Scale, 
  Lock, 
  CreditCard, 
  Server, 
  Ban,
  Clock,
  ExternalLink
} from "lucide-react"

export default function TermsPage() {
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
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/20 bg-primary/10 text-xs font-medium text-primary">
              <FileText className="size-3.5" />
              <span>Юридический документ</span>
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Пользовательское соглашение
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Условия предоставления услуг хостинга, игровых серверов и вычислительных мощностей AyeroNode.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
              <span>Редакция от: <strong>5 ноября 2026 г.</strong></span>
              <span>•</span>
              <span>Сервис: <strong>ayeronode.pw</strong></span>
              <span>•</span>
              <span>Проверка эквайринга: <strong>плаtega</strong></span>
            </div>
          </div>

          {/* Quick Notice Banner */}
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:p-5 flex items-start gap-3.5">
            <ShieldCheck className="size-5 text-primary shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-foreground/90 space-y-1">
              <p className="font-semibold text-foreground">Важное уведомление:</p>
              <p className="text-muted-foreground leading-relaxed">
                Регистрируя аккаунт на платформе AyeroNode или оплачивая любые услуги, вы в полном объёме соглашаетесь с условиями настоящего Соглашения, а также с{" "}
                <Link href="/privacy" className="text-primary underline hover:text-primary/80">Политикой конфиденциальности</Link>{" "}
                и{" "}
                <Link href="/refund" className="text-primary underline hover:text-primary/80">Политикой возврата средств</Link>.
              </p>
            </div>
          </div>

          {/* Document Content */}
          <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-sm p-6 sm:p-8 space-y-8 text-sm sm:text-base leading-relaxed">
            
            {/* Section 1 */}
            <div className="space-y-3">
              <h2 className="font-heading text-xl font-bold text-foreground flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">1</span>
                <span>Общие положения</span>
              </h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-9">
                <p>
                  1.1. Настоящее Пользовательское соглашение (далее — «Соглашение») регулирует отношения между сервисом <strong>AyeroNode</strong> в лице Носова Романа Александровича (далее — «Исполнитель», «Сервис») и любым физическим или юридическим лицом, использующим услуги сайта <strong>ayeronode.pw</strong> (далее — «Пользователь», «Клиент»).
                </p>
                <p>
                  1.2. Регистрация в биллинг-панели, пополнение лицевого счёта или заказ услуг означает полное и безоговорочное принятие (акцепт) всех условий настоящего документа.
                </p>
                <p>
                  1.3. Сервис оставляет за собой право в одностороннем порядке вносить изменения в условия Соглашения. Актуальная редакция всегда публикуется в свободном доступе по адресу <span className="text-foreground font-mono">https://ayeronode.pw/terms</span>.
                </p>
              </div>
            </div>

            {/* Section 2 */}
            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">2</span>
                <span>Предмет соглашения и предоставляемые услуги</span>
              </h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-9">
                <p>
                  2.1. Исполнитель обязуется предоставлять Пользователю услуги по аренде виртуальных игровых серверов (на базе панели Pterodactyl), виртуальных выделенных серверов (VDS / VPS), баз данных и сопутствующей инфраструктуры в соответствии с выбранным тарифным планом.
                </p>
                <p>
                  2.2. Активация услуг производится автоматически после успешной оплаты и подтверждения транзакции платёжным шлюзом.
                </p>
                <p>
                  2.3. Исполнитель обеспечивает сетевую доступность серверов на уровне не менее 99.5% в месяц в соответствии с регламентом SLA.
                </p>
              </div>
            </div>

            {/* Section 3 */}
            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">3</span>
                <span>Учётная запись и безопасность</span>
              </h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-9">
                <p>
                  3.1. При регистрации Пользователь обязуется предоставить действующий адрес электронной почты.
                </p>
                <p>
                  3.2. Пользователь несёт полную персональную ответственность за сохранность аутентификационных данных (паролей, токенов, ключей доступа) и за все действия, совершённые под его учётной записью.
                </p>
                <p>
                  3.3. В случае подозрения на несанкционированный доступ Клиент обязан незамедлительно сменить пароль и уведомить службу технической поддержки Сервиса.
                </p>
              </div>
            </div>

            {/* Section 4 */}
            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-rose-500 flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-rose-500/10 text-xs font-bold text-rose-500">4</span>
                <span>Правила допустимого использования (AUP) и запрещённая деятельность</span>
              </h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-9">
                <p>
                  На оборудовании и в сети Исполнителя <strong>строго запрещено</strong>:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-foreground/90">
                  <li>Осуществление или участие в сетевых атаках (DDoS, DoS, SYN-flood, amplification attacks).</li>
                  <li>Сканирование портов, поиск уязвимостей сторонних хостов без письменного согласия их владельцев.</li>
                  <li>Распространение вредоносного программного обеспечения, троянов, вирусов, эксплойтов, ботнетов.</li>
                  <li>Массовая рассылка нежелательных сообщений (SPAM), фишинг и создание поддельных ресурсов.</li>
                  <li>Скрытый майнинг криптовалют без предварительного согласования с администрацией.</li>
                  <li>Размещение или передача материалов, нарушающих действующее законодательство (включая авторские права, экстремизм, порнографические материалы с участием несовершеннолетних).</li>
                </ul>
                <div className="mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>Нарушение любого из пунктов раздела 4 влечёт немедленную блокировку услуг без права на возврат средств.</span>
                </div>
              </div>
            </div>

            {/* Section 5 */}
            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">5</span>
                <span>Оплата, продление и приостановка услуг</span>
              </h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-9">
                <p>
                  5.1. Услуги предоставляются на условиях 100% предоплаты в соответствии с тарифами, опубликованными на сайте.
                </p>
                <p>
                  5.2. Приём и обработка платежей осуществляется через платёжный агрегатор <strong>Platega</strong> (СБП НСПК, Криптоплатежи). Максимальный лимит на одну платёжную транзакцию составляет <strong>10 000 ₽</strong>.
                </p>
                <p>
                  5.3. При создании транзакции в платёжный шлюз в обязательном порядке передаётся действующий Email Пользователя для подтверждения оплаты и отправки фискального чека.
                </p>
                <p>
                  5.4. Клиент обязуется своевременно производить оплату продления серверов. При окончании оплаченного периода сервер переводится в статус заморозки (SUSPENDED).
                </p>
                <p>
                  5.5. Сервер хранится в состоянии заморозки в течение 72 часов (грейс-период). По истечении этого срока, при отсутствии оплаты, сервер и все связанные с ним файлы безвозвратно удаляются автоматической системой.
                </p>
              </div>
            </div>

            {/* Section 6 */}
            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">6</span>
                <span>Ограничение ответственности и резервные копии</span>
              </h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-9">
                <p>
                  6.1. Пользователь самостоятельно несёт ответственность за сохранность своих данных и создание регулярных резервных копий (бэкапов) через встроенный функционал панели управления.
                </p>
                <p>
                  6.2. Исполнитель не несёт ответственности за косвенные убытки, упущенную выгоду или потерю данных, возникшие в результате сбоев в работе клиентского программного обеспечения или действий третьих лиц.
                </p>
                <p>
                  6.3. Совокупная ответственность Исполнителя по любым претензиям ограничивается стоимостью оплаченных Пользователем услуг за последний расчётный месяц.
                </p>
              </div>
            </div>

            {/* Section 7 */}
            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">7</span>
                <span>Контакты и поддержка</span>
              </h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-9">
                <p>
                  По всем вопросам, связанным с оказанием услуг и исполнением Соглашения:
                </p>
                <ul className="space-y-1.5 text-foreground/90">
                  <li>• Самозанятый (Плательщик НПД): <strong>Носов Роман Александрович</strong> (ИНН: 590852703889)</li>
                  <li>• Электронная почта службы поддержки: <a href="mailto:support@ayeronode.pw" className="text-primary underline">support@ayeronode.pw</a></li>
                  <li>• Тикет-система в личном кабинете: <a href="https://ayeronode.pw/client" className="text-primary underline">https://ayeronode.pw/client</a></li>
                  <li>• Отдел по работе с жалобами и нарушениями: <a href="mailto:abuse@ayeronode.pw" className="text-primary underline">abuse@ayeronode.pw</a></li>
                  <li>• Официальный сайт сервиса: <span className="font-mono text-primary">https://ayeronode.pw</span></li>
                </ul>
                <div className="mt-3 p-2.5 rounded-xl bg-card border border-border/50 text-xs text-muted-foreground">
                  Кодовый идентификатор согласования эквайринга: <strong className="text-foreground font-mono">плаtega</strong>
                </div>
              </div>
            </div>

          </div>

          {/* Quick Legal Links Grid */}
          <div className="pt-4">
            <h3 className="font-heading text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
              Другие юридические документы
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Link
                href="/privacy"
                className="flex items-center justify-between p-4 rounded-xl border border-border/60 bg-card/30 hover:bg-card/60 hover:border-primary/40 transition-all group"
              >
                <div>
                  <div className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                    Конфиденциальность
                  </div>
                  <div className="text-xs text-muted-foreground">Обработка персональных данных</div>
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
                  <div className="text-xs text-muted-foreground">Условия возврата средств</div>
                </div>
                <ExternalLink className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
              </Link>

              <Link
                href="/docs"
                className="flex items-center justify-between p-4 rounded-xl border border-border/60 bg-card/30 hover:bg-card/60 hover:border-primary/40 transition-all group"
              >
                <div>
                  <div className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                    Документация
                  </div>
                  <div className="text-xs text-muted-foreground">Инструкции и регламенты</div>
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
