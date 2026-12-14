"use client"

import { Trash2 } from "lucide-react"
import { ServerData } from "../types"
import { calculateRefund } from "../utils"

interface DeleteServerModalProps {
  server: ServerData
  deleting: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function DeleteServerModal({ server, deleting, onConfirm, onCancel }: DeleteServerModalProps) {
  const refund = calculateRefund(server)

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-200 font-mono" onClick={onCancel}>
      <div className="bg-card rounded-3xl p-6 sm:p-7 w-full max-w-sm border border-border shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-300" onClick={(e) => e.stopPropagation()}>
        <div className="size-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-4">
          <Trash2 className="size-6 text-red-400" />
        </div>
        <h3 className="font-heading text-lg font-bold text-card-foreground text-center mb-2">Удалить сервер?</h3>
        <p className="text-xs text-muted-foreground text-center mb-4">
          Сервер <span className="text-card-foreground font-semibold">{server.name}</span> будет удалён безвозвратно.
        </p>
        
        {refund > 0 && (
          <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 mb-4 text-center">
            <p className="text-xs text-emerald-400 font-semibold">
              На баланс вернётся: {refund} ₽
            </p>
          </div>
        )}
        
        <div className="flex gap-2.5">
          <button
            onClick={onCancel}
            className="flex-1 rounded-xl border border-border bg-muted px-4 py-3 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-accent active:scale-[0.98] transition-all cursor-pointer"
          >
            Отмена
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 rounded-xl bg-red-500/90 hover:bg-red-500 px-4 py-3 text-xs font-semibold text-white active:scale-[0.98] transition-all disabled:opacity-40 shadow-md cursor-pointer"
          >
            {deleting ? 'Удаление...' : 'Удалить'}
          </button>
        </div>
      </div>
    </div>
  )
}
