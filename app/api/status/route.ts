import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { testConnection } from "@/lib/pterodactyl"

let lastCheck = 0
const CHECK_INTERVAL = 10 * 1000

async function checkWebStatus(
  url: string
): Promise<{ isOnline: boolean; responseTime: number | null }> {
  const start = Date.now()
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)

    const response = await fetch(url, {
      method: "HEAD",
      signal: controller.signal,
    })

    clearTimeout(timeout)
    const responseTime = Date.now() - start

    return {
      isOnline: response.ok || response.status < 500,
      responseTime,
    }
  } catch {
    return { isOnline: false, responseTime: null }
  }
}

async function checkPterodactylStatus(): Promise<{
  isOnline: boolean
  responseTime: number | null
}> {
  const start = Date.now()
  try {
    const result = await testConnection()
    const responseTime = Date.now() - start
    return {
      isOnline: result.connected,
      responseTime,
    }
  } catch {
    return { isOnline: false, responseTime: null }
  }
}

async function checkNodeStatus(
  fqdn: string | null
): Promise<{ isOnline: boolean; responseTime: number | null }> {
  if (!fqdn) return { isOnline: false, responseTime: null }

  // Wings typically listens on 8443, 8080, or 443
  const ports = [8443, 8080, 443]
  for (const port of ports) {
    const start = Date.now()
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 3500)
    try {

      await fetch(`https://${fqdn}:${port}`, {
        method: "GET",
        signal: controller.signal,
      })

      clearTimeout(timeout)
      const responseTime = Date.now() - start
      return { isOnline: true, responseTime }
    } catch (error: any) {
      clearTimeout(timeout)
      const responseTime = Date.now() - start
      if (
        error?.cause?.code !== "ECONNREFUSED" &&
        error?.cause?.code !== "ENOTFOUND" &&
        error?.name !== "AbortError"
      ) {
        return { isOnline: true, responseTime }
      }
    }
  }

  return { isOnline: false, responseTime: null }
}

async function checkRouterStatus(
  ip: string | null,
  port: number | null
): Promise<{ isOnline: boolean; responseTime: number | null }> {
  if (!ip) return { isOnline: false, responseTime: null }

  // Защита от SSRF (обращение к localhost, cloud metadata, link-local)
  const trimmedIp = ip.trim().toLowerCase()
  if (
    trimmedIp === "localhost" ||
    trimmedIp.startsWith("127.") ||
    trimmedIp.startsWith("169.254.") ||
    trimmedIp.startsWith("0.0.0.0") ||
    trimmedIp === "::1" ||
    trimmedIp.includes("metadata")
  ) {
    return { isOnline: false, responseTime: null }
  }

  const start = Date.now()
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 5000)

    await fetch(`http://${ip}:${port || 80}`, {
      method: "HEAD",
      signal: controller.signal,
    })

    clearTimeout(timeout)
    const responseTime = Date.now() - start
    return { isOnline: true, responseTime }
  } catch (error: any) {
    const responseTime = Date.now() - start
    if (responseTime < 5000 && error?.name !== "AbortError") {
      return { isOnline: true, responseTime }
    }
    return { isOnline: false, responseTime: null }
  }
}

async function runStatusChecks() {
  const now = Date.now()
  if (now - lastCheck < CHECK_INTERVAL) {
    return
  }
  lastCheck = now

  try {
    const statuses = await prisma.serviceStatus.findMany({
      include: { node: true },
    })

    for (const status of statuses) {
      let checkResult: { isOnline: boolean; responseTime: number | null }

      if (status.type === "WEB") {
        if (status.url) {
          checkResult = await checkWebStatus(status.url)
        } else {
          // ????????? ????????, ????? ?? ?????? ??????? ??????? ?? ?????? ????
          checkResult = await checkWebStatus("http://127.0.0.1:3000")
        }
      } else if (status.type === "GAME") {
        checkResult = await checkPterodactylStatus()
      } else if (status.type === "NODE" && status.node) {
        checkResult = await checkNodeStatus(status.node.fqdn)
      } else if (status.type === "ROUTER") {
        checkResult = await checkRouterStatus(status.routerIp, status.routerPort)
      } else {
        checkResult = { isOnline: false, responseTime: null }
      }

      await prisma.serviceStatus.update({
        where: { id: status.id },
        data: {
          isOnline: checkResult.isOnline,
          responseTime: checkResult.responseTime,
          lastCheck: new Date(),
        },
      })

      await prisma.uptimeHistory.create({
        data: {
          serviceId: status.id,
          isOnline: checkResult.isOnline,
          responseTime: checkResult.responseTime,
        },
      })
    }

    const oldHistory = new Date()
    oldHistory.setDate(oldHistory.getDate() - 90)
    await prisma.uptimeHistory.deleteMany({
      where: { checkedAt: { lt: oldHistory } },
    })
  } catch (error) {
    console.error("Status check error:", error)
  }
}

export async function GET(request: Request) {
  runStatusChecks()

  try {
    const { searchParams } = new URL(request.url)
    const rawDays = parseInt(searchParams.get("days") || "1", 10)
    const days = [1, 7, 30, 90].includes(rawDays)
      ? rawDays
      : Math.min(90, Math.max(1, isNaN(rawDays) ? 1 : rawDays))

    const now = new Date()
    const sinceDate = new Date(now.getTime() - (days - 1) * 24 * 60 * 60 * 1000)
    sinceDate.setHours(0, 0, 0, 0)

    const statuses = await prisma.serviceStatus.findMany({
      include: {
        node: {
          select: {
            name: true,
            locationName: true,
            countryCode: true,
            fqdn: true,
          },
        },
        history: {
          where: { checkedAt: { gte: sinceDate } },
          orderBy: { checkedAt: "asc" },
          select: {
            isOnline: true,
            responseTime: true,
            checkedAt: true,
          },
        },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    })

    const dates: string[] = []
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      dates.push(d.toISOString().slice(0, 10))
    }

    const result = statuses.map((status) => {
      const dayMap = new Map<string, typeof status.history>()
      for (const h of status.history) {
        const k = h.checkedAt.toISOString().slice(0, 10)
        if (!dayMap.has(k)) dayMap.set(k, [])
        dayMap.get(k)!.push(h)
      }

      const dailyHistory = dates.map((dateStr, idx) => {
        const checks = dayMap.get(dateStr) || []
        const dObj = new Date(dateStr + "T12:00:00Z")
        const formattedDate = dObj.toLocaleDateString("ru-RU", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })

        if (checks.length > 0) {
          const total = checks.length
          const online = checks.filter((c) => c.isOnline).length
          const uptime = Math.round((online / total) * 10000) / 100
          const pings = checks
            .map((c) => c.responseTime)
            .filter((r): r is number => typeof r === "number" && r > 0)
          const avgPing =
            pings.length > 0
              ? Math.round(pings.reduce((a, b) => a + b, 0) / pings.length)
              : status.responseTime

          return {
            date: dateStr,
            formattedDate,
            uptime,
            isOnline: online > 0,
            responseTime: avgPing,
            status:
              uptime >= 99.5
                ? ("operational" as const)
                : uptime >= 95
                ? ("degraded" as const)
                : ("down" as const),
            incidentsCount: total - online,
          }
        } else {
          // ??? ???????? ???????? ?? ???? ? ?? ?????????? ????
          return {
            date: dateStr,
            formattedDate,
            uptime: status.isOnline ? 100 : 0,
            isOnline: status.isOnline,
            responseTime: status.isOnline ? (typeof status.responseTime === "number" ? status.responseTime : null) : null,
            status: status.isOnline ? ("operational" as const) : ("down" as const),
            incidentsCount: 0,
          }
        }
      })

      const uptime =
        dailyHistory.length > 0
          ? Math.round(
              (dailyHistory.reduce((sum, d) => sum + d.uptime, 0) /
                dailyHistory.length) *
                100
            ) / 100
          : 100

      const validPings = dailyHistory
        .map((d) => d.responseTime)
        .filter((r): r is number => typeof r === "number" && r > 0)
      const avgResponseTime =
        validPings.length > 0
          ? Math.round(validPings.reduce((a, b) => a + b, 0) / validPings.length)
          : status.responseTime

      return {
        id: status.id,
        name: status.name,
        type: status.type,
        isOnline: status.isOnline,
        lastCheck: status.lastCheck,
        responseTime: status.responseTime,
        uptime,
        avgResponseTime,
        node: status.node,
        dailyHistory,
        history: status.history.slice(-48).map((h) => ({
          isOnline: h.isOnline,
          responseTime: h.responseTime,
          checkedAt: h.checkedAt.toISOString(),
        })),
      }
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error("Failed to fetch public statuses:", error)
    return NextResponse.json(
      { error: "Failed to fetch statuses" },
      { status: 500 }
    )
  }
}
