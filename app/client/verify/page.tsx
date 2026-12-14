"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Mail, CheckCircle2, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"

export default function VerifyAccountPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [verifyCode, setVerifyCode] = useState(["", "", "", "", "", ""])
  const [isVerifying, setIsVerifying] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [resendCooldown, setResendCooldown] = useState(0)
  const codeInputRefs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    checkAuth()
  }, [])

  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [resendCooldown])

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/me')
      if (!res.ok) {
        router.push('/client')
        return
      }
      const data = await res.json()
      
      if (data.emailVerified) {
        router.push('/client')
        return
      }
      
      setUser(data)
    } catch {
      router.push('/client')
    }
    setLoading(false)
  }

  const handleCodeChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return
    
    const newCode = [...verifyCode]
    newCode[index] = value.slice(-1)
    setVerifyCode(newCode)
    setError(null)
    
    if (value && index < 5) {
      codeInputRefs.current[index + 1]?.focus()
    }
    
    if (newCode.every(d => d) && newCode.join("").length === 6) {
      handleVerify(newCode.join(""))
    }
  }

  const handleCodeKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !verifyCode[index] && index > 0) {
      codeInputRefs.current[index - 1]?.focus()
    }
  }

  const handleCodePaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6)
    if (pasted.length === 6) {
      const newCode = pasted.split("")
      setVerifyCode(newCode)
      handleVerify(pasted)
    }
  }

  const handleVerify = async (code: string) => {
    setIsVerifying(true)
    setError(null)
    
    try {
      const res = await fetch('/api/auth/verify-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      const data = await res.json()
      
      if (!res.ok) {
        setError(data.error || 'Неверный код')
        setVerifyCode(["", "", "", "", "", ""])
        codeInputRefs.current[0]?.focus()
        setIsVerifying(false)
        return
      }
      
      setSuccess('Email успешно подтверждён!')
      setTimeout(() => {
        router.push('/client')
      }, 2000)
    } catch {
      setError('Ошибка проверки кода')
      setIsVerifying(false)
    }
  }

  const handleResend = async () => {
    if (resendCooldown > 0) return
    
    setIsResending(true)
    setError(null)
    
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
      })
      const data = await res.json()
      
      if (res.ok) {
        setSuccess('Код отправлен повторно')
        setResendCooldown(60)
      } else {
        setError(data.error || 'Ошибка отправки')
      }
    } catch {
      setError('Ошибка сети')
    }
    setIsResending(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4 font-mono">
      <div className="w-full max-w-md">
        <div className="bg-card rounded-3xl shadow-2xl border border-border backdrop-blur-2xl p-6 sm:p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="size-16 bg-muted border border-border rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Mail className="size-8 text-muted-foreground" />
            </div>
            <h1 className="text-2xl font-bold font-heading text-card-foreground mb-2">Подтвердите email</h1>
            <p className="text-xs text-muted-foreground">
              Код отправлен на <span className="text-card-foreground font-medium">{user?.email}</span>
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-6 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-start gap-2.5">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Success */}
          {success && (
            <div className="mb-6 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-start gap-2.5">
              <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {/* Code inputs */}
          <div className="flex justify-center gap-2 mb-6" onPaste={handleCodePaste}>
            {verifyCode.map((digit, i) => (
              <input
                key={i}
                ref={el => { codeInputRefs.current[i] = el }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={e => handleCodeChange(i, e.target.value)}
                onKeyDown={e => handleCodeKeyDown(i, e)}
                disabled={isVerifying}
                className="w-12 h-14 text-center text-2xl font-bold bg-surface border border-border text-card-foreground rounded-2xl focus:border-primary focus:outline-none transition-all disabled:opacity-50"
              />
            ))}
          </div>

          {/* Loading indicator */}
          {isVerifying && (
            <div className="flex items-center justify-center gap-2 text-muted-foreground mb-6">
              <Loader2 className="size-4 animate-spin text-card-foreground" />
              <span className="text-xs">Проверяем...</span>
            </div>
          )}

          {/* Resend */}
          <div className="text-center mb-6">
            <p className="text-xs text-muted-foreground mb-2">Не получили код?</p>
            {resendCooldown > 0 ? (
              <p className="text-xs text-muted-foreground">
                Отправить повторно через <span className="text-card-foreground font-medium">{resendCooldown}</span> сек
              </p>
            ) : (
              <button
                onClick={handleResend}
                disabled={isResending}
                className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 font-medium disabled:opacity-50 transition-colors cursor-pointer"
              >
                {isResending ? (
                  <span className="flex items-center gap-2 justify-center">
                    <Loader2 className="size-3.5 animate-spin" />
                    Отправка...
                  </span>
                ) : (
                  'Отправить повторно'
                )}
              </button>
            )}
          </div>

          {/* Info */}
          <div className="bg-muted border border-border rounded-2xl p-4 text-xs text-muted-foreground">
            <p className="mb-1 text-foreground font-semibold">
              Зачем нужна верификация?
            </p>
            <p className="text-[11px] text-muted-foreground">
              Подтверждение email необходимо для создания серверов и пополнения баланса. 
              Это защищает ваш аккаунт от несанкционированного доступа.
            </p>
          </div>

          {/* Back button */}
          <div className="mt-6 text-center">
            <button
              onClick={() => router.push('/client')}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              Вернуться в панель
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
