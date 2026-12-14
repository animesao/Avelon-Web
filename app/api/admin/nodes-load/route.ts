import { NextRequest, NextResponse } from 'next/server'
import { requireAdminAuth } from '@/lib/auth-admin'
import { getNodes, getNodeStats } from '@/lib/pterodactyl'
import { prisma } from '@/lib/db'

// Нагрузка нод: память/диск + число серверов. Используется в админке,
// чтобы при выборе ноды для нового сервера / переноса было видно, насколько она загружена.
export async function GET(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const nodes = await getNodes()
    const out: any[] = []

    for (const n of nodes as any[]) {
      const id = n.id
      let stats: { memory: { total: number; used: number; free: number }; disk: { total: number; used: number; free: number } } | null = null
      try {
        stats = await getNodeStats(id)
      } catch {
        stats = null
      }

      const serverCount = await prisma.server
        .count({ where: { node: { pterodactylId: id }, status: { not: 'DELETED' } } })
        .catch(() => 0)

      const memTotal = stats?.memory.total ?? null
      const memUsed = stats?.memory.used ?? null
      const diskTotal = stats?.disk.total ?? null
      const diskUsed = stats?.disk.used ?? null

      const memLoadPct = memTotal && memTotal > 0 && memUsed != null ? Math.round((memUsed / memTotal) * 100) : null
      const diskLoadPct = diskTotal && diskTotal > 0 && diskUsed != null ? Math.round((diskUsed / diskTotal) * 100) : null

      out.push({
        id,
        name: n.name,
        fqdn: n.fqdn ?? null,
        serverCount,
        memory: stats?.memory ?? null,
        disk: stats?.disk ?? null,
        memLoadPct,
        diskLoadPct,
        // человекочитаемо
        summary:
          memLoadPct != null
            ? `RAM ${memLoadPct}%` + (diskLoadPct != null ? ` · Disk ${diskLoadPct}%` : '') + ` · ${serverCount} серв.`
            : `${serverCount} серв.`,
      })
    }

    return NextResponse.json(out)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch node load' }, { status: 500 })
  }
}
