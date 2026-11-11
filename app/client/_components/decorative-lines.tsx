"use client"

export function DecorativeLines() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Фоновые мягкие радиальные акценты */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 size-[650px] bg-white/[0.015] rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 size-[450px] bg-emerald-500/[0.015] rounded-full blur-3xl" />

      {/* Тонкая микросетка в обсидиановом стиле сайта */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:48px_48px] opacity-60" />
    </div>
  )
}
