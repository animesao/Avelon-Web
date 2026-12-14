"use client"

import { useState, useEffect } from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="size-8 sm:size-9 rounded-xl flex items-center justify-center text-muted-foreground shrink-0">
        <div className="size-4" />
      </div>
    )
  }

  const isDark = resolvedTheme === "dark"

  return (
    <button
      type="button"
      className="size-8 sm:size-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-all cursor-pointer shrink-0"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      title="Переключить тему"
      aria-label="Переключить тему"
    >
      <div className="relative size-4">
        <Sun
          className={`size-4 absolute inset-0 transition-all duration-500 ease-in-out ${
            isDark ? "rotate-180 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
          }`}
        />
        <Moon
          className={`size-4 absolute inset-0 transition-all duration-500 ease-in-out ${
            isDark ? "rotate-0 scale-100 opacity-100" : "-rotate-180 scale-0 opacity-0"
          }`}
        />
      </div>
    </button>
  )
}

