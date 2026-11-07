"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { User, ServerData } from "../types"
import { 
  Wallet, Plus, ArrowUpRight, ArrowDownRight, Zap, Receipt, 
  CreditCard, Bitcoin, ShieldCheck, Clock, ChevronLeft, ChevronRight,
  TrendingDown, CheckCircle2, Sparkles, AlertCircle, FileText, QrCode
} from "lucide-react"
import Image from "next/image"

interface Transaction {
  id: string
  type: string
  amount: number
  description: string
  createdAt: string
}

interface BillingTabProps {
  user: User
  servers: ServerData[]
}

const PRESET_AMOUNTS = [100, 300, 500, 1000, 3000, 5000, 10000]

export function BillingTab({ user, servers }: BillingTabProps) {
  const router = useRouter()
  const [selectedAmount, setSelectedAmount] = useState<number | null>(300)
  const [customAmount, setCustomAmount] = useState("")
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loadingTx, setLoadingTx] = useState(true)
  const [page, setPage] = useState(1)

  const monthlyExpenses = servers.reduce((acc, s) => acc + s.plan.price, 0)
  const dailyExpenses = monthlyExpenses > 0 ? (monthlyExpenses / 30) : 0
  const daysRemaining = monthlyExpenses > 0 ? Math.floor(user.balance / dailyExpenses) : Infinity

  useEffect(() => {
    setLoadingTx(true)
    fetch("/api/user/transactions")
      .then(r => r.json())
      .then(d => {
        setTransactions(Array.isArray(d) ? d : [])
        setLoadingTx(false)
      })
      .catch(() => setLoadingTx(false))
  }, [])

  const handlePayment = () => {
    const amount = selectedAmount || parseInt(customAmount) || 0
    if (amount > 10000) {
      alert("Максимальная сумма разового пополнения — 10 000 ₽ (лимит эквайринга)")
      return
    }
    if (amount >= 10) {
      router.push(`/payments?amount=${amount}`)
    }
  }

  const currentPayAmount = selectedAmount || (customAmount ? parseInt(customAmount) : 0)

  const perPage = 6
  const totalPages = Math.max(1, Math.ceil(transactions.length / perPage))
  const paginatedTx = transactions.slice((page - 1) * perPage, page * perPage)

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl mx-auto">
      
      {/* Hero: Balance & Status Card */}
      <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br from-card/90 via-card/60 to-accent/20 p-6 sm:p-8 backdrop-blur-2xl shadow-2xl">
        <div className="pointer-events-none absolute -right-20 -top-20 size-80 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="pointer-events-none absolute right-1/4 -bottom-20 size-72 rounded-full bg-primary/10 blur-3xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium text-[11px]">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Биллинг активен
              </span>
              <span>•</span>
              <span>Личный счёт #{user.id.slice(0, 8)}</span>
            </div>

            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Текущий баланс</p>
            <h1 className="font-heading text-4xl sm:text-5xl font-extrabold text-foreground tracking-tight">
              {user.balance.toFixed(0)}{" "}
              <span className="text-2xl sm:text-3xl font-sans text-muted-foreground font-normal">₽</span>
            </h1>

            <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-2">
              {daysRemaining === Infinity ? (
                <span>Нет регулярных списаний</span>
              ) : (
                <>
                  <Clock className="size-4 text-emerald-400" />
                  <span>
                    При расходе <strong className="text-foreground">{monthlyExpenses} ₽/мес</strong> баланса хватит примерно на{" "}
                    <strong className="text-emerald-400 font-semibold">{daysRemaining} дн.</strong>
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0">
            <div className="rounded-2xl border border-border/70 bg-card/70 p-4 min-w-[200px]">
              <div className="text-[11px] text-muted-foreground">Месячный расход</div>
              <div className="text-lg font-bold tabular-nums text-foreground mt-0.5">
                {monthlyExpenses} <span className="text-xs font-sans text-muted-foreground">₽/мес</span>
              </div>
              <div className="text-[11px] text-muted-foreground mt-1">
                ~{(monthlyExpenses / 30).toFixed(1)} ₽ в сутки
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Top-up Form + Payment Details & History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Top-up Form (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl border border-border/80 bg-card/60 backdrop-blur-xl p-6 sm:p-7 shadow-xl space-y-6">
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                  <CreditCard className="size-5" />
                </div>
                <div>
                  <h2 className="font-heading font-bold text-base text-foreground">Пополнение баланса</h2>
                  <p className="text-xs text-muted-foreground">Выберите сумму или введите своё значение</p>
                </div>
              </div>
            </div>

            {/* Быстрые пресеты */}
            <div className="grid grid-cols-3 gap-2.5">
              {PRESET_AMOUNTS.map((amt) => {
                const isSelected = selectedAmount === amt
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      setSelectedAmount(amt)
                      setCustomAmount("")
                    }}
                    className={`relative py-3.5 px-3 rounded-2xl text-center transition-all cursor-pointer border ${
                      isSelected
                        ? "bg-foreground text-background font-bold border-foreground shadow-lg shadow-foreground/10 scale-[1.02]"
                        : "bg-accent/30 hover:bg-accent/60 border-border/60 hover:border-foreground/30 text-foreground font-semibold"
                    }`}
                  >
                    <span className="font-semibold tabular-nums text-sm sm:text-base">{amt} ₽</span>
                  </button>
                )
              })}
            </div>

            {/* Произвольная сумма */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label className="font-medium text-muted-foreground">
                  Или произвольная сумма:
                </label>
                <span className="text-[11px] text-muted-foreground">
                  Лимит: от 10 ₽ до 10 000 ₽
                </span>
              </div>
              <div className="relative flex items-center">
                <input
                  type="number"
                  min="10"
                  max="10000"
                  value={customAmount}
                  onChange={(e) => {
                    setCustomAmount(e.target.value)
                    setSelectedAmount(null)
                  }}
                  placeholder="Введите сумму (от 10 ₽ до 10 000 ₽)"
                  className="w-full px-4 py-3.5 rounded-2xl border border-border/70 bg-accent/20 text-sm font-medium tabular-nums text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/40 focus:bg-accent/40 transition-all"
                />
                <span className="absolute right-4 text-xs font-semibold text-muted-foreground pointer-events-none">
                  RUB (₽)
                </span>
              </div>
            </div>

            {/* Кнопка Оплаты */}
            <button
              type="button"
              onClick={handlePayment}
              disabled={currentPayAmount < 10 || currentPayAmount > 10000}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-foreground text-background font-bold text-sm hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-xl shadow-foreground/10 cursor-pointer font-heading"
            >
              <Zap className="size-4 fill-current" />
              <span>Перейти к оплате {currentPayAmount >= 10 && currentPayAmount <= 10000 ? `${currentPayAmount} ₽` : ''}</span>
            </button>

            {/* Поддерживаемые платежные методы */}
            <div className="pt-4 border-t border-border/40 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground/80">Платёжные системы:</span>
                <span className="text-[11px] text-amber-400 font-medium flex items-center gap-1">
                  <span className="size-1.5 rounded-full bg-amber-400 animate-pulse" />
                  FreeKassa (По умолчанию)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-accent/30 border border-border/60">
                  <div className="size-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                    <CreditCard className="size-4.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-foreground">FreeKassa</p>
                      <span className="text-[10px] font-semibold text-emerald-400">Основной</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground truncate">Карты РФ, СБП, ЮMoney, Крипта</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-2xl bg-accent/30 border border-border/60">
                  <div className="size-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                    <QrCode className="size-4.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-bold text-foreground">Platega (СБП & Крипта)</p>
                      <span className="text-[10px] font-semibold text-emerald-400">Резервный</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground truncate">QR-код банка и криптовалюты</p>
                  </div>
                </div>
              </div>

              {/* Юридическая информация и кодовое слово проверки */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground border-t border-border/30">
                <div className="flex items-center gap-3">
                  <Link href="/terms" className="hover:text-foreground underline underline-offset-2">
                    Пользовательское соглашение
                  </Link>
                  <span>•</span>
                  <Link href="/privacy" className="hover:text-foreground underline underline-offset-2">
                    Политика конфиденциальности
                  </Link>
                </div>
                <div className="text-[10px] text-muted-foreground/70">
                  Проверка: <strong className="text-foreground font-semibold">platega</strong>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Right Column: Transactions History (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl border border-border/80 bg-card/60 backdrop-blur-xl p-6 sm:p-7 shadow-xl space-y-4">
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="size-4.5 text-primary" />
                <h3 className="font-heading font-bold text-base text-foreground">История операций</h3>
              </div>
              <span className="text-xs tabular-nums text-muted-foreground">
                {transactions.length} записей
              </span>
            </div>

            {loadingTx ? (
              <div className="py-12 text-center text-xs text-muted-foreground space-y-2">
                <div className="size-5 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
                <p>Загрузка операций...</p>
              </div>
            ) : transactions.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground space-y-2 border border-dashed border-border/60 rounded-2xl p-6">
                <Receipt className="size-8 mx-auto text-muted-foreground/40" />
                <p className="font-medium text-foreground">История пуста</p>
                <p>Здесь будут отображаться пополнения баланса и списания за аренду серверов.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {paginatedTx.map((tx) => {
                  const isPositive = tx.type === 'DEPOSIT' || tx.amount > 0
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between p-3 rounded-2xl bg-accent/20 border border-border/40 hover:border-border transition-colors text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`size-8 rounded-xl flex items-center justify-center shrink-0 ${
                          isPositive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                        }`}>
                          {isPositive ? <ArrowDownRight className="size-4" /> : <ArrowUpRight className="size-4" />}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground truncate">{tx.description || (isPositive ? 'Пополнение баланса' : 'Оплата сервера')}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {new Date(tx.createdAt).toLocaleDateString('ru-RU', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className={`font-bold tabular-nums text-sm ${isPositive ? 'text-emerald-400' : 'text-foreground'}`}>
                          {isPositive ? '+' : ''}{tx.amount} ₽
                        </span>
                      </div>
                    </div>
                  )
                })}

                {/* Пагинация */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-3 border-t border-border/40 text-xs">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      className="p-1.5 rounded-lg border border-border/60 hover:bg-accent disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="size-4" />
                    </button>
                    <span className="text-muted-foreground">
                      Стр. {page} из {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      className="p-1.5 rounded-lg border border-border/60 hover:bg-accent disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronRight className="size-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>

      </div>

    </div>
  )
}
