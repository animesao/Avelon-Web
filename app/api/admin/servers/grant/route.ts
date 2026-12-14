import { NextRequest, NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'
import { prisma } from '@/lib/db'
import { requireAdminAuth, verifyAdminAuth } from '@/lib/auth-admin'
import { assignVdsStock, countAvailableVdsStock } from '@/lib/vds-stock'
import { sendVdsCreatedEmail } from '@/lib/email'
import { decryptPassword } from '@/lib/pterodactyl-password'

export const dynamic = 'force-dynamic'

/**
 * Админ выдаёт тариф пользователю без оплаты.
 * - Ручной VDS (тариф без пресета VMManager6) — забирает готовый сервер со склада.
 * - Игровой/Coding тариф — создаёт сервер в Pterodactyl через обычный API,
 *   но с флагом grant: баланс не списывается.
 */
export async function POST(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const body = await request.json()
    const userId = String(body.userId || '')
    const planId = String(body.planId || '')
    const days = Math.max(1, Math.min(3650, parseInt(String(body.days || 30), 10) || 30))
    const name = String(body.name || '').trim()

    if (!userId || !planId) {
      return NextResponse.json({ error: 'Укажите пользователя и тариф' }, { status: 400 })
    }

    const [user, plan] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.plan.findUnique({ where: { id: planId } }),
    ])
    if (!user) return NextResponse.json({ error: 'Пользователь не найден' }, { status: 404 })
    if (!plan) return NextResponse.json({ error: 'Тариф не найден' }, { status: 404 })

    const serverName = name || `${plan.name.slice(0, 12)}-${Math.random().toString(36).slice(2, 6)}`
    const admin = verifyAdminAuth(request)

    // ── Ручной VDS: выдаём готовый сервер со склада ──────────────────────────
    if (plan.category === 'VDS') {
      if (plan.vmPresetId) {
        return NextResponse.json({
          error: 'Этот VDS-тариф использует автоматический VMManager6. Для выдачи создайте тариф без пресета и добавьте VDS на склад.'
        }, { status: 400 })
      }

      const available = await countAvailableVdsStock(plan.id)
      if (available === 0) {
        return NextResponse.json({
          error: `На складе нет свободных VDS для тарифа «${plan.name}». Добавьте сервер в раздел «VDS склад».`
        }, { status: 409 })
      }

      const { vds, stock } = await assignVdsStock({
        planId: plan.id,
        userId: user.id,
        name: serverName,
        days,
        paidAmount: 0,
      })

      try {
        await sendVdsCreatedEmail(user.email, {
          serverName,
          ipAddress: stock.ipAddress,
          osName: stock.osName || 'VDS',
          password: decryptPassword(stock.rootPassword),
          ram: Math.round(plan.ram / 1024),
          cpu: plan.cpu,
          disk: Math.round(plan.disk / 1024),
          panelUrl: '/client/servers',
        })
      } catch (e) {
        console.error('[Admin Grant] VDS email error:', e)
      }

      try {
        const { adminLogger } = await import('@/lib/admin-logger')
        await adminLogger.serverCreate(user.id, vds.id, serverName, plan.name)
      } catch {}

      return NextResponse.json({
        success: true,
        kind: 'vds',
        message: `VDS выдан пользователю ${user.email}`,
        server: { id: vds.id, name: vds.name, ipAddress: vds.ipAddress },
        adminId: admin?.userId,
      })
    }

    // ── Игровой/Coding тариф: создаём сервер в Pterodactyl без списания ───────
    const secret = process.env.JWT_SECRET
    if (!secret) {
      return NextResponse.json({ error: 'JWT_SECRET не настроен' }, { status: 500 })
    }

    const userToken = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      secret,
      { expiresIn: '10m' }
    )
    const grantToken = jwt.sign(
      { adminGrant: true, adminId: admin?.userId || null, userId: user.id, planId: plan.id, days },
      secret,
      { expiresIn: '10m' }
    )

    const origin = `http://127.0.0.1:${process.env.PORT || 3000}`
    const res = await fetch(`${origin}/api/servers/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `auth-token=${userToken}`,
        'x-admin-grant': grantToken,
      },
      body: JSON.stringify({
        planId: plan.id,
        name: serverName,
        nodeId: body.nodeId || undefined,
        locationId: body.locationId || undefined,
        eggId: body.eggId || undefined,
        grantDays: days,
      }),
    })

    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      return NextResponse.json(data, { status: res.status })
    }

    return NextResponse.json({
      ...data,
      kind: 'server',
      message: `Тариф «${plan.name}» выдан пользователю ${user.email}`,
    })
  } catch (error) {
    console.error('[Admin Grant] error:', error)
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Не удалось выдать тариф'
    }, { status: 500 })
  }
}
