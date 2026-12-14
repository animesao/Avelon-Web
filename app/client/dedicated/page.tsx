import Link from "next/link"
import { Server, ArrowLeft, Clock } from "lucide-react"

export default function DedicatedPage() {
  return (
    <div className="max-w-6xl mx-auto pb-12 animate-in fade-in duration-300 space-y-6">
      <div className="flex items-center gap-3">
        <Link 
          href="/client/servers"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-muted text-xs font-mono text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>Назад к серверам</span>
        </Link>
      </div>

      <div className="rounded-3xl border border-border bg-card backdrop-blur-2xl p-8 sm:p-12 text-center shadow-2xl space-y-4">
        <div className="size-16 rounded-3xl bg-muted border border-border text-foreground flex items-center justify-center mx-auto shadow-inner">
          <Server className="size-8 text-muted-foreground" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-mono">
            <Clock className="size-3.5" />
            <span>В разработке</span>
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-card-foreground tracking-tight">Выделенные серверы</h1>
          <p className="text-xs sm:text-sm text-muted-foreground font-mono">
            Аренда выделенных физических серверов (Bare Metal) с индивидуальным каналом до 10 Гбит/с и защитой от DDoS-атак скоро будет доступна.
          </p>
        </div>
      </div>
    </div>
  )
}
