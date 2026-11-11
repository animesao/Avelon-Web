"use client"

import { Loader2 } from "lucide-react"

interface PasswordModalProps {
  form: { current: string; new: string; confirm: string }
  setForm: (form: { current: string; new: string; confirm: string }) => void
  loading: boolean
  error: string | null
  onSubmit: () => void
  onClose: () => void
}

export function PasswordModal({ form, setForm, loading, error, onSubmit, onClose }: PasswordModalProps) {
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-200 font-mono">
      <div className="bg-[#07090e]/95 rounded-3xl p-6 sm:p-7 w-full max-w-sm border border-white/[0.08] shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-300">
        <h3 className="font-heading text-lg font-bold text-white mb-4">Смена пароля</h3>
        
        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs animate-in fade-in slide-in-from-top-2 duration-200">
            {error}
          </div>
        )}
        
        <div className="space-y-4">
          <div>
            <label className="text-xs text-zinc-400">Текущий пароль</label>
            <input 
              type="password"
              value={form.current}
              onChange={(e) => setForm({ ...form, current: e.target.value })}
              className="w-full mt-1.5 rounded-2xl border border-white/[0.08] bg-[#0b0f17] px-4 py-2.5 text-xs text-white placeholder:text-zinc-600 focus:border-white/25 focus:outline-none transition-all"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Новый пароль</label>
            <input 
              type="password"
              value={form.new}
              onChange={(e) => setForm({ ...form, new: e.target.value })}
              className="w-full mt-1.5 rounded-2xl border border-white/[0.08] bg-[#0b0f17] px-4 py-2.5 text-xs text-white placeholder:text-zinc-600 focus:border-white/25 focus:outline-none transition-all"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Подтвердите пароль</label>
            <input 
              type="password"
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              className="w-full mt-1.5 rounded-2xl border border-white/[0.08] bg-[#0b0f17] px-4 py-2.5 text-xs text-white placeholder:text-zinc-600 focus:border-white/25 focus:outline-none transition-all"
            />
          </div>
        </div>
        
        <div className="flex gap-2 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-xl border border-white/[0.08] bg-white/[0.04] text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/[0.08] active:scale-[0.98] transition-all cursor-pointer"
          >
            Отмена
          </button>
          <button
            onClick={onSubmit}
            disabled={loading || !form.current || !form.new || !form.confirm}
            className="flex-1 px-4 py-2.5 rounded-xl bg-white text-xs font-semibold text-black hover:bg-zinc-200 active:scale-[0.98] transition-all disabled:opacity-40 flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : 'Сменить'}
          </button>
        </div>
      </div>
    </div>
  )
}
