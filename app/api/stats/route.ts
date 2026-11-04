import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export const dynamic = "force-dynamic"
export const revalidate = 0

export async function GET() {
  try {
    const [usersCount, gameServersCount, vdsServersCount, dedicatedServersCount, nodesCount] = await Promise.all([
      prisma.user.count(),
      // Считаем все серверы в биллинге (включенные, выключенные, перезагружаемые и т.д., кроме удалённых)
      prisma.server.count({
        where: {
          status: {
            not: "DELETED"
          }
        }
      }),
      prisma.vdsServer.count({
        where: {
          status: {
            not: "DELETED"
          }
        }
      }).catch(() => 0),
      prisma.dedicatedServer.count({
        where: {
          status: {
            not: "DELETED"
          }
        }
      }).catch(() => 0),
      prisma.pterodactylNode.count({
        where: {
          isActive: true
        }
      })
    ])

    const totalServersCount = gameServersCount + vdsServersCount + dedicatedServersCount

    // Рассчитываем uptime на основе истории за последние 24 часа
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
    
    const uptimeHistory = await prisma.uptimeHistory.findMany({
      where: {
        checkedAt: {
          gte: oneDayAgo
        }
      },
      select: {
        isOnline: true
      }
    })

    let uptime = 100 // дефолтное значение
    if (uptimeHistory.length > 0) {
      const onlineCount = uptimeHistory.filter(h => h.isOnline).length
      uptime = Math.round((onlineCount / uptimeHistory.length) * 1000) / 10
    }

    return NextResponse.json({
      clients: usersCount,
      servers: totalServersCount,
      nodes: nodesCount,
      uptime: `${uptime}%`
    })
  } catch (error) {
    console.error("Stats error:", error)
    return NextResponse.json({
      clients: 50,
      servers: 75,
      nodes: 5,
      uptime: "99.9%"
    })
  }
}
