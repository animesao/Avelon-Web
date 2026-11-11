"use client"

import { useState } from "react"
import { 
  X, ShieldCheck, ShieldAlert, KeyRound, Copy, Check, 
  Loader2, Download, AlertTriangle, ArrowRight, Smartphone 
} from "lucide-react"
import { notify } from "@/lib/notify"

interface TwoFactorSetupModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  initialData?: {
    secret: string
    qrCode: string
  } | null
}

export function TwoFactorSetupModal({
  isOpen,
  onClose,
  onSuccess,
  initialData,
}: TwoFactorSetupModalProps) {
  const [step, setStep] = useState<"verify" | "backup">("verify")
  const [code, setCode] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copiedSecret, setCopiedSecret] = useState(false)
  const [copiedCodes, setCopiedCodes] = useState(false)
  const [backupCodes, setBackupCodes] = useState<string[]>([])

  if (!isOpen || !initialData) return null

  const handleCopySecret = () => {
    navigator.clipboard.writeText(initialData.secret)
    setCopiedSecret(true)
    notify.success('Секретный ключ скопирован')
    setTimeout(() => setCopiedSecret(false), 2000)
  }

  const handleCopyBackupCodes = () => {
    navigator.clipboard.writeText(backupCodes.join('\n'))
    setCopiedCodes(true)
    notify.success('Резервные коды скопированы в буфер обмена')
    setTimeout(() => setCopiedCodes(false), 2000)
  }

  const handleDownloadBackupCodes = () => {
    const content = `Резервные коды 2FA для AyeroNode:\n\n${backupCodes.join('\n')}\n\nСохраните эти коды в безопасном месте. Каждый код можно использовать один раз.`
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ayeronode-2fa-backup-codes.txt`
    a.click()
    URL.revokeObjectURL(url)
    notify.success('Файл с кодами скачан')
  }

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!code || code.length < 6) {
      setError('Введите 6-значный код')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/user/2fa/enable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Неверный код подтверждения')
        setLoading(false)
        return
      }

      setBackupCodes(data.backupCodes || [])
      setStep("backup")
      notify.success('2FA успешно подключена!')
    } catch {
      setError('Ошибка сети при подтверждении')
    } finally {
      setLoading(false)
    }
  }

  const handleFinish = () => {
    onSuccess()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 font-mono">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-md transition-opacity" 
        onClick={step === "backup" ? handleFinish : onClose} 
      />

      {/* Modal */}
      <div className="relative w-full max-w-lg rounded-3xl border border-white/[0.08] bg-[#07090e]/95 backdrop-blur-2xl p-6 sm:p-7 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={step === "backup" ? handleFinish : onClose}
          className="absolute top-4 right-4 p-2 rounded-xl hover:bg-white/[0.06] text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="size-4.5" />
        </button>

        {step === "verify" ? (
          <div className="space-y-5">
            <div className="flex items-center gap-3 pb-3 border-b border-white/[0.08]">
              <div className="size-10 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-white shrink-0">
                <Smartphone className="size-5 text-zinc-300" />
              </div>
              <div>
                <h2 className="font-heading font-bold text-lg text-white">Подключение 2FA</h2>
                <p className="text-xs text-zinc-400">Сканируйте QR-код в приложении аутентификатора</p>
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-medium text-center">
                {error}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
              {/* QR Code */}
              <div className="bg-white p-2.5 rounded-2xl shadow-md shrink-0">
                <img 
                  src={initialData.qrCode} 
                  alt="2FA QR Code" 
                  className="size-36 sm:size-40 rounded-lg"
                />
              </div>

              {/* Instructions */}
              <div className="space-y-3 min-w-0 text-xs">
                <p className="text-zinc-200 font-medium leading-relaxed">
                  1. Откройте приложение <strong>Google Authenticator</strong>, <strong>2FAS</strong> или <strong>Яндекс Ключ</strong>.
                </p>
                <p className="text-zinc-200 font-medium leading-relaxed">
                  2. Нажмите «+» и отсканируйте этот QR-код.
                </p>
                <div className="pt-1">
                  <p className="text-zinc-500 text-[11px] mb-1">Или введите ключ вручную:</p>
                  <div className="flex items-center gap-1.5 p-2 rounded-xl bg-[#0b0f17] border border-white/[0.08] font-mono text-[11px] text-white select-all">
                    <span className="truncate flex-1">{initialData.secret}</span>
                    <button
                      type="button"
                      onClick={handleCopySecret}
                      className="p-1 hover:text-white transition-colors cursor-pointer shrink-0 text-zinc-400"
                      title="Скопировать"
                    >
                      {copiedSecret ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Verification code input */}
            <form onSubmit={handleVerify} className="space-y-3">
              <label className="block text-xs font-semibold text-zinc-300">
                3. Введите 6-значный код из приложения:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  autoFocus
                  disabled={loading}
                  className="flex-1 text-center font-mono text-2xl tracking-[0.4em] font-bold py-2.5 rounded-xl border border-white/[0.08] bg-[#0b0f17] text-white placeholder:text-zinc-600 focus:border-white/25 focus:outline-none transition-all"
                />
                <button
                  type="submit"
                  disabled={loading || code.length < 6}
                  className="px-6 rounded-xl bg-white text-black font-bold text-xs hover:bg-zinc-200 active:scale-[0.98] transition-all disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5 shadow-md"
                >
                  {loading ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
                  <span>Подтвердить</span>
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* Step 2: Backup Codes */
          <div className="space-y-5">
            <div className="flex items-center gap-3 pb-3 border-b border-white/[0.08]">
              <div className="size-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                <ShieldCheck className="size-5" />
              </div>
              <div>
                <h2 className="font-heading font-bold text-lg text-white">Сохраните резервные коды</h2>
                <p className="text-xs text-zinc-400">Они понадобятся, если вы потеряете доступ к телефону</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs flex items-start gap-2.5">
              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
              <span>
                Каждый код можно использовать только один раз. Сохраните их в надёжном месте прямо сейчас — они больше не будут показаны.
              </span>
            </div>

            {/* Grid of backup codes */}
            <div className="grid grid-cols-2 gap-2 p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
              {backupCodes.map((c, i) => (
                <div 
                  key={i} 
                  className="px-3 py-2 rounded-xl bg-[#0b0f17] border border-white/[0.08] text-center font-mono text-xs font-bold text-white tracking-wider select-all"
                >
                  {c}
                </div>
              ))}
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyBackupCodes}
                className="flex-1 py-2.5 rounded-xl border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-zinc-300 hover:text-white transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedCodes ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
                <span>{copiedCodes ? 'Скопировано!' : 'Скопировать все'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadBackupCodes}
                className="flex-1 py-2.5 rounded-xl border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-zinc-300 hover:text-white transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="size-3.5" />
                <span>Скачать .txt</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleFinish}
              className="w-full py-3 rounded-2xl bg-white text-black font-bold text-xs hover:bg-zinc-200 active:scale-[0.98] transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2"
            >
              <span>Я сохранил коды — завершить</span>
              <ArrowRight className="size-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

interface TwoFactorDisableModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function TwoFactorDisableModal({
  isOpen,
  onClose,
  onSuccess,
}: TwoFactorDisableModalProps) {
  const [password, setPassword] = useState("")
  const [code, setCode] = useState("")
  const [useCode, setUseCode] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const handleDisable = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!useCode && !password) {
      setError('Введите текущий пароль от аккаунта')
      return
    }
    if (useCode && !code) {
      setError('Введите 6-значный код из приложения')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/user/2fa/disable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: !useCode ? password : undefined,
          code: useCode ? code.trim() : undefined,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Ошибка отключения 2FA')
        setLoading(false)
        return
      }

      notify.success(data.message || '2FA успешно отключена')
      onSuccess()
      onClose()
    } catch {
      setError('Ошибка сети')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 font-mono">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-3xl border border-red-500/20 bg-[#07090e]/95 backdrop-blur-2xl p-6 sm:p-7 shadow-2xl animate-in fade-in zoom-in-95 duration-200 space-y-5">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl hover:bg-white/[0.06] text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="size-4.5" />
        </button>

        <div className="flex items-center gap-3 pb-3 border-b border-white/[0.08]">
          <div className="size-10 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 shrink-0">
            <ShieldAlert className="size-5" />
          </div>
          <div>
            <h2 className="font-heading font-bold text-lg text-white">Отключение 2FA</h2>
            <p className="text-xs text-zinc-400">Это снизит уровень безопасности вашего аккаунта</p>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-medium text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleDisable} className="space-y-4">
          {!useCode ? (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Введите текущий пароль от аккаунта:
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ваш пароль"
                autoFocus
                disabled={loading}
                className="w-full px-4 py-2.5 rounded-2xl border border-white/[0.08] bg-[#0b0f17] text-white text-xs placeholder:text-zinc-600 focus:border-red-500/50 focus:outline-none transition-all"
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                Введите 6-значный код из Google Authenticator:
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                autoFocus
                disabled={loading}
                className="w-full text-center font-mono text-2xl tracking-[0.4em] font-bold py-2.5 rounded-2xl border border-white/[0.08] bg-[#0b0f17] text-white placeholder:text-zinc-600 focus:border-red-500/50 focus:outline-none transition-all"
              />
            </div>
          )}

          <div className="flex justify-between items-center text-xs">
            <button
              type="button"
              onClick={() => {
                setUseCode(!useCode)
                setError(null)
              }}
              className="text-zinc-400 hover:text-white underline underline-offset-2 font-medium cursor-pointer"
            >
              {useCode ? 'Подтвердить через пароль' : 'Подтвердить через код 2FA'}
            </button>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 py-2.5 rounded-xl border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-zinc-300 hover:text-white transition-all cursor-pointer"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 rounded-xl bg-red-500/90 text-white font-bold text-xs hover:bg-red-500 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
            >
              {loading ? <Loader2 className="size-4 animate-spin" /> : null}
              <span>Отключить 2FA</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
