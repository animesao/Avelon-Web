"use client"

import { useState } from "react"
import { AlertTriangle, Loader2, X, Eye, EyeOff } from "lucide-react"

interface DeleteAccountModalProps {
  step: 1 | 2
  password: string
  setPassword: (password: string) => void
  loading: boolean
  error: string | null
  onConfirmPassword: () => void
  onConfirmDelete: () => void
  onClose: () => void
}

export function DeleteAccountModal({
  step,
  password,
  setPassword,
  loading,
  error,
  onConfirmPassword,
  onConfirmDelete,
  onClose,
}: DeleteAccountModalProps) {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200 font-mono">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-3xl border border-red-500/20 bg-card backdrop-blur-2xl p-6 sm:p-7 shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-300">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 size-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
        >
          <X className="size-4" />
        </button>

        <div className="size-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="size-7 text-red-400" />
        </div>

        {step === 1 ? (
          <>
            <h2 className="font-heading text-xl font-bold text-card-foreground text-center mb-1.5">
              Удаление аккаунта
            </h2>
            <p className="text-xs text-muted-foreground text-center mb-6">
              Введите пароль от аккаунта для подтверждения
            </p>

            <div className="space-y-4">
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ваш пароль"
                  className="w-full rounded-2xl border border-border bg-surface px-4 py-3 pr-12 text-xs text-card-foreground placeholder:text-muted-foreground focus:border-red-500/50 focus:outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>

              {error && (
                <p className="text-xs text-red-400 text-center animate-in fade-in slide-in-from-top-2 duration-200">{error}</p>
              )}

              <div className="flex gap-2.5">
                <button
                  onClick={onClose}
                  className="flex-1 rounded-xl border border-border bg-muted py-3 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-accent active:scale-[0.98] transition-all cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  onClick={onConfirmPassword}
                  disabled={loading || !password}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-red-500/90 py-3 text-xs font-bold text-white hover:bg-red-500 active:scale-[0.98] transition-all disabled:opacity-40 cursor-pointer shadow-md"
                >
                  {loading && <Loader2 className="size-4 animate-spin" />}
                  Продолжить
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <h2 className="font-heading text-xl font-bold text-card-foreground text-center mb-1.5">
              Вы уверены?
            </h2>
            <p className="text-xs text-muted-foreground text-center mb-6">
              Это действие необратимо. Все ваши данные, серверы и баланс будут удалены навсегда.
            </p>

            {error && (
              <p className="text-xs text-red-400 text-center mb-4 animate-in fade-in slide-in-from-top-2 duration-200">{error}</p>
            )}

            <div className="flex gap-2.5">
              <button
                onClick={onClose}
                className="flex-1 rounded-xl border border-border bg-muted py-3 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-accent active:scale-[0.98] transition-all cursor-pointer"
              >
                Отмена
              </button>
              <button
                onClick={onConfirmDelete}
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-red-500/90 py-3 text-xs font-bold text-white hover:bg-red-500 active:scale-[0.98] transition-all disabled:opacity-40 cursor-pointer shadow-md"
              >
                {loading && <Loader2 className="size-4 animate-spin" />}
                Удалить навсегда
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
