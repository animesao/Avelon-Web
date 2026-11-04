"use client"

export function DecorativeLines() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Мягкие неоновые градиенты на фоне */}
      <div className="absolute -top-[20%] left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-gradient-to-b from-primary/10 via-primary/5 to-transparent blur-3xl rounded-full opacity-60" />
      <div className="absolute top-[40%] -left-[15%] w-[600px] h-[600px] bg-gradient-to-tr from-cyan-500/5 via-primary/5 to-transparent blur-3xl rounded-full opacity-40" />
      <div className="absolute top-[60%] -right-[15%] w-[600px] h-[600px] bg-gradient-to-tl from-purple-500/5 via-primary/5 to-transparent blur-3xl rounded-full opacity-40" />

      {/* Тонкая высокотехнологичная сетка */}
      <div 
        className="absolute inset-0 opacity-[0.025] dark:opacity-[0.04]"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)`,
          backgroundSize: '32px 32px'
        }}
      />
    </div>
  )
}
