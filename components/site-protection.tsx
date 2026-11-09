"use client"

import { useEffect } from "react"

export function SiteProtection() {
  useEffect(() => {
    // Стильное инженерное приветствие в консоли (паттерн Discord / Cloudflare / Vercel)
    if (typeof window !== "undefined" && !window.__ayeronode_console_logged) {
      window.__ayeronode_console_logged = true
      
      console.log(
        "%c⚡ AyeroNode Infrastructure Platform",
        "color: #6366f1; font-size: 16px; font-weight: 800; padding: 4px 0;"
      )
      console.log(
        "%cHigh-performance Game & Cloud Hosting. Powered by Ryzen 9 & NVMe Gen4.",
        "color: #94a3b8; font-size: 11px; padding-bottom: 4px;"
      )
      console.log(
        "%cDiscord: https://discord.gg/ayero | API: https://ayero.site/api",
        "color: #38bdf8; font-size: 11px; text-decoration: underline;"
      )
    }
  }, [])

  return null
}

declare global {
  interface Window {
    __ayeronode_console_logged?: boolean
  }
}
