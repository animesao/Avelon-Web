"use client"

import { useState } from "react"
import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import {
  FileText,
  ScrollText,
  Lock,
  RotateCcw,
  Shield,
  Scale,
  Server,
  Terminal,
  CreditCard,
  Building2,
  ExternalLink,
  ChevronRight,
  Search,
  BookOpen,
  Headphones,
  CheckCircle2,
  Copy,
  Check,
  Zap,
  HelpCircle,
  Download,
  X,
} from "lucide-react"

// Юридические документы сервиса
const legalDocs = [
  {
    id: "terms",
    title: "Пользовательское соглашение",
    description: "Правила использования услуг хостинга, права и обязанности пользователя и исполнителя.",
    icon: FileText,
    href: "/terms",
    tag: "Основной документ",
  },
  {
    id: "offer",
    title: "Публичная оферта",
    description: "Официальное предложение на оказание услуг хостинга игровых серверов и VDS.",
    icon: ScrollText,
    href: "/offer",
    tag: "Договор",
  },
  {
    id: "privacy",
    title: "Политика конфиденциальности",
    description: "Порядок сбора, хранения и 256-bit шифрования персональных данных пользователей.",
    icon: Lock,
    href: "/privacy",
    tag: "Безопасность",
  },
  {
    id: "refund",
    title: "Политика возврата средств",
    description: "Прозрачные условия и регламент возврата неиспользованных денежных средств на баланс.",
    icon: RotateCcw,
    href: "/refund",
    tag: "Финансы",
  },
  {
    id: "sla",
    title: "Соглашение об уровне сервиса (SLA)",
    description: "Гарантия доступности инфраструктуры 99.98% и правила компенсаций за время простоя.",
    icon: Shield,
    href: "/sla",
    tag: "Аптайм 99.98%",
  },
  {
    id: "liability",
    title: "Ограничение ответственности",
    description: "Пределы ответственности исполнителя, правила допустимого использования и безопасность.",
    icon: Scale,
    href: "/terms#liability",
    tag: "Правила сети",
  },
]

// Технические инструкции
const technicalGuides = [
  {
    id: "ssh-connect",
    title: "Подключение к VDS по SSH и SFTP",
    category: "VDS хостинг",
    description: "Как подключиться к виртуальному серверу через консоль Linux/macOS или PuTTY на Windows.",
    commands: [
      { label: "Подключение по SSH (терминал)", cmd: "ssh root@ВАШ_IP_СЕРВЕРА" },
      { label: "Обновление пакетов после первого входа", cmd: "apt update && apt upgrade -y" },
    ],
    tips: [
      "Пароль root и IP-адрес отправляются на ваш email сразу после создания сервера.",
      "Для безопасной передачи файлов используйте SFTP-клиент FileZilla или WinSCP на 22 порту.",
    ],
  },
  {
    id: "pterodactyl",
    title: "Работа с панелью Pterodactyl",
    category: "Игровые серверы",
    description: "Управление серверами Minecraft, ботов Telegram и Discord через веб-консоль.",
    commands: [
      { label: "Адрес игровой панели", cmd: "https://panel.ayeronode.pw" },
    ],
    tips: [
      "Логин и пароль от Pterodactyl создаются автоматически и доступны во вкладке «Настройки» кабинета.",
      "Для смены версии ядра Minecraft перейдите в раздел «Startup» или используйте менеджер файлов.",
    ],
  },
  {
    id: "vmmanager",
    title: "Управление серверами в VMmanager 6",
    category: "VDS хостинг",
    description: "Переустановка операционной системы, VNC-консоль, мониторинг нагрузки и перезагрузка.",
    commands: [
      { label: "Адрес панели VMmanager 6", cmd: "https://vm.ayeronode.pw" },
    ],
    tips: [
      "Доступна переустановка в 1 клик: Ubuntu (20.04/22.04/24.04), Debian (11/12), AlmaLinux и Windows Server.",
      "Если сервер перестал отвечать по сети, откройте VNC-консоль прямо в панели управления.",
    ],
  },
  {
    id: "anti-ddos",
    title: "Защита от DDoS-атак",
    category: "Безопасность",
    description: "Многоуровневая фильтрация трафика Game Anti-DDoS емкостью до 3.2 Тбит/с.",
    commands: [
      { label: "Проверка пинга и задержки", cmd: "ping ayeronode.pw" },
    ],
    tips: [
      "Защита активирована по умолчанию для всех тарифов и не требует дополнительной настройки.",
      "Фильтруются атаки уровней L3/L4 (SYN Flood, UDP Flood, NTP Amplification) и L7 HTTP(S).",
    ],
  },
]

// Инструкция по платежам Platega
const plategaInfo = [
  {
    method: "СБП НСПК (Система быстрых платежей)",
    fee: "8.5%",
    desc: "Моментальное пополнение по QR-коду или ссылке в приложении любого банка РФ (Сбер, Т-Банк, ВТБ, Альфа и др.).",
    limit: "до 10 000 ₽ за 1 транзакцию",
  },
  {
    method: "Криптоплатежи (Crypto Gateway)",
    fee: "5.0%",
    desc: "Быстрое зачисление в USDT (TRC-20, TON), TON, Bitcoin и Ethereum без посредников.",
    limit: "до 10 000 ₽ за 1 транзакцию",
  },
]

export default function DocsPage() {
  const [activeTab, setActiveTab] = useState<"legal" | "guides" | "billing" | "contacts">("legal")
  const [searchQuery, setSearchQuery] = useState("")
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null)

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedCmd(text)
    setTimeout(() => setCopiedCmd(null), 2000)
  }

  // Фильтрация документов по поиску
  const filteredLegal = legalDocs.filter(
    (d) =>
      d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.description.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredGuides = technicalGuides.filter(
    (g) =>
      g.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.category.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col selection:bg-primary/20 selection:text-primary">
      <Navbar />

      <div className="flex-1 px-4 sm:px-6 lg:px-8 pt-28 pb-20 max-w-6xl mx-auto w-full">
        {/* Шапка документации */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-card/80 via-card/40 to-background/60 p-8 sm:p-10 mb-8 backdrop-blur-2xl shadow-2xl">
          <div className="absolute -top-24 -right-24 size-72 bg-primary/15 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider mb-4">
              <BookOpen className="size-3.5" />
              <span>Центр документации и базы знаний</span>
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              Документация AyeroNode
            </h1>
            <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
              Официальные юридические документы, регламенты эквайринга, руководства по настройке игровых серверов и VDS, а также реквизиты сервиса.
            </p>

            {/* Поисковая строка */}
            <div className="mt-6 relative max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск по документам и инструкциям..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/10 bg-background/60 backdrop-blur-md text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              />
            </div>
          </div>
        </div>

        {/* Навигационные табы */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-4 mb-8 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab("legal")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "legal"
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                : "bg-card/40 text-muted-foreground hover:text-foreground hover:bg-card/70 border border-white/5"
            }`}
          >
            <FileText className="size-4" />
            <span>Юридические документы</span>
          </button>

          <button
            onClick={() => setActiveTab("guides")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "guides"
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                : "bg-card/40 text-muted-foreground hover:text-foreground hover:bg-card/70 border border-white/5"
            }`}
          >
            <Terminal className="size-4" />
            <span>База знаний и инструкции</span>
          </button>

          <button
            onClick={() => setActiveTab("billing")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "billing"
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                : "bg-card/40 text-muted-foreground hover:text-foreground hover:bg-card/70 border border-white/5"
            }`}
          >
            <CreditCard className="size-4" />
            <span>Оплата и эквайринг (Platega)</span>
          </button>

          <button
            onClick={() => setActiveTab("contacts")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "contacts"
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                : "bg-card/40 text-muted-foreground hover:text-foreground hover:bg-card/70 border border-white/5"
            }`}
          >
            <Building2 className="size-4" />
            <span>Реквизиты и контакты</span>
          </button>
        </div>

        {/* ТАБ 1: Юридические документы */}
        {activeTab === "legal" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredLegal.map((doc) => {
                const Icon = doc.icon
                return (
                  <Link
                    key={doc.id}
                    href={doc.href}
                    className="group relative flex flex-col justify-between p-6 rounded-2xl border border-white/10 bg-card/40 backdrop-blur-xl hover:border-primary/40 hover:bg-card/70 transition-all duration-300 hover:scale-[1.01] hover:shadow-xl hover:shadow-primary/5"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="size-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                          <Icon className="size-5" />
                        </div>
                        <span className="text-[11px] font-semibold text-muted-foreground bg-muted/40 px-2.5 py-1 rounded-full border border-white/5">
                          {doc.tag}
                        </span>
                      </div>
                      <h3 className="font-heading text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                        {doc.title}
                      </h3>
                      <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                        {doc.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-xs font-semibold text-muted-foreground group-hover:text-foreground transition-colors">
                      <span>Перейти к документу</span>
                      <ExternalLink className="size-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </Link>
                )
              })}
            </div>

            {/* Карточка юридической силы */}
            <div className="rounded-2xl border border-white/10 bg-card/30 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="size-6 text-emerald-400 shrink-0" />
                <div>
                  <h4 className="font-heading font-bold text-sm text-foreground">
                    Все документы имеют полную юридическую силу
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Составлены в строгом соответствии с законодательством РФ и требованиями платёжного шлюза Platega.
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono text-muted-foreground/80 bg-background/60 px-3 py-1.5 rounded-xl border border-white/5">
                Актуальная редакция: ноябрь 2026 г.
              </span>
            </div>
          </div>
        )}

        {/* ТАБ 2: База знаний и инструкции */}
        {activeTab === "guides" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredGuides.map((guide) => (
                <div
                  key={guide.id}
                  className="rounded-2xl border border-white/10 bg-card/40 backdrop-blur-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-primary bg-primary/10 border border-primary/20 px-2.5 py-1 rounded-md">
                        {guide.category}
                      </span>
                    </div>
                    <h3 className="font-heading text-lg font-bold text-foreground mb-2">
                      {guide.title}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed mb-4">
                      {guide.description}
                    </p>

                    {/* Команды */}
                    <div className="space-y-2 mb-4">
                      {guide.commands.map((c, i) => (
                        <div key={i} className="space-y-1">
                          <span className="text-[11px] text-muted-foreground/80 block">{c.label}:</span>
                          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-background/80 border border-white/10 font-mono text-xs text-primary">
                            <span className="truncate mr-2">{c.cmd}</span>
                            <button
                              onClick={() => handleCopy(c.cmd)}
                              className="text-muted-foreground hover:text-foreground transition-colors p-1"
                              title="Копировать команду"
                            >
                              {copiedCmd === c.cmd ? (
                                <Check className="size-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="size-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Советы */}
                    <ul className="space-y-1.5 border-t border-white/5 pt-3">
                      {guide.tips.map((tip, idx) => (
                        <li key={idx} className="text-[11px] text-muted-foreground flex items-start gap-2">
                          <span className="size-1 rounded-full bg-primary mt-1.5 shrink-0" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ТАБ 3: Оплата и эквайринг (Platega) */}
        {activeTab === "billing" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-primary/30 bg-primary/10 p-5 flex items-center justify-between text-xs backdrop-blur-md">
              <div className="flex items-center gap-3">
                <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-muted-foreground">Платёжный провайдер проекта:</span>
                <span className="font-mono font-bold text-foreground bg-background/80 px-2.5 py-1 rounded-lg border border-white/10">
                  Platega
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Проверочное слово:</span>
                <span className="font-mono font-bold text-emerald-400 bg-background/80 px-2 py-0.5 rounded border border-emerald-500/30">
                  плаtega
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {plategaInfo.map((p, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/10 bg-card/40 backdrop-blur-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-heading font-bold text-sm text-foreground">
                        {p.method}
                      </span>
                      <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                        Комиссия: {p.fee}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed mb-4">
                      {p.desc}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Лимит провайдера:</span>
                    <span className="font-mono font-semibold text-foreground">{p.limit}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-white/10 bg-card/30 p-6 space-y-4">
              <h3 className="font-heading text-base font-bold text-foreground">
                Правила проведения и регламент зачисления платежей
              </h3>
              <div className="space-y-3 text-xs text-muted-foreground leading-relaxed">
                <p>
                  1. Все платежи обрабатываются через защищённое 256-битное SSL-соединение платёжного шлюза Platega.
                </p>
                <p>
                  2. При создании платежа обязательно указывается и валидируется адрес электронной почты клиента, на который направляется электронный чек и подтверждение транзакции.
                </p>
                <p>
                  3. Установлен строгий лимит — не более <strong>10 000 ₽</strong> за одну транзакцию.
                </p>
                <p>
                  4. Средства поступают на виртуальный баланс аккаунта в режиме реального времени сразу после подтверждения транзакции банком или сетью блокчейн.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ТАБ 4: Реквизиты и контакты */}
        {activeTab === "contacts" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-white/10 bg-card/40 backdrop-blur-xl p-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="size-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                  <Building2 className="size-6" />
                </div>
                <div>
                  <h3 className="font-heading text-xl font-bold text-foreground">
                    Реквизиты сервиса AyeroNode
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Информация об исполнителе и официальные каналы связи
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/10">
                <div className="space-y-3 text-sm">
                  <div>
                    <span className="text-xs text-muted-foreground block">Исполнитель:</span>
                    <span className="font-semibold text-foreground">
                      Самозанятый Носов Роман Александрович
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block">Статус:</span>
                    <span className="text-foreground">
                      Плательщик налога на профессиональный доход (НПД)
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block">ИНН:</span>
                    <span className="font-mono text-foreground">590852703889</span>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block">Сайт сервиса:</span>
                    <span className="font-mono text-primary">https://ayeronode.pw</span>
                  </div>
                </div>

                <div className="space-y-3 text-sm">
                  <div>
                    <span className="text-xs text-muted-foreground block">Официальная почта поддержки:</span>
                    <a
                      href="mailto:support@ayeronode.pw"
                      className="font-mono text-primary hover:underline"
                    >
                      support@ayeronode.pw
                    </a>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block">Отдел жалоб и нарушений (Abuse):</span>
                    <a
                      href="mailto:abuse@ayeronode.pw"
                      className="font-mono text-primary hover:underline"
                    >
                      abuse@ayeronode.pw
                    </a>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block">Тикет-система:</span>
                    <Link
                      href="/client?tab=tickets"
                      className="text-foreground hover:text-primary transition-colors inline-flex items-center gap-1 font-medium"
                    >
                      <span>Личный кабинет ➔ Тикеты</span>
                      <ExternalLink className="size-3" />
                    </Link>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block">Время работы поддержки:</span>
                    <span className="text-emerald-400 font-medium">24/7 (круглосуточно)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Быстрые действия */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Link
                href="/support"
                className="p-5 rounded-2xl border border-white/10 bg-card/30 hover:border-primary/40 hover:bg-card/60 transition-all group flex items-center justify-between"
              >
                <div>
                  <div className="font-heading font-bold text-sm text-foreground group-hover:text-primary transition-colors">
                    Центр поддержки
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">Контакты и тикеты</div>
                </div>
                <Headphones className="size-5 text-muted-foreground group-hover:text-primary transition-colors" />
              </Link>

              <Link
                href="/client?tab=create"
                className="p-5 rounded-2xl border border-white/10 bg-card/30 hover:border-primary/40 hover:bg-card/60 transition-all group flex items-center justify-between"
              >
                <div>
                  <div className="font-heading font-bold text-sm text-foreground group-hover:text-primary transition-colors">
                    Заказ сервера
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">Minecraft, боты и VDS</div>
                </div>
                <Zap className="size-5 text-muted-foreground group-hover:text-primary transition-colors" />
              </Link>

              <Link
                href="/status"
                className="p-5 rounded-2xl border border-white/10 bg-card/30 hover:border-primary/40 hover:bg-card/60 transition-all group flex items-center justify-between"
              >
                <div>
                  <div className="font-heading font-bold text-sm text-foreground group-hover:text-primary transition-colors">
                    Статус серверов
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">Мониторинг сети 99.98%</div>
                </div>
                <Server className="size-5 text-muted-foreground group-hover:text-primary transition-colors" />
              </Link>
            </div>
          </div>
        )}
      </div>

      <Footer />
    </main>
  )
}
