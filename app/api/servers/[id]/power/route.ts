import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { sendPterodactylPowerAction } from '@/lib/pterodactyl'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const user = await getAuthUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Не авторизованы' }, { status: 401 })
    }

    const body = await request.json()
    const { signal } = body

    if (!signal || !['start', 'stop', 'restart', 'kill'].includes(signal)) {
      return NextResponse.json({ error: 'Некорректная команда питания' }, { status: 400 })
    }

    const server = await prisma.server.findFirst({
      where: user.role === 'ADMIN' ? { id } : { id, userId: user.id },
    })

    if (!server) {
      return NextResponse.json({ error: 'Сервер не найден' }, { status: 404 })
    }

    if (server.status === 'SUSPENDED') {
      return NextResponse.json({ error: 'Сервер приостановлен' }, { status: 400 })
    }

    if (server.status === 'INSTALLING') {
      return NextResponse.json({ error: 'Сервер находится в процессе установки' }, { status: 400 })
    }

    const targetIdentifier = server.pterodactylUuid || server.pterodactylIdentifier
    if (!targetIdentifier) {
      return NextResponse.json({ error: 'Сервер не привязан к Pterodactyl' }, { status: 400 })
    }

    await sendPterodactylPowerAction(targetIdentifier, signal)

    const newStatus = signal === 'start' ? 'ACTIVE' : signal === 'restart' ? 'RESTARTING' : 'OFF'

    await prisma.server.update({
      where: { id: server.id },
      data: { status: newStatus },
    })

    return NextResponse.json({ success: true, status: newStatus })
  } catch (error: any) {
    console.error('Power action error:', error)
    return NextResponse.json(
      { error: error.message || 'Ошибка выполнения команды питания' },
      { status: 500 }
    )
  }
}
