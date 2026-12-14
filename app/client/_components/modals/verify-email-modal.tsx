"use client"

import { useState, useEffect, useRef } from "react"
import { X, Mail, Loader2, CheckCircle2, AlertCircle } from "lucide-react"

interface VerifyEmailModalProps {
  email: string
  onClose: () => void
  onSuccess: () => void
}

export function VerifyEmailModal({ email, onClose, onSuccess }: VerifyEmailModalProps) {
  const [verifyCode, setVerifyCode] = useState(["", "", "", "", "", ""])
  const [isVerifying, setIsVerifying] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [resendCooldown, setResendCooldown] = useState(0)
  const codeInputRefs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [resendCooldown])

  useEffect(() => {
    // Автофокус на первое поле при открытии
    codeInputRefs.current[0]?.focus()
  }, [])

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
        onSuccess()
        onClose()
      }, 1500)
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
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError(data.error || 'Ошибка отправки')
      }
    } catch {
      setError('Ошибка сети')
    }
    setIsResending(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 font-mono">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-muted border border-border flex items-center justify-center">
              <Mail className="size-5 text-muted-foreground" />
            </div>
            <div>
              <h2 className="text-base font-bold text-card-foreground">Подтвердите email</h2>
              <p className="text-xs text-muted-foreground">Код отправлен на {email}</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="size-8 rounded-xl hover:bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Error */}
          {error && (
            <div className="mb-4 flex items-start gap-3 rounded-2xl bg-red-500/10 border border-red-500/20 p-3.5">
              <AlertCircle className="size-4.5 text-red-400 shrink-0 mt-0.5" />
              <p className="text-xs text-red-400 font-medium">{error}</p>
            </div>
          )}

          {/* Success */}
          {success && (
            <div className="mb-4 flex items-start gap-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-3.5">
              <CheckCircle2 className="size-4.5 text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-xs text-emerald-400 font-medium">{success}</p>
            </div>
          )}

          {/* Code inputs */}
          <div className="flex justify-center gap-2.5 mb-6" onPaste={handleCodePaste}>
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
              <span className="text-xs">Проверяем код...</span>
            </div>
          )}

          {/* Resend */}
          <div className="text-center mb-5">
            <p className="text-xs text-muted-foreground mb-2">Не получили код?</p>
            {resendCooldown > 0 ? (
              <p className="text-xs text-muted-foreground">
                Отправить повторно через <span className="text-card-foreground font-semibold">{resendCooldown}</span> сек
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
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
