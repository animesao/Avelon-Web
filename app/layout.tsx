import type React from "react"
import type { Metadata } from "next"
import { Unbounded, Onest, Inter, JetBrains_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { ThemeProvider } from "@/components/theme-provider"
import { ToastProvider } from "@/components/toast-provider"
import { SiteProtection } from "@/components/site-protection"
import { SnowEffect } from "@/components/snow-effect"
import { BackgroundLines } from "@/components/background-lines"
import { MaintenanceCheck } from "@/components/maintenance-check"
import "./globals.css"

const unbounded = Unbounded({ 
  subsets: ["latin", "cyrillic"], 
  variable: "--font-unbounded",
  display: "swap",
})

const onest = Onest({ 
  subsets: ["latin", "cyrillic"], 
  variable: "--font-onest",
  display: "swap",
})

const inter = Inter({ 
  subsets: ["latin", "cyrillic"], 
  variable: "--font-inter",
  display: "swap",
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "cyrillic"],
  variable: "--font-mono",
  display: "swap",
})

export const metadata: Metadata = {
  title: "AyeroNode",
  description: "Быстрый и надёжный хостинг для ваших проектов",
  icons: {
    icon: [
      { url: "/logo.png", sizes: "any" },
      { url: "/icon.png", sizes: "128x128", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body 
        className={`${unbounded.variable} ${onest.variable} ${inter.variable} ${jetbrainsMono.variable} font-sans antialiased`} 
        suppressHydrationWarning
      >
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <BackgroundLines />
          <SiteProtection />
          <SnowEffect />
          <MaintenanceCheck />
          {children}
          <ToastProvider />
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  )
}
