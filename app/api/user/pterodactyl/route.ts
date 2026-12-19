import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { adminLogger, logAdminAction } from '@/lib/admin-logger'
import {
  createPterodactylUser,
  findPterodactylUserByEmail,
  updatePterodactylUserPassword,
  getPterodactylUser,
  deletePterodactylUser,
  deleteServer,
  getPterodactylServersByUser,
  getPterodactylErrorStatus,
} from '@/lib/pterodactyl'

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function isNotFoundError(error: unknown): boolean {
  return getPterodactylErrorStatus(error) === 404
}

export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request)
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({ 
      where: { id: authUser.id },
      select: { pterodactylId: true, pterodactylPassword: true, email: true }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    if (!user.pterodactylId) {
      return NextResponse.json({ linked: false })
    }

    try {
      const pteroUser = await getPterodactylUser(user.pterodactylId)
      return NextResponse.json({ 
        linked: true,
        pterodactyl: {
          id: pteroUser.id,
          username: pteroUser.username,
          email: pteroUser.email,
        },
        password: user.pterodactylPassword || null, // Возвращаем сохраненный пароль
      })
    } catch {
      return NextResponse.json({ linked: false, error: 'Pterodactyl user not found' })
    }
  } catch (error) {
    return NextResponse.json({ error: 'Failed to get pterodactyl info' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  let logUserId: string | undefined
  let logEmail = 'unknown'

  try {
    const authUser = await getAuthUser(request)
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({ 
      where: { id: authUser.id },
      select: { id: true, pterodactylId: true, email: true, name: true }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    logUserId = user.id
    logEmail = user.email

    if (user.pterodactylId) {
      return NextResponse.json({ error: 'Pterodactyl account already linked' }, { status: 400 })
    }

    const existingPteroUser = await findPterodactylUserByEmail(user.email)
    
    if (existingPteroUser) {
      await prisma.user.update({
        where: { id: user.id },
        data: { pterodactylId: existingPteroUser.id },
      })

      await adminLogger.pterodactylAccountLink(user.id, user.email, existingPteroUser.id, existingPteroUser.username)
      
      return NextResponse.json({ 
        success: true, 
        message: 'Existing account linked',
        pterodactyl: {
          id: existingPteroUser.id,
          username: existingPteroUser.username,
          email: existingPteroUser.email,
        }
      })
    }

    const username = user.email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '') + '_' + Date.now().toString().slice(-4)
    const password = generatePassword()
    
    const pteroUser = await createPterodactylUser({
      email: user.email,
      username: username,
      firstName: user.name || 'User',
      lastName: user.id.slice(-4),
      password: password,
    })

    await prisma.user.update({
      where: { id: user.id },
      data: { pterodactylId: pteroUser.id },
    })

    await adminLogger.pterodactylAccountCreate(user.id, user.email, pteroUser.id, pteroUser.username)

    return NextResponse.json({ 
      success: true, 
      message: 'Account created',
      pterodactyl: {
        id: pteroUser.id,
        username: pteroUser.username,
        email: pteroUser.email,
      },
      password: password, // Показать пароль только при создании!
    })
  } catch (error) {
    console.error('Create pterodactyl account error:', error)
    await adminLogger.pterodactylActionFailed(logUserId, logEmail, 'create', getErrorMessage(error))
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  console.log('[PATCH /api/user/pterodactyl] Starting password reset...')
  let logUserId: string | undefined
  let logEmail = 'unknown'
  let logPterodactylId: number | undefined

  try {
    const authUser = await getAuthUser(request)
    console.log('[PATCH] Auth user:', authUser?.id || 'null')
    
    if (!authUser) {
      console.log('[PATCH] Unauthorized')
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({ 
      where: { id: authUser.id },
      select: { pterodactylId: true, email: true }
    })
    console.log('[PATCH] User pterodactylId:', user?.pterodactylId || 'null')

    logUserId = authUser.id
    logEmail = user?.email || authUser.email
    logPterodactylId = user?.pterodactylId || undefined

    if (!user?.pterodactylId) {
      console.log('[PATCH] No Pterodactyl account linked')
      await adminLogger.pterodactylActionFailed(logUserId, logEmail, 'reset_password', 'Аккаунт Pterodactyl не привязан')
      return NextResponse.json({ error: 'No Pterodactyl account linked' }, { status: 400 })
    }

    const newPassword = generatePassword()
    console.log('[PATCH] Generated password, updating in Pterodactyl...')

    await updatePterodactylUserPassword(user.pterodactylId, newPassword)
    console.log('[PATCH] Password updated successfully')

    await adminLogger.pterodactylPasswordReset(logUserId, logEmail, user.pterodactylId)

    return NextResponse.json({ 
      success: true, 
      password: newPassword,
    })
  } catch (error) {
    console.error('[PATCH] Error:', error)
    await adminLogger.pterodactylActionFailed(logUserId, logEmail, 'reset_password', getErrorMessage(error), {
      pterodactylId: logPterodactylId,
    })
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  let logUser: { id: string; email: string; pterodactylId: number | null } | null = null

  try {
    const authUser = await getAuthUser(request)
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    let body: { password?: string } = {}
    try {
      body = await request.json()
    } catch {
      body = {}
    }

    if (!body.password) {
      return NextResponse.json({ error: 'Пароль обязателен' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { id: true, email: true, password: true, pterodactylId: true }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    logUser = { id: user.id, email: user.email, pterodactylId: user.pterodactylId }

    if (!user.pterodactylId) {
      await adminLogger.pterodactylActionFailed(user.id, user.email, 'delete', 'Аккаунт Pterodactyl не привязан', {
        stage: 'validation',
      })
      return NextResponse.json({ error: 'Аккаунт Pterodactyl не привязан' }, { status: 400 })
    }

    const isValid = await bcrypt.compare(body.password, user.password)
    if (!isValid) {
      await adminLogger.pterodactylActionFailed(user.id, user.email, 'delete', 'Неверный пароль', {
        stage: 'password_check',
        pterodactylId: user.pterodactylId,
      })
      return NextResponse.json({ error: 'Неверный пароль' }, { status: 400 })
    }

    const pteroUserId = user.pterodactylId

    let panelServers
    try {
      panelServers = await getPterodactylServersByUser(pteroUserId)
    } catch (error) {
      const reason = getErrorMessage(error)
      await adminLogger.pterodactylActionFailed(user.id, user.email, 'delete', `Не удалось получить список серверов Pterodactyl: ${reason}`, {
        stage: 'fetch_servers',
        pterodactylId: pteroUserId,
      })
      return NextResponse.json({ error: 'Не удалось получить список серверов в панели Pterodactyl' }, { status: 502 })
    }

    const billingServers = await prisma.server.findMany({
      where: { userId: user.id, pterodactylId: { not: null } },
      select: { id: true, name: true, pterodactylId: true }
    })

    const serversToDelete = new Map<number, { billingServerId: string | null; name: string; pterodactylServerId: number }>()

    for (const server of panelServers) {
      serversToDelete.set(server.id, {
        billingServerId: null,
        name: server.name,
        pterodactylServerId: server.id,
      })
    }

    for (const server of billingServers) {
      if (server.pterodactylId && !serversToDelete.has(server.pterodactylId)) {
        serversToDelete.set(server.pterodactylId, {
          billingServerId: server.id,
          name: server.name,
          pterodactylServerId: server.pterodactylId,
        })
      }
    }

    const deletedServerIds: number[] = []

    for (const server of serversToDelete.values()) {
      try {
        await deleteServer(server.pterodactylServerId)
      } catch (error) {
        if (!isNotFoundError(error)) {
          const reason = getErrorMessage(error)
          await adminLogger.pterodactylActionFailed(
            user.id,
            user.email,
            'delete',
            `Не удалось удалить сервер "${server.name}" в Pterodactyl: ${reason}`,
            {
              stage: 'server_delete',
              pterodactylId: pteroUserId,
              serverId: server.billingServerId,
              pterodactylServerId: server.pterodactylServerId,
            }
          )
          return NextResponse.json({ error: `Не удалось удалить сервер "${server.name}" в панели Pterodactyl` }, { status: 502 })
        }
      }

      deletedServerIds.push(server.pterodactylServerId)

      await logAdminAction({
        action: 'SERVER_DELETE',
        description: `Удалён игровой сервер "${server.name}" при удалении аккаунта Pterodactyl`,
        userId: user.id,
        metadata: {
          serverId: server.billingServerId,
          serverName: server.name,
          pterodactylServerId: server.pterodactylServerId,
          pterodactylUserId: pteroUserId,
          source: 'pterodactyl_account_delete',
        }
      })
    }

    try {
      await deletePterodactylUser(pteroUserId)
    } catch (error) {
      if (!isNotFoundError(error)) {
        const reason = getErrorMessage(error)
        await adminLogger.pterodactylActionFailed(user.id, user.email, 'delete', `Не удалось удалить пользователя в Pterodactyl: ${reason}`, {
          stage: 'user_delete',
          pterodactylId: pteroUserId,
        })
        return NextResponse.json({ error: 'Не удалось удалить аккаунт в панели Pterodactyl' }, { status: 502 })
      }
    }

    let deletedBillingServers = 0
    if (deletedServerIds.length > 0) {
      const result = await prisma.server.deleteMany({
        where: { userId: user.id, pterodactylId: { in: deletedServerIds } }
      })
      deletedBillingServers = result.count
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        pterodactylId: null,
        pterodactylPassword: null,
      }
    })

    await adminLogger.pterodactylAccountDelete(user.id, user.email, pteroUserId, {
      deletedPanelServers: deletedServerIds.length,
      deletedBillingServers,
      deletedServerIds,
    })

    return NextResponse.json({
      success: true,
      message: 'Аккаунт Pterodactyl удалён',
      deletedServers: deletedServerIds.length,
    })
  } catch (error) {
    console.error('[DELETE /api/user/pterodactyl] Error:', error)
    if (logUser) {
      await adminLogger.pterodactylActionFailed(logUser.id, logUser.email, 'delete', getErrorMessage(error), {
        stage: 'unexpected',
        pterodactylId: logUser.pterodactylId,
      })
    }
    return NextResponse.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 })
  }
}

function generatePassword(length: number = 16): string {
  const lowercase = 'abcdefghijklmnopqrstuvwxyz'
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const numbers = '0123456789'
  const symbols = '!@#$%^&*()_+~='
  const allChars = lowercase + uppercase + numbers + symbols
  
  // Гарантируем наличие хотя бы одного символа каждого типа для Pterodactyl
  const requiredChars = [
    lowercase.charAt(Math.floor(Math.random() * lowercase.length)),
    uppercase.charAt(Math.floor(Math.random() * uppercase.length)),
    numbers.charAt(Math.floor(Math.random() * numbers.length)),
    symbols.charAt(Math.floor(Math.random() * symbols.length))
  ]
  
  const remainingLength = Math.max(length, 16) - requiredChars.length
  const extraChars: string[] = []
  for (let i = 0; i < remainingLength; i++) {
    extraChars.push(allChars.charAt(Math.floor(Math.random() * allChars.length)))
  }
  
  return [...requiredChars, ...extraChars].sort(() => Math.random() - 0.5).join('')
}
