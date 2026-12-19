"use client"

import { useState } from "react"
import { AlertTriangle, Loader2, X, Eye, EyeOff, Trash2 } from "lucide-react"

interface DeletePterodactylAccountModalProps {
  username?: string
  email?: string
  password: string
  setPassword: (password: string) => void
  loading: boolean
  error: string | null
  onConfirm: () => void
  onClose: () => void
}

export function DeletePterodactylAccountModal({
  username,
  email,
  password,
  setPassword,
  loading,
  error,
  onConfirm,
  onClose,
}: DeletePterodactylAccountModalProps) {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200 font-mono">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={loading ? undefined : onClose} />
      <div className="relative w-full max-w-md rounded-3xl border border-red-500/20 bg-card backdrop-blur-2xl p-6 sm:p-7 shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-300">
        <button
          onClick={onClose}
          disabled={loading}
          className="absolute right-4 top-4 size-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer disabled:opacity-50"
        >
          <X className="size-4" />
        </button>

        <div className="size-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="size-7 text-red-400" />
        </div>

        <h2 className="font-heading text-xl font-bold text-card-foreground text-center mb-1.5">
          Удаление аккаунта Pterodactyl
        </h2>
        <p className="text-xs text-muted-foreground text-center mb-5 leading-relaxed">
          Аккаунт в панели Pterodactyl{username ? ` (${username})` : ""}{email ? `, ${email},` : ""} и все связанные игровые серверы будут удалены без возможности восстановления. Аккаунт биллинга, баланс и VDS сохранятся.
        </p>

        <div className="space-y-4">
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Пароль от аккаунта биллинга"
              disabled={loading}
              className="w-full rounded-2xl border border-border bg-surface px-4 py-3 pr-12 text-xs text-card-foreground placeholder:text-muted-foreground focus:border-red-500/50 focus:outline-none transition-all disabled:opacity-50"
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
              disabled={loading}
              className="flex-1 rounded-xl border border-border bg-muted py-3 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-accent active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
            >
              Отмена
            </button>
            <button
              onClick={onConfirm}
              disabled={loading || !password}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-red-500/90 py-3 text-xs font-bold text-white hover:bg-red-500 active:scale-[0.98] transition-all disabled:opacity-40 cursor-pointer shadow-md"
            >
              {loading ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              Удалить аккаунт панели
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
