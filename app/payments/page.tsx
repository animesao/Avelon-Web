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
  FileText,
  Lock,
  Headphones,
  QrCode,
  Bitcoin,
  CreditCard,
  Wallet,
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
  const [selectedMethod, setSelectedMethod] = useState<"freekassa_sbp" | "freekassa_card" | "freekassa_qiwi" | "platega_sbp" | "platega_crypto">("freekassa_sbp")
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

    if (selectedMethod.startsWith("freekassa") && amountNumber > 100000) {
      notify.error("Максимальная сумма разового пополнения KASSA — 100 000 ₽")
      return
    }

    if (!selectedMethod.startsWith("freekassa") && amountNumber > 10000) {
      notify.error("Максимальная сумма разового пополнения Platega — 10 000 ₽ (лимит провайдера)")
      return
    }

    setProcessing(true)
    try {
      if (selectedMethod.startsWith("freekassa")) {
        let methodId = 44
        if (selectedMethod === "freekassa_card") {
          methodId = 36
        } else if (selectedMethod === "freekassa_qiwi") {
          methodId = 35
        } else if (selectedMethod === "freekassa_sbp") {
          methodId = 44
        }

        const res = await fetch("/api/freekassa/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: amountNumber,
            promoCode: promoResult?.valid ? promoCode.trim().toUpperCase() : null,
            methodId,
          }),
        })

        const data = await res.json()

        if (res.ok && data.paymentUrl) {
          window.location.href = data.paymentUrl
        } else {
          notify.error(data.error || "Ошибка создания платежа KASSA")
        }
      } else {
        const res = await fetch("/api/platega/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: amountNumber,
            promoCode: promoResult?.valid ? promoCode.trim().toUpperCase() : null,
            paymentMethod: selectedMethod === "platega_crypto" ? "crypto" : "sbp",
          }),
        })

        const data = await res.json()

        if (res.ok && data.paymentUrl) {
          window.location.href = data.paymentUrl
        } else {
          notify.error(data.error || "Ошибка создания платежа Platega")
        }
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
        <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-card/60 backdrop-blur-xl p-8 text-center shadow-2xl animate-in zoom-in-95 duration-200">
          <div className="size-16 mx-auto rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4">
            <Check className="size-8 text-emerald-400" />
          </div>
          <h1 className="font-heading text-2xl font-bold mb-2">Оплата принята</h1>
          <p className="text-sm text-muted-foreground mb-2">Платёж успешно зарегистрирован и обрабатывается</p>
          <p className="text-xs font-mono text-muted-foreground/60 mb-6 truncate">Заказ: {orderId}</p>
          <Link
            href="/client/billing"
            className="block w-full py-3 bg-foreground text-background rounded-2xl text-sm font-semibold hover:bg-foreground/90 transition-all hover:scale-[1.02]"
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
        <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-card/60 backdrop-blur-xl p-8 text-center shadow-2xl animate-in zoom-in-95 duration-200">
          <div className="size-16 mx-auto rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-4">
            <AlertCircle className="size-8 text-red-400" />
          </div>
          <h1 className="font-heading text-2xl font-bold mb-2">Платёж отменён</h1>
          <p className="text-sm text-muted-foreground mb-2">Оплата не была завершена или произошла ошибка</p>
          <p className="text-xs font-mono text-muted-foreground/60 mb-6 truncate">Заказ: {orderId}</p>
          <Link
            href="/client/billing"
            className="block w-full py-3 bg-foreground text-background rounded-2xl text-sm font-semibold hover:bg-foreground/90 transition-all hover:scale-[1.02]"
          >
            Попробовать снова
          </Link>
        </div>
      </div>
    )
  }

  const methods = [
    {
      id: "freekassa_sbp" as const,
      name: "СБП (KASSA)",
      subtitle: "Оплата по QR-коду и по ссылке в приложении любого банка РФ",
      badges: ["По умолчанию", "СБП QR", "Мгновенно"],
      popular: true,
      customIcon: "/sbp-icon.svg",
      Icon: QrCode,
      color: "text-emerald-400",
    },
    {
      id: "freekassa_card" as const,
      name: "Visa / MasterCard / МИР (KASSA)",
      subtitle: "Банковские карты любых российских банков",
      badges: ["Карты РФ", "МИР / Visa / MC", "0%"],
      popular: false,
      customIcon: undefined,
      Icon: CreditCard,
      color: "text-sky-400",
    },
    {
      id: "freekassa_qiwi" as const,
      name: "QIWI Кошелек (KASSA)",
      subtitle: "Оплата с баланса электронного кошелька QIWI",
      badges: ["QIWI", "KASSA", "Мгновенно"],
      popular: false,
      customIcon: undefined,
      Icon: Wallet,
      color: "text-amber-400",
    },
    {
      id: "platega_sbp" as const,
      name: "СБП НСПК (Platega)",
      subtitle: "Оплата по QR-коду и по ссылке из любого банковского приложения РФ (НСПК)",
      badges: ["СБП НСПК", "8.5%", "Резерв"],
      popular: false,
      customIcon: undefined,
      Icon: QrCode,
      color: "text-zinc-300",
    },
    {
      id: "platega_crypto" as const,
      name: "Криптоплатежи (Platega)",
      subtitle: "Прямая оплата в криптовалюте: USDT (TRC-20, TON, BEP-20), TON, BTC",
      badges: ["Криптоплатежи", "5%", "USDT / TON"],
      popular: false,
      customIcon: undefined,
      Icon: Bitcoin,
      color: "text-zinc-300",
    },
  ]

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-6 relative">
      <div className="w-full max-w-lg">
        {/* Кнопка назад */}
        <Link
          href="/client/billing"
          className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground mb-4 px-3.5 py-2 rounded-xl border border-white/10 bg-card/40 hover:bg-card/70 transition-all cursor-pointer"
        >
          <ArrowLeft className="size-3.5" />
          Вернуться к балансу
        </Link>

        {/* Инфо-блок шлюза */}
        <div className="mb-4 rounded-2xl border border-white/[0.08] bg-[#07090e]/90 p-3.5 flex items-center justify-between text-xs backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-muted-foreground">Платёжный процессинг:</span>
            <span className="font-mono font-bold text-foreground bg-background/60 px-2 py-0.5 rounded-md border border-white/10">
              {selectedMethod.startsWith("freekassa") ? "KASSA" : "Platega"}
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground font-medium">
            Лимит: {selectedMethod.startsWith("freekassa") ? "100 000 ₽" : "10 000 ₽"}
          </span>
        </div>

        {/* Главная карточка */}
        <div className="rounded-3xl border border-white/[0.08] bg-[#07090e]/95 backdrop-blur-2xl p-6 sm:p-7 shadow-2xl relative overflow-hidden">
          <div className="space-y-6">
            {/* Шапка */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Пополнение баланса
                </span>
                <span className="text-xs font-mono text-muted-foreground">
                  ID: {user.id.slice(0, 8)}
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <h1 className="font-heading text-3xl font-extrabold text-foreground">
                  {amountNumber.toLocaleString("ru-RU")}{" "}
                  <span className="text-xl font-normal text-muted-foreground">₽</span>
                </h1>
                <span className="text-xs font-mono text-zinc-400 bg-white/[0.04] border border-white/[0.08] px-2.5 py-1 rounded-full">
                  {selectedMethod.startsWith("freekassa") ? "Шлюз: KASSA" : "Шлюз: Platega"}
                </span>
              </div>
              {!selectedMethod.startsWith("freekassa") && amountNumber > 10000 && (
                <p className="text-xs text-rose-400 mt-2 font-medium">
                  ⚠️ Сумма превышает лимит шлюза Platega (макс. 10 000 ₽). Выберите KASSA для сумм до 100 000 ₽.
                </p>
              )}
            </div>

            {/* Выбор метода оплаты */}
            <div className="space-y-2.5">
              <label className="text-xs font-semibold text-foreground/90 block">
                Выберите платёжную систему:
              </label>

              <div className="space-y-2.5">
                {methods.map((method) => {
                  const isSelected = selectedMethod === method.id
                  const Icon = method.Icon
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setSelectedMethod(method.id)}
                      className={`w-full flex items-center justify-between p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer ${
                        isSelected
                          ? "border-white/30 bg-white/[0.04] ring-1 ring-white/20"
                          : "border-white/[0.06] bg-[#05070c] hover:border-white/15 hover:bg-[#080a10]"
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 border border-white/10 ${
                          isSelected ? "bg-primary/20" : "bg-muted/40"
                        }`}>
                          {method.customIcon ? (
                            <Image src={method.customIcon} alt={method.name} width={22} height={22} className="size-5.5 object-contain" />
                          ) : (
                            <Icon className={`size-5.5 ${method.color}`} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-heading font-bold text-sm text-foreground">
                              {method.name}
                            </span>
                            {method.popular && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono text-zinc-300 bg-white/[0.05] border border-white/[0.1]">
                                По умолчанию
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                            {method.subtitle}
                          </p>
                          <div className="flex gap-1.5 mt-1.5">
                            {method.badges.map((b, i) => (
                              <span
                                key={i}
                                className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-white/5 border border-white/5 text-muted-foreground"
                              >
                                {b}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className={`size-5 rounded-full border flex items-center justify-center shrink-0 ml-3 transition-colors ${
                        isSelected
                          ? "border-foreground bg-foreground text-background"
                          : "border-muted-foreground/40 bg-transparent"
                      }`}>
                        {isSelected && <Check className="size-3 stroke-[3]" />}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Промокод */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                Промокод на бонус к пополнению:
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => {
                      setPromoCode(e.target.value)
                      setPromoResult(null)
                    }}
                    placeholder="Введите промокод"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-white/10 bg-background/50 text-xs font-mono uppercase text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/50 transition-all"
                  />
                </div>
                <button
                  type="button"
                  onClick={checkPromo}
                  disabled={promoLoading || !promoCode.trim()}
                  className="px-4 py-2.5 rounded-xl border border-white/10 bg-card/60 hover:bg-card text-xs font-semibold hover:border-white/20 disabled:opacity-40 transition-all cursor-pointer font-heading"
                >
                  {promoLoading ? <Loader2 className="size-4 animate-spin" /> : "Применить"}
                </button>
              </div>
              {promoResult && (
                <div
                  className={`flex items-center gap-2 mt-2 px-3 py-2 rounded-xl border text-xs ${
                    promoResult.valid
                      ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                      : "bg-red-500/10 border-red-500/20 text-red-400"
                  }`}
                >
                  {promoResult.valid ? <Check className="size-3.5 shrink-0" /> : <AlertCircle className="size-3.5 shrink-0" />}
                  <span>
                    {promoResult.valid ? `Промокод активирован! Бонус +${promoResult.bonus} ₽` : promoResult.message}
                  </span>
                </div>
              )}
            </div>

            {/* Расчет баланса и чек */}
            <div className="rounded-2xl border border-white/5 bg-background/50 p-4 space-y-2 text-xs">
              <div className="flex justify-between items-center text-muted-foreground">
                <span>Email плательщика:</span>
                <span className="text-foreground font-medium">{user.email}</span>
              </div>
              <div className="flex justify-between items-center text-muted-foreground">
                <span>Сумма пополнения:</span>
                <span className="text-foreground font-semibold tabular-nums">+{amountNumber.toLocaleString("ru-RU")} ₽</span>
              </div>
              {promoResult?.valid && promoResult.bonus && (
                <div className="flex justify-between items-center text-emerald-400 font-medium">
                  <span>Бонус промокода:</span>
                  <span className="font-semibold tabular-nums">+{promoResult.bonus.toLocaleString("ru-RU")} ₽</span>
                </div>
              )}
              <div className="pt-2 border-t border-white/5 flex justify-between items-center">
                <span className="font-semibold text-foreground">Баланс после зачисления:</span>
                <span className="font-bold tabular-nums text-sm text-emerald-400">
                  {newBalance.toLocaleString("ru-RU")} ₽
                </span>
              </div>
            </div>

            {/* Кнопка оплаты */}
            <button
              onClick={handlePayment}
              disabled={processing || amountNumber < 10 || (!selectedMethod.startsWith("freekassa") && amountNumber > 10000) || amountNumber > 100000}
              className="w-full flex items-center justify-center gap-2 py-4 bg-foreground text-background rounded-2xl text-sm font-bold hover:bg-foreground/90 disabled:opacity-50 transition-all hover:scale-[1.01] active:scale-[0.99] shadow-xl cursor-pointer font-heading"
            >
              {processing ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Переход к оплате {selectedMethod.startsWith("freekassa") ? "KASSA" : "Platega"}...
                </>
              ) : (
                <>
                  <Zap className="size-4 fill-current" />
                  Оплатить {amountNumber.toLocaleString("ru-RU")} ₽ через {selectedMethod.startsWith("freekassa") ? "KASSA" : "Platega"}
                </>
              )}
            </button>

            {/* Документация и ссылки */}
            <div className="pt-3 border-t border-white/10 space-y-2 text-[11px] text-muted-foreground">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href="/terms" className="hover:text-foreground underline underline-offset-2 flex items-center gap-1">
                  <FileText className="size-3" />
                  <span>Пользовательское соглашение</span>
                </Link>
                <Link href="/privacy" className="hover:text-foreground underline underline-offset-2 flex items-center gap-1">
                  <Lock className="size-3" />
                  <span>Политика конфиденциальности</span>
                </Link>
                <Link href="/support" className="hover:text-foreground underline underline-offset-2 flex items-center gap-1">
                  <Headphones className="size-3" />
                  <span>Поддержка</span>
                </Link>
              </div>

              <div className="text-center text-[10px] text-muted-foreground/60 pt-1">
                Передача данных защищена 256-bit SSL шифрованием. Моментальное зачисление средств на баланс.
              </div>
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
