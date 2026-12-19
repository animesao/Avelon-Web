import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { adminLogger, logAdminAction } from '@/lib/admin-logger'
import {
  deletePterodactylUser,
  deleteServer,
  getPterodactylServersByUser,
  getPterodactylErrorStatus,
} from '@/lib/pterodactyl'
import bcrypt from 'bcryptjs'
import { cookies } from 'next/headers'

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function isNotFoundError(error: unknown): boolean {
  return getPterodactylErrorStatus(error) === 404
}

export async function DELETE(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request)
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { password } = body

    if (!password) {
      return NextResponse.json({ error: 'Пароль обязателен' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({ 
      where: { id: authUser.id },
      select: { id: true, email: true, password: true, pterodactylId: true }
    })

    if (!user) {
      return NextResponse.json({ error: 'Пользователь не найден' }, { status: 404 })
    }

    const isValid = await bcrypt.compare(password, user.password)
    if (!isValid) {
      await logAdminAction({
        action: 'USER_DELETE',
        description: `Неудачная попытка самостоятельного удаления аккаунта (неверный пароль): ${user.email}`,
        userId: user.id,
        metadata: { userId: user.id, email: user.email, success: false, reason: 'invalid_password' },
      })
      return NextResponse.json({ error: 'Неверный пароль' }, { status: 400 })
    }

    const servers = await prisma.server.findMany({
      where: { userId: user.id },
      select: { id: true, name: true, pterodactylId: true }
    })

    if (servers.length > 0) {
      for (const server of servers) {
        if (!server.pterodactylId) continue

        try {
          await deleteServer(server.pterodactylId)
        } catch (error) {
          if (!isNotFoundError(error)) {
            await adminLogger.pterodactylActionFailed(
              user.id,
              user.email,
              'account_delete',
              `Не удалось удалить сервер "${server.name}" в Pterodactyl: ${getErrorMessage(error)}`,
              {
                stage: 'server_delete',
                pterodactylId: user.pterodactylId,
                serverId: server.id,
                pterodactylServerId: server.pterodactylId,
              }
            )
            return NextResponse.json({ error: `Не удалось удалить сервер "${server.name}" в панели Pterodactyl` }, { status: 502 })
          }
        }

        await logAdminAction({
          action: 'SERVER_DELETE',
          description: `Удалён игровой сервер "${server.name}" при удалении аккаунта`,
          userId: user.id,
          metadata: {
            serverId: server.id,
            serverName: server.name,
            pterodactylServerId: server.pterodactylId,
            pterodactylUserId: user.pterodactylId,
            source: 'full_account_delete',
          }
        })
      }
    }

    if (user.pterodactylId) {
      try {
        const panelServers = await getPterodactylServersByUser(user.pterodactylId)
        for (const server of panelServers) {
          try {
            await deleteServer(server.id)
          } catch (error) {
            if (!isNotFoundError(error)) {
              await adminLogger.pterodactylActionFailed(
                user.id,
                user.email,
                'account_delete',
                `Не удалось удалить сервер "${server.name}" в Pterodactyl: ${getErrorMessage(error)}`,
                {
                  stage: 'server_delete',
                  pterodactylId: user.pterodactylId,
                  pterodactylServerId: server.id,
                }
              )
              return NextResponse.json({ error: `Не удалось удалить сервер "${server.name}" в панели Pterodactyl` }, { status: 502 })
            }
          }

          await logAdminAction({
            action: 'SERVER_DELETE',
            description: `Удалён игровой сервер "${server.name}" при удалении аккаунта`,
            userId: user.id,
            metadata: {
              serverName: server.name,
              pterodactylServerId: server.id,
              pterodactylUserId: user.pterodactylId,
              source: 'full_account_delete',
            }
          })
        }

        await deletePterodactylUser(user.pterodactylId)
      } catch (error) {
        if (!isNotFoundError(error)) {
          await adminLogger.pterodactylActionFailed(
            user.id,
            user.email,
            'account_delete',
            `Не удалось удалить аккаунт Pterodactyl: ${getErrorMessage(error)}`,
            {
              stage: 'user_delete',
              pterodactylId: user.pterodactylId,
            }
          )
          return NextResponse.json({ error: 'Не удалось удалить аккаунт в панели Pterodactyl' }, { status: 502 })
        }
      }

      await adminLogger.pterodactylAccountDelete(user.id, user.email, user.pterodactylId, {
        source: 'full_account_delete',
      })
    }

    await adminLogger.userSelfDelete(user.id, user.email, {
      success: true,
      pterodactylId: user.pterodactylId,
      deletedServers: servers.length,
    })

    await prisma.server.deleteMany({ where: { userId: user.id } })
    await prisma.transaction.deleteMany({ where: { userId: user.id } })
    await prisma.user.delete({ where: { id: user.id } })

    const cookieStore = await cookies()
    cookieStore.delete('auth-token')

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete account error:', error)
    return NextResponse.json({ error: 'Ошибка удаления аккаунта' }, { status: 500 })
  }
}
