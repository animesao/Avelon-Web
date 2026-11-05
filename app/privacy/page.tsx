"use client"

import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { 
  ArrowLeft, 
  Lock, 
  ShieldCheck, 
  KeyRound, 
  EyeOff, 
  Database, 
  FileCheck2, 
  Trash2,
  ExternalLink
} from "lucide-react"

export default function PrivacyPage() {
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
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-blue-500/20 bg-blue-500/10 text-xs font-medium text-blue-400">
              <Lock className="size-3.5" />
              <span>Защита данных</span>
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Политика конфиденциальности
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Как сервис AyeroNode собирает, обрабатывает, хранит и защищает вашу персональную информацию.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
              <span>Редакция от: <strong>5 ноября 2026 г.</strong></span>
              <span>•</span>
              <span>Сервис: <strong>ayeronode.pw</strong></span>
              <span>•</span>
              <span>Проверка эквайринга: <strong>плаtega</strong></span>
            </div>
          </div>

          {/* Quick Privacy Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="rounded-2xl border border-border/60 bg-card/40 p-4 space-y-1.5">
              <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <ShieldCheck className="size-4" />
              </div>
              <h4 className="font-semibold text-sm text-foreground">Шифрование AES-256</h4>
              <p className="text-xs text-muted-foreground">
                Все пароли и критические данные шифруются современными криптографическими алгоритмами.
              </p>
            </div>

            <div className="rounded-2xl border border-border/60 bg-card/40 p-4 space-y-1.5">
              <div className="size-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
                <EyeOff className="size-4" />
              </div>
              <h4 className="font-semibold text-sm text-foreground">Без передачи рекламе</h4>
              <p className="text-xs text-muted-foreground">
                Мы никогда не продаём и не передаём контактные данные сторонним рекламным сетям.
              </p>
            </div>

            <div className="rounded-2xl border border-border/60 bg-card/40 p-4 space-y-1.5">
              <div className="size-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
                <Trash2 className="size-4" />
              </div>
              <h4 className="font-semibold text-sm text-foreground">Полный контроль</h4>
              <p className="text-xs text-muted-foreground">
                Вы можете запросить выгрузку или полное удаление своего аккаунта и данных в один клик.
              </p>
            </div>
          </div>

          {/* Policy Document Content */}
          <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-sm p-6 sm:p-8 space-y-8 text-sm sm:text-base leading-relaxed">
            
            {/* Section 1 */}
            <div className="space-y-3">
              <h2 className="font-heading text-xl font-bold text-foreground flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-blue-500/10 text-xs font-bold text-blue-400">1</span>
                <span>Общие положения</span>
              </h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-9">
                <p>
                  1.1. Настоящая Политика конфиденциальности определяет порядок обработки и меры по обеспечению безопасности персональных данных, предпринимаемые сервисом <strong>AyeroNode</strong> в лице самозанятого Носова Романа Александровича (ИНН: 590852703889, адрес сайта: <strong>https://ayeronode.pw</strong>).
                </p>
                <p>
                  1.2. Сервис считает важнейшей целью соблюдение прав и свобод человека при обработке персональных данных, включая защиту прав на неприкосновенность частной жизни и коммерческую тайну.
                </p>
              </div>
            </div>

            {/* Section 2 */}
            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-blue-500/10 text-xs font-bold text-blue-400">2</span>
                <span>Какие данные мы собираем</span>
              </h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-9">
                <p>Мы обрабатываем только минимально необходимый объём данных для функционирования услуг:</p>
                <ul className="list-disc pl-5 space-y-1 text-foreground/90">
                  <li><strong>Адрес электронной почты (Email)</strong> — используется для входа в систему, восстановления паролей, доставки критических системных уведомлений и счетов.</li>
                  <li><strong>Имя пользователя / Никнейм</strong> — для персонализации интерфейса и обращений в поддержке.</li>
                  <li><strong>IP-адреса и технические логи</strong> — собираются в целях безопасности, противодействия мошенничеству (антифрод) и расследования несанкционированного доступа.</li>
                  <li><strong>История финансовых транзакций</strong> — номера заказов, суммы, выбранный способ оплаты и статус платежа (без хранения данных банковских карт).</li>
                </ul>
                <div className="p-3 rounded-xl bg-card border border-border/60 text-xs text-muted-foreground space-y-1.5">
                  <p>
                    💳 <strong>Важно:</strong> Платформа AyeroNode <strong>не хранит</strong> данные ваших банковских карт. Приём платежей осуществляется через платёжный агрегатор <strong>Platega</strong> (СБП НСПК, Криптоплатежи) в соответствии со стандартом безопасности PCI DSS.
                  </p>
                  <p>
                    📧 При создании транзакции в платёжный шлюз в обязательном порядке передаётся адрес электронной почты (Email) Пользователя для отправки электронного чека и идентификации транзакции. Максимальный лимит на одну транзакцию составляет 10 000 ₽.
                  </p>
                </div>
              </div>
            </div>

            {/* Section 3 */}
            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-blue-500/10 text-xs font-bold text-blue-400">3</span>
                <span>Цели обработки информации</span>
              </h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-9">
                <ul className="list-disc pl-5 space-y-1.5 text-foreground/90">
                  <li>Предоставление доступа к биллинг-панели и панели управления серверами (Pterodactyl / VMmanager).</li>
                  <li>Идентификация Пользователя и предотвращение несанкционированного использования учётных записей.</li>
                  <li>Уведомление Клиента о приближающемся окончании срока аренды серверов, технических работах или изменениях тарифов.</li>
                  <li>Оказание квалифицированной круглосуточной технической поддержки.</li>
                </ul>
              </div>
            </div>

            {/* Section 4 */}
            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-blue-500/10 text-xs font-bold text-blue-400">4</span>
                <span>Меры по защите персональных данных</span>
              </h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-9">
                <p>Безопасность персональных данных обеспечивается комплексом правовых, организационных и технических мер:</p>
                <ul className="list-disc pl-5 space-y-1 text-foreground/90">
                  <li>Все соединения с сайтом и API защищены криптографическим протоколом TLS 1.3 с механизмом HSTS.</li>
                  <li>Пароли учётных записей хешируются с использованием стойких криптографических функций с солью (Argon2 / Bcrypt).</li>
                  <li>Служебные пароли игровых серверов шифруются на сервере алгоритмом AES-256-CBC.</li>
                  <li>Базы данных изолированы и защищены межсетевыми экранами от прямого доступа извне.</li>
                </ul>
              </div>
            </div>

            {/* Section 5 */}
            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-blue-500/10 text-xs font-bold text-blue-400">5</span>
                <span>Использование файлов Cookie</span>
              </h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-9">
                <p>
                  5.1. Сайт использует файлы Cookie исключительно для обеспечения авторизации пользователя (`auth-token`), сохранения выбранной темы оформления (светлая/тёмная) и предотвращения CSRF-атак.
                </p>
                <p>
                  5.2. Мы не используем Cookie сторонних рекламных трекеров для отслеживания поведения за пределами сайта.
                </p>
              </div>
            </div>

            {/* Section 6 */}
            <div className="space-y-3 border-t border-border/40 pt-6">
              <h2 className="font-heading text-xl font-bold text-foreground flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-blue-500/10 text-xs font-bold text-blue-400">6</span>
                <span>Права пользователя и удаление данных</span>
              </h2>
              <div className="space-y-2 text-muted-foreground text-sm pl-9">
                <p>
                  6.1. Пользователь имеет право в любой момент запросить сведения об обрабатываемых персональных данных или изменить их в личном кабинете.
                </p>
                <p>
                  6.2. Пользователь может в любой момент удалить свой аккаунт через раздел <strong>«Настройки профиля»</strong> либо направив запрос на <a href="mailto:support@ayeronode.pw" className="text-primary underline">support@ayeronode.pw</a>. При удалении аккаунта все персональные данные и серверные конфигурации удаляются из системы без возможности восстановления.
                </p>
              </div>
            </div>

          </div>

          {/* Quick Legal Links Grid */}
          <div className="pt-4">
            <h3 className="font-heading text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
              Связанные документы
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
                  <div className="text-xs text-muted-foreground">Правила и условия сервиса</div>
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
                href="/support"
                className="flex items-center justify-between p-4 rounded-xl border border-border/60 bg-card/30 hover:bg-card/60 hover:border-primary/40 transition-all group"
              >
                <div>
                  <div className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                    Служба поддержки
                  </div>
                  <div className="text-xs text-muted-foreground">Помощь 24/7</div>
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
