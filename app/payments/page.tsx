"use client"

import { useState, useEffect, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import {
  Loader2,
  Check,
  AlertCircle,
  ArrowLeft,
  Zap,
  ShieldCheck,
  Tag,
  Sparkles,
  CheckCircle2,
} from "lucide-react"
import { notify } from "@/lib/notify"

interface User {
  id: string
  email: string
  name: string | null
  balance: number
}

function PaymentsContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const rawAmount = searchParams.get("amount") || "0"
  const amountNumber = Math.max(0, parseFloat(rawAmount) || 0)
  const status = searchParams.get("status")
  const orderId = searchParams.get("order")

  const [user, setUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [selectedMethod, setSelectedMethod] = useState<"freekassa" | "crystalpay" | "yoomoney" | "heleket">("freekassa")
  const [promoCode, setPromoCode] = useState("")
  const [promoLoading, setPromoLoading] = useState(false)
  const [promoResult, setPromoResult] = useState<{ valid: boolean; bonus?: number; message?: string } | null>(null)
  const [processing, setProcessing] = useState(false)

  const bonusAmount = promoResult?.valid ? (promoResult.bonus || 0) : 0
  const finalAmount = amountNumber + bonusAmount
  const newBalance = user ? user.balance + finalAmount : 0

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const res = await fetch("/api/auth/me")
      if (res.ok) {
        const data = await res.json()
        setUser(data.user)
      } else {
        router.push("/")
      }
    } catch {
      router.push("/")
    }
    setAuthLoading(false)
  }

  const checkPromo = async () => {
    if (!promoCode.trim()) return
    setPromoLoading(true)
    setPromoResult(null)
    try {
      const res = await fetch("/api/payments/check-promo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: promoCode.trim().toUpperCase(), amount: amountNumber }),
      })
      const data = await res.json()
      if (res.ok && data.valid) {
        setPromoResult({ valid: true, bonus: data.bonus, message: data.message })
        notify.success(`Промокод применён! +${data.bonus} ₽`)
      } else {
        setPromoResult({ valid: false, message: data.error || "Недействителен" })
        notify.error(data.error || "Промокод недействителен")
      }
    } catch {
      setPromoResult({ valid: false, message: "Ошибка" })
      notify.error("Ошибка проверки промокода")
    }
    setPromoLoading(false)
  }

  const handlePayment = async () => {
    if (amountNumber < 10) {
      notify.error("Минимальная сумма пополнения: 10 ₽")
      return
    }

    setProcessing(true)
    try {
      let payload: any
      let endpoint: string

      if (selectedMethod === "heleket") {
        payload = {
          amount: amountNumber / 90,
          currency: "USDT",
          promoCode: promoResult?.valid ? promoCode.trim().toUpperCase() : null,
        }
        endpoint = "/api/heleket/create"
      } else if (selectedMethod === "yoomoney") {
        payload = {
          amount: amountNumber,
          promoCode: promoResult?.valid ? promoCode.trim().toUpperCase() : null,
        }
        endpoint = "/api/yoomoney/create"
      } else if (selectedMethod === "crystalpay") {
        payload = {
          amount: amountNumber,
          promoCode: promoResult?.valid ? promoCode.trim().toUpperCase() : null,
        }
        endpoint = "/api/crystalpay/create"
      } else if (selectedMethod === "freekassa") {
        payload = {
          amount: amountNumber,
          promoCode: promoResult?.valid ? promoCode.trim().toUpperCase() : null,
        }
        endpoint = "/api/freekassa/create"
      } else {
        notify.error("Неподдерживаемый метод")
        setProcessing(false)
        return
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await res.json()

      if (res.ok && data.paymentUrl) {
        window.location.href = data.paymentUrl
      } else {
        notify.error(data.error || "Ошибка создания платежа")
      }
    } catch {
      notify.error("Ошибка сети при создании платежа")
    }
    setProcessing(false)
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!user) return null

  // Экран успешной оплаты
  if (status === "success" && orderId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6 relative">
        <div className="w-full max-w-sm rounded-2xl border border-border/50 bg-card/40 backdrop-blur-xl p-8 text-center shadow-2xl animate-in zoom-in-95 duration-200">
          <div className="size-16 mx-auto rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4">
            <Check className="size-8 text-emerald-400" />
          </div>
          <h1 className="font-heading text-2xl font-bold mb-2">Оплата успешна</h1>
          <p className="text-sm text-muted-foreground mb-2">Средства успешно зачислены на ваш баланс</p>
          <p className="text-xs font-mono text-muted-foreground/60 mb-6 truncate">Заказ: {orderId}</p>
          <Link
            href="/client/billing"
            className="block w-full py-3 bg-foreground text-background rounded-xl text-sm font-semibold hover:bg-foreground/90 transition-all hover:scale-[1.02]"
          >
            Вернуться в панель
          </Link>
        </div>
      </div>
    )
  }

  // Экран ошибки оплаты
  if (status === "fail" && orderId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6 relative">
        <div className="w-full max-w-sm rounded-2xl border border-border/50 bg-card/40 backdrop-blur-xl p-8 text-center shadow-2xl animate-in zoom-in-95 duration-200">
          <div className="size-16 mx-auto rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-4">
            <AlertCircle className="size-8 text-red-400" />
          </div>
          <h1 className="font-heading text-2xl font-bold mb-2">Платёж отменён</h1>
          <p className="text-sm text-muted-foreground mb-2">Оплата не была завершена или произошла ошибка</p>
          <p className="text-xs font-mono text-muted-foreground/60 mb-6 truncate">Заказ: {orderId}</p>
          <Link
            href="/client/billing"
            className="block w-full py-3 bg-foreground text-background rounded-xl text-sm font-semibold hover:bg-foreground/90 transition-all hover:scale-[1.02]"
          >
            Попробовать снова
          </Link>
        </div>
      </div>
    )
  }

  const methods = [
    {
      id: "freekassa" as const,
      name: "FreeKassa",
      subtitle: "СБП, Карты РФ, ЮMoney, QIWI, Криптовалюта",
      badges: ["СБП", "Карты РФ", "Крипта"],
      popular: true,
      icon: "/freekassa.svg",
    },
    {
      id: "crystalpay" as const,
      name: "CrystalPay",
      subtitle: "СБП, Карты РФ (МИР, Visa, MC), Кошельки",
      badges: ["СБП", "Карты РФ"],
      popular: false,
      icon: "/crystalpay.png",
    },
    {
      id: "yoomoney" as const,
      name: "ЮMoney",
      subtitle: "Банковские карты РФ, кошелёк ЮMoney",
      badges: ["Карты РФ", "Кошелек"],
      popular: false,
      icon: "/yoomoney.png",
    },
    {
      id: "heleket" as const,
      name: "Криптовалюта (Heleket)",
      subtitle: "USDT (TRC20, TON, BEP20), BTC, TRX, TON",
      badges: ["USDT", "BTC", "TON"],
      popular: false,
      icon: "/heleket.png",
    },
  ]

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-6 relative">
      <div className="w-full max-w-lg">
        {/* Кнопка назад */}
        <Link
          href="/client/billing"
          className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground mb-4 px-3 py-1.5 rounded-lg border border-border/40 bg-card/30 hover:bg-card/60 transition-all"
        >
          <ArrowLeft className="size-3.5" />
          Вернуться к балансу
        </Link>

        {/* Главная карточка */}
        <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          {/* Верхняя плашка суммы */}
          <div className="p-6 sm:p-7 border-b border-border/40 text-center relative overflow-hidden bg-gradient-to-b from-card/80 to-card/30">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-[11px] font-medium text-primary mb-3">
              <Sparkles className="size-3" />
              Пополнение баланса AyeroNode
            </div>
            <p className="font-heading text-4xl sm:text-5xl font-black text-foreground tabular-nums tracking-tight">
              {amountNumber.toLocaleString("ru-RU")} ₽
            </p>
            {promoResult?.valid && promoResult.bonus ? (
              <div className="inline-flex items-center gap-1.5 mt-3 px-3 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-400">
                <CheckCircle2 className="size-3.5" />
                +{promoResult.bonus} ₽ бонус по промокоду
              </div>
            ) : (
              <p className="text-xs text-muted-foreground mt-2">
                Средства будут моментально зачислены на ваш баланс
              </p>
            )}
          </div>

          <div className="p-6 sm:p-7 space-y-6">
            {/* Способ оплаты */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Способ оплаты
                </span>
                <span className="text-[11px] text-emerald-400 font-medium">Без комиссии</span>
              </div>

              <div className="space-y-2.5">
                {methods.map((m) => {
                  const isSelected = selectedMethod === m.id
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMethod(m.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all duration-200 flex items-center gap-3.5 cursor-pointer relative ${
                        isSelected
                          ? "border-foreground/40 bg-foreground/[0.06] shadow-sm ring-1 ring-foreground/20"
                          : "border-border/50 bg-card/30 hover:border-border hover:bg-card/60"
                      }`}
                    >
                      {/* Логотип метода */}
                      <div className="size-11 rounded-xl bg-card border border-border/50 flex items-center justify-center p-2 shrink-0">
                        <Image
                          src={m.icon}
                          alt={m.name}
                          width={32}
                          height={32}
                          className="size-7 object-contain"
                        />
                      </div>

                      {/* Текст */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-heading font-semibold text-sm text-foreground">
                            {m.name}
                          </span>
                          {m.popular && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              Популярно
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {m.subtitle}
                        </p>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          {m.badges.map((badge) => (
                            <span
                              key={badge}
                              className="text-[10px] px-1.5 py-0.5 rounded bg-muted/40 border border-border/30 text-muted-foreground font-medium"
                            >
                              {badge}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Индикатор выбора */}
                      <div
                        className={`size-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? "bg-foreground text-background"
                            : "border border-border/60 text-transparent"
                        }`}
                      >
                        <Check className="size-3 stroke-[3]" />
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Промокод */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Промокод
                </span>
                {promoResult?.valid && (
                  <span className="text-[11px] text-emerald-400 font-medium">Активен</span>
                )}
              </div>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => {
                      setPromoCode(e.target.value.toUpperCase())
                      setPromoResult(null)
                    }}
                    placeholder="Введите промокод (если есть)"
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-border/50 bg-card/50 text-sm font-mono uppercase placeholder:font-sans placeholder:normal-case placeholder:text-muted-foreground/60 focus:outline-none focus:border-foreground/40 transition-colors"
                  />
                </div>
                <button
                  onClick={checkPromo}
                  disabled={promoLoading || !promoCode.trim()}
                  className="px-4 py-2.5 rounded-xl border border-border/50 bg-card/40 hover:bg-card text-sm font-medium hover:border-foreground/30 disabled:opacity-40 transition-all cursor-pointer"
                >
                  {promoLoading ? <Loader2 className="size-4 animate-spin" /> : "Применить"}
                </button>
              </div>
              {promoResult && (
                <div
                  className={`flex items-center gap-2 mt-2 px-3 py-2 rounded-lg border text-xs ${
                    promoResult.valid
                      ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                      : "bg-red-500/10 border-red-500/20 text-red-400"
                  }`}
                >
                  {promoResult.valid ? (
                    <Check className="size-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="size-3.5 shrink-0" />
                  )}
                  <span>
                    {promoResult.valid
                      ? `Промокод активирован! Бонус +${promoResult.bonus} ₽`
                      : promoResult.message}
                  </span>
                </div>
              )}
            </div>

            {/* Расчет баланса */}
            <div className="rounded-xl border border-border/40 bg-muted/20 p-4 space-y-2.5 text-xs">
              <div className="flex justify-between items-center text-muted-foreground">
                <span>Текущий баланс</span>
                <span className="font-mono text-foreground font-medium">
                  {user.balance.toLocaleString("ru-RU")} ₽
                </span>
              </div>
              <div className="flex justify-between items-center text-muted-foreground">
                <span>Сумма пополнения</span>
                <span className="font-mono text-foreground font-medium">
                  +{amountNumber.toLocaleString("ru-RU")} ₽
                </span>
              </div>
              {promoResult?.valid && promoResult.bonus && (
                <div className="flex justify-between items-center text-emerald-400 font-medium">
                  <span>Бонус по промокоду</span>
                  <span className="font-mono">+{promoResult.bonus.toLocaleString("ru-RU")} ₽</span>
                </div>
              )}
              <div className="pt-2.5 border-t border-border/40 flex justify-between items-center">
                <span className="font-medium text-foreground">Баланс после зачисления</span>
                <span className="font-mono font-bold text-sm text-emerald-400">
                  {newBalance.toLocaleString("ru-RU")} ₽
                </span>
              </div>
            </div>

            {/* Кнопка оплаты */}
            <button
              onClick={handlePayment}
              disabled={processing || amountNumber < 10}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-foreground text-background rounded-xl text-sm font-semibold hover:bg-foreground/90 disabled:opacity-50 transition-all hover:scale-[1.01] active:scale-[0.99] shadow-lg shadow-foreground/5 cursor-pointer"
            >
              {processing ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Перенаправление на оплату...
                </>
              ) : (
                <>
                  <Zap className="size-4 fill-current" />
                  Оплатить {amountNumber.toLocaleString("ru-RU")} ₽
                </>
              )}
            </button>

            {/* Подвал с безопасностью и офертой */}
            <div className="flex items-center justify-between text-[11px] text-muted-foreground/70 pt-1">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-emerald-500" />
                Защищено 256-bit SSL
              </span>
              <Link
                href="/docs"
                className="hover:text-foreground underline underline-offset-2 transition-colors"
              >
                Условия оферты
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function PaymentsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <PaymentsContent />
    </Suspense>
  )
}
