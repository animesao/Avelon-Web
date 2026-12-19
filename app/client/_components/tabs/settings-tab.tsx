"use client"

import { 
  Settings, Shield, Link2, LogOut, Plus, Check, ExternalLink, 
  RefreshCw, Eye, EyeOff, Copy, Loader2, Mail, CheckCircle, 
  XCircle, User as UserIcon, Key, AlertTriangle, Sparkles,
  ShieldCheck, ShieldAlert, Smartphone, Trash2
} from "lucide-react"
import { User } from "../types"
import { useState } from "react"
import { VerifyEmailModal } from "../modals/verify-email-modal"
import { TwoFactorSetupModal, TwoFactorDisableModal } from "../modals/two-factor-modal"
import { notify } from "@/lib/notify"

interface PteroAccount {
  linked: boolean
  username?: string
  email?: string
}

interface SettingsTabProps {
  user: User
  pteroAccount: PteroAccount | null
  pteroLoading: boolean
  pteroPassword: string | null
  showPteroPassword: boolean
  setShowPteroPassword: (show: boolean) => void
  onCreatePteroAccount: () => void
  onResetPteroPassword: () => void
  onShowPasswordModal: () => void
  onCopyToClipboard: (text: string) => void
  onShowDeleteAccountModal: () => void
  onShowDeletePteroAccountModal: () => void
  onResendVerification?: () => void
  verificationLoading?: boolean
}

export function SettingsTab({
  user,
  pteroAccount,
  pteroLoading,
  pteroPassword,
  showPteroPassword,
  setShowPteroPassword,
  onCreatePteroAccount,
  onResetPteroPassword,
  onShowPasswordModal,
  onCopyToClipboard,
  onShowDeleteAccountModal,
  onShowDeletePteroAccountModal,
  onResendVerification,
  verificationLoading = false,
}: SettingsTabProps) {
  const [showVerifyModal, setShowVerifyModal] = useState(false)
  const [userName, setUserName] = useState(user.name || '')
  const [savingName, setSavingName] = useState(false)

  const [show2FASetupModal, setShow2FASetupModal] = useState(false)
  const [show2FADisableModal, setShow2FADisableModal] = useState(false)
  const [twoFactorSetupData, setTwoFactorSetupData] = useState<{ secret: string; qrCode: string } | null>(null)
  const [loading2FASetup, setLoading2FASetup] = useState(false)
  const [is2FAEnabled, setIs2FAEnabled] = useState(Boolean(user.twoFactorEnabled))

  const handleStart2FASetup = async () => {
    setLoading2FASetup(true)
    try {
      const res = await fetch('/api/user/2fa/setup', { method: 'POST' })
      const data = await res.json()
      if (res.ok && data.success) {
        setTwoFactorSetupData({ secret: data.secret, qrCode: data.qrCode })
        setShow2FASetupModal(true)
      } else {
        notify.error(data.error || 'Не удалось начать настройку 2FA')
      }
    } catch {
      notify.error('Ошибка сети при запросе настройки 2FA')
    } finally {
      setLoading2FASetup(false)
    }
  }

  const handleResendVerification = async () => {
    if (onResendVerification) {
      await onResendVerification()
      setShowVerifyModal(true)
    }
  }

  const handleVerificationSuccess = () => {
    window.location.reload()
  }

  const handleSaveName = async () => {
    setSavingName(true)
    try {
      const res = await fetch('/api/user/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: userName })
      })
      if (res.ok) {
        notify.success('Имя успешно обновлено')
      } else {
        notify.error('Не удалось сохранить имя')
      }
    } catch {
      notify.error('Ошибка сети')
    }
    setSavingName(false)
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-6xl mx-auto">
      
      {/* Hero: User Profile Header */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8 backdrop-blur-xl shadow-sm">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="size-16 rounded-2xl bg-muted border border-border flex items-center justify-center font-heading text-2xl font-bold text-foreground shrink-0 shadow-lg">
              {(user.name || user.email)[0].toUpperCase()}
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-heading text-2xl font-extrabold text-card-foreground tracking-tight truncate">
                  {user.name || user.email.split('@')[0]}
                </h1>
                {user.role === 'ADMIN' && (
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-md bg-muted text-foreground border border-border font-mono">
                    Admin
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground font-mono truncate">{user.email}</p>
              <div className="flex items-center gap-2 pt-0.5">
                {user.emailVerified ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full font-mono">
                    <CheckCircle className="size-3" />
                    Почта подтверждена
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-full font-mono">
                    <XCircle className="size-3" />
                    Почта не подтверждена
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onShowPasswordModal}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-muted hover:bg-accent border border-border text-xs font-semibold text-foreground hover:text-foreground transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer font-mono"
            >
              <Key className="size-3.5" />
              Сменить пароль
            </button>
          </div>
        </div>
      </div>

      {/* Main Settings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Профиль и данные */}
        <div className="rounded-2xl border border-border bg-card backdrop-blur-xl p-6 sm:p-7 shadow-xl space-y-5">
          <div className="flex items-center gap-2.5 pb-2 border-b border-border">
            <div className="size-8 rounded-xl bg-muted border border-border flex items-center justify-center text-muted-foreground">
              <UserIcon className="size-4" />
            </div>
            <h2 className="font-heading font-bold text-base text-card-foreground">Данные профиля</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground font-mono uppercase tracking-wider">
                Электронная почта
              </label>
              <div className="mt-1.5 px-4 py-3 rounded-2xl bg-surface border border-border text-sm text-muted-foreground font-mono flex items-center justify-between">
                <span className="truncate">{user.email}</span>
                {user.emailVerified ? (
                  <span className="text-emerald-400 text-xs flex items-center gap-1 shrink-0 font-medium">
                    <CheckCircle className="size-3.5" /> Подтвержден
                  </span>
                ) : (
                  <span className="text-rose-400 text-xs flex items-center gap-1 shrink-0 font-medium">
                    <XCircle className="size-3.5" /> Не подтвержден
                  </span>
                )}
              </div>

              {!user.emailVerified && onResendVerification && (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={verificationLoading}
                  className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:underline cursor-pointer disabled:opacity-50 font-mono"
                >
                  {verificationLoading ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <Mail className="size-3" />
                  )}
                  <span>Отправить код подтверждения на почту</span>
                </button>
              )}
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground font-mono uppercase tracking-wider">
                Отображаемое имя
              </label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Ваше имя"
                className="w-full mt-1.5 px-4 py-3 rounded-2xl border border-border bg-surface text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:bg-accent transition-all font-mono"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveName}
              disabled={savingName}
              className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer shadow-md"
            >
              {savingName ? 'Сохранение...' : 'Сохранить изменения'}
            </button>
          </div>
        </div>

        {/* Безопасность и пароли */}
        <div className="rounded-2xl border border-border bg-card backdrop-blur-xl p-6 sm:p-7 shadow-xl space-y-5">
          <div className="flex items-center gap-2.5 pb-2 border-b border-border">
            <div className="size-8 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <Shield className="size-4" />
            </div>
            <h2 className="font-heading font-bold text-base text-card-foreground">Безопасность</h2>
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-surface border border-border space-y-2">
              <p className="text-xs font-semibold text-card-foreground">Пароль учётной записи</p>
              <p className="text-xs text-muted-foreground">
                Рекомендуем использовать сложный пароль из букв, цифр и спецсимволов.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onShowPasswordModal}
                  className="w-full py-2.5 rounded-xl border border-border bg-muted hover:bg-accent text-xs font-semibold text-foreground hover:text-foreground transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2 font-mono"
                >
                  <RefreshCw className="size-3.5" />
                  Сменить пароль от аккаунта
                </button>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-surface border border-border space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-semibold text-card-foreground">Двухфакторная защита (2FA)</p>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${
                    is2FAEnabled 
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                      : 'bg-muted text-muted-foreground border-border'
                  }`}>
                    {is2FAEnabled ? 'Включена' : 'Отключена'}
                  </span>
                </div>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                {is2FAEnabled 
                  ? 'Ваш аккаунт надёжно защищён. При входе запрашивается 6-значный одноразовый код из приложения аутентификатора.' 
                  : 'Защитите аккаунт подтверждением входа через Google Authenticator, 2FAS или Яндекс Ключ.'}
              </p>

              <div className="pt-1">
                {is2FAEnabled ? (
                  <button
                    type="button"
                    onClick={() => setShow2FADisableModal(true)}
                    className="w-full py-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-semibold text-rose-400 transition-all active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2 font-mono"
                  >
                    <ShieldAlert className="size-3.5" />
                    <span>Отключить 2FA</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStart2FASetup}
                    disabled={loading2FASetup}
                    className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                  >
                    {loading2FASetup ? <Loader2 className="size-3.5 animate-spin" /> : <Smartphone className="size-3.5" />}
                    <span>Подключить 2FA (Google Authenticator)</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Панель управления Pterodactyl (на всю ширину) */}
        <div className="md:col-span-2 rounded-2xl border border-border bg-card backdrop-blur-xl p-6 sm:p-7 shadow-xl space-y-5">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <div className="flex items-center gap-2.5">
              <div className="size-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                <Link2 className="size-4" />
              </div>
              <div>
                <h2 className="font-heading font-bold text-base text-card-foreground">Игровая панель Pterodactyl</h2>
                <p className="text-xs text-muted-foreground font-mono">Интеграция с консолью управления серверами</p>
              </div>
            </div>
          </div>

          <div>
            {pteroAccount === null ? (
              <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
                <Loader2 className="size-5 animate-spin text-card-foreground" />
                <span className="text-xs font-mono">Загрузка данных панели...</span>
              </div>
            ) : !pteroAccount.linked ? (
              <div className="text-center py-6 border border-dashed border-border rounded-2xl p-6 space-y-3 bg-surface">
                <div className="size-12 rounded-2xl bg-muted border border-border flex items-center justify-center text-muted-foreground mx-auto">
                  <Link2 className="size-6" />
                </div>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Создайте аккаунт в Pterodactyl Panel для прямого доступа к SFTP, консоли и файлам ваших серверов.
                </p>
                <button
                  type="button"
                  onClick={onCreatePteroAccount}
                  disabled={pteroLoading}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer shadow-md"
                >
                  {pteroLoading ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                  Создать аккаунт Pterodactyl
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-surface border border-border">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20">
                      <Check className="size-5" />
                    </div>
                    <div className="min-w-0 text-xs font-mono">
                      <p className="font-semibold text-card-foreground text-sm">{pteroAccount.username}</p>
                      <p className="text-muted-foreground truncate">{pteroAccount.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={process.env.NEXT_PUBLIC_PTERODACTYL_URL || 'https://panel.ayeronode.pw'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition-all shadow-md"
                    >
                      <span>Открыть панель</span>
                      <ExternalLink className="size-3.5" />
                    </a>
                  </div>
                </div>

                {pteroPassword && (
                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-2 animate-in fade-in duration-300">
                    <p className="text-xs font-semibold text-emerald-400 font-mono">Сгенерированный пароль для входа:</p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 px-4 py-2.5 rounded-xl bg-surface border border-border font-mono text-sm text-card-foreground select-all">
                        {showPteroPassword ? pteroPassword : '••••••••••••••••'}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowPteroPassword(!showPteroPassword)}
                        className="p-2.5 rounded-xl border border-border bg-muted hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        title={showPteroPassword ? "Скрыть" : "Показать"}
                      >
                        {showPteroPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => pteroPassword && onCopyToClipboard(pteroPassword)}
                        className="p-2.5 rounded-xl border border-border bg-muted hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        title="Скопировать"
                      >
                        <Copy className="size-4" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onResetPteroPassword}
                    disabled={pteroLoading}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-muted hover:bg-accent text-xs font-mono font-medium text-muted-foreground hover:text-foreground transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {pteroLoading ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
                    <span>Сбросить пароль от панели Pterodactyl</span>
                  </button>
                  <button
                    type="button"
                    onClick={onShowDeletePteroAccountModal}
                    disabled={pteroLoading}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-mono font-medium text-rose-400 transition-all disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                    <span>Удалить аккаунт Pterodactyl</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Опасная зона (Danger Zone) */}
        <div className="md:col-span-2 rounded-2xl border border-rose-500/20 bg-card backdrop-blur-xl p-6 sm:p-7 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-rose-400">
              <AlertTriangle className="size-4.5" />
              <h3 className="font-heading font-bold text-sm text-card-foreground">Удаление учётной записи</h3>
            </div>
            <p className="text-xs text-muted-foreground max-w-lg leading-relaxed">
              Безвозвратное удаление вашего аккаунта, конфигураций и всех связанных игровых серверов и VDS без возможности восстановления.
            </p>
          </div>

          <button
            type="button"
            onClick={onShowDeleteAccountModal}
            className="px-5 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 font-bold text-xs hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shrink-0"
          >
            Удалить аккаунт
          </button>
        </div>

      </div>

      {showVerifyModal && (
        <VerifyEmailModal
          email={user.email}
          onClose={() => setShowVerifyModal(false)}
          onSuccess={handleVerificationSuccess}
        />
      )}

      {show2FASetupModal && (
        <TwoFactorSetupModal
          isOpen={show2FASetupModal}
          initialData={twoFactorSetupData}
          onClose={() => {
            setShow2FASetupModal(false)
            setTwoFactorSetupData(null)
          }}
          onSuccess={() => {
            setIs2FAEnabled(true)
            window.location.reload()
          }}
        />
      )}

      {show2FADisableModal && (
        <TwoFactorDisableModal
          isOpen={show2FADisableModal}
          onClose={() => setShow2FADisableModal(false)}
          onSuccess={() => {
            setIs2FAEnabled(false)
            window.location.reload()
          }}
        />
      )}
    </div>
  )
}
