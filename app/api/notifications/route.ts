import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getAuthUser } from "@/lib/auth"
import { getVMManager6Rentals } from "@/lib/vmmanager6"

export const dynamic = "force-dynamic"
export const revalidate = 0

function getDaysWord(num: number): string {
  const abs = Math.abs(num) % 100
  const rem = abs % 10
  if (abs > 10 && abs < 20) return "дней"
  if (rem > 1 && rem < 5) return "дня"
  if (rem === 1) return "день"
  return "дней"
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser(request)

    // Уведомления доступны только для авторизованных пользователей
    if (!user || user.id === "public") {
      return NextResponse.json([])
    }

    const now = new Date()
    const nowMs = now.getTime()

    // 1. Получаем пользователя и его статус
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, email: true, emailVerified: true, balance: true },
    })

    // 2. Игровые серверы пользователя
    const servers = await prisma.server.findMany({
      where: {
        userId: user.id,
        status: { not: "DELETED" },
      },
      select: {
        id: true,
        name: true,
        status: true,
        expiresAt: true,
        updatedAt: true,
      },
    })

    // 3. VDS серверы пользователя
    const vdsServers = await prisma.vdsServer.findMany({
      where: {
        userId: user.id,
        status: { not: "DELETED" },
      },
      select: {
        id: true,
        name: true,
        status: true,
        expiresAt: true,
        updatedAt: true,
      },
    })

    // 4. VMManager6 аренды
    let vmRentals: any[] = []
    try {
      vmRentals = getVMManager6Rentals(user.id) || []
    } catch {}

    // 5. Дедики, Домены, StorageBox
    const [dedicatedServers, domains, storageBoxes] = await Promise.all([
      prisma.dedicatedServer.findMany({
        where: { userId: user.id, status: { not: "DELETED" } },
        select: { id: true, name: true, status: true, expiresAt: true, gracePeriodEnd: true },
      }).catch(() => []),
      prisma.domain.findMany({
        where: { userId: user.id, status: { not: "DELETED" } },
        select: { id: true, name: true, status: true, expiresAt: true, gracePeriodEnd: true },
      }).catch(() => []),
      prisma.storageBox.findMany({
        where: { userId: user.id, status: { not: "DELETED" } },
        select: { id: true, name: true, status: true, expiresAt: true, gracePeriodEnd: true },
      }).catch(() => []),
    ])

    // 6. Объявления от администрации (общие или адресованные лично этому пользователю)
    const globalNotifications = await prisma.notification.findMany({
      where: {
        isActive: true,
        startsAt: { lte: now },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        showOnClient: true,
        AND: [
          {
            OR: [
              { userId: null },
              { userId: user.id },
            ],
          },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    })

    interface NotificationItem {
      id: string
      title: string
      message: string
      type: "INFO" | "WARNING" | "SUCCESS" | "ERROR" | "MAINTENANCE"
      showOnHome: boolean
      showOnClient: boolean
      showOnAdmin: boolean
      linkText?: string | null
      linkUrl?: string | null
      dismissible: boolean
      isActive: boolean
      startsAt: string
      createdAt: string
      priority: number
    }

    const userNotifications: NotificationItem[] = []

    // --- Обработка игровых серверов ---
    for (const s of servers) {
      if (s.expiresAt) {
        const expiresMs = new Date(s.expiresAt).getTime()
        const diffMs = expiresMs - nowMs

        if (s.status === "SUSPENDED" || diffMs <= 0) {
          userNotifications.push({
            id: `server-suspended-${s.id}`,
            title: `Сервер «${s.name}» заморожен`,
            message: `Срок аренды истек. Сервер приостановлен. Продлите сервер в панели, чтобы восстановить работу и сохранить данные.`,
            type: "ERROR",
            showOnHome: false,
            showOnClient: true,
            showOnAdmin: false,
            linkText: "Продлить сервер",
            linkUrl: `/client/servers`,
            dismissible: false,
            isActive: true,
            startsAt: s.expiresAt.toISOString(),
            createdAt: s.expiresAt.toISOString(),
            priority: 1,
          })
        } else if (diffMs <= 24 * 3600 * 1000) {
          const hoursLeft = Math.max(1, Math.ceil(diffMs / (3600 * 1000)))
          userNotifications.push({
            id: `server-renew-urgent-${s.id}-${Math.floor(expiresMs / (3600 * 1000 * 6))}`,
            title: `Срочно продлите сервер «${s.name}»`,
            message: `Срок аренды истекает менее чем через ${hoursLeft} ч.! Сервер будет заморожен при неоплате.`,
            type: "WARNING",
            showOnHome: false,
            showOnClient: true,
            showOnAdmin: false,
            linkText: "Продлить сейчас",
            linkUrl: `/client/servers`,
            dismissible: true,
            isActive: true,
            startsAt: now.toISOString(),
            createdAt: now.toISOString(),
            priority: 2,
          })
        } else if (diffMs <= 3 * 24 * 3600 * 1000) {
          const daysLeft = Math.ceil(diffMs / (24 * 3600 * 1000))
          userNotifications.push({
            id: `server-renew-soon-${s.id}-${Math.floor(expiresMs / (24 * 3600 * 1000))}`,
            title: `Продление сервера «${s.name}»`,
            message: `Срок аренды заканчивается через ${daysLeft} ${getDaysWord(daysLeft)}. Рекомендуем продлить сервер заранее.`,
            type: "WARNING",
            showOnHome: false,
            showOnClient: true,
            showOnAdmin: false,
            linkText: "Продлить",
            linkUrl: `/client/servers`,
            dismissible: true,
            isActive: true,
            startsAt: now.toISOString(),
            createdAt: now.toISOString(),
            priority: 3,
          })
        }
      } else if (s.status === "SUSPENDED") {
        userNotifications.push({
          id: `server-suspended-${s.id}`,
          title: `Сервер «${s.name}» заморожен`,
          message: `Сервер приостановлен. Продлите сервер для возобновления работы.`,
          type: "ERROR",
          showOnHome: false,
          showOnClient: true,
          showOnAdmin: false,
          linkText: "Продлить сервер",
          linkUrl: `/client/servers`,
          dismissible: false,
          isActive: true,
          startsAt: s.updatedAt.toISOString(),
          createdAt: s.updatedAt.toISOString(),
          priority: 1,
        })
      }
    }

    // --- Обработка VDS серверов ---
    for (const vds of vdsServers) {
      if (vds.expiresAt) {
        const expiresMs = new Date(vds.expiresAt).getTime()
        const diffMs = expiresMs - nowMs

        if (vds.status === "SUSPENDED" || diffMs <= 0) {
          userNotifications.push({
            id: `vds-suspended-${vds.id}`,
            title: `VDS «${vds.name}» заморожен`,
            message: `Срок аренды виртуального сервера истек, сервер отключен. Продлите аренду для запуска.`,
            type: "ERROR",
            showOnHome: false,
            showOnClient: true,
            showOnAdmin: false,
            linkText: "Продлить VDS",
            linkUrl: `/client/servers`,
            dismissible: false,
            isActive: true,
            startsAt: vds.expiresAt.toISOString(),
            createdAt: vds.expiresAt.toISOString(),
            priority: 1,
          })
        } else if (diffMs <= 3 * 24 * 3600 * 1000) {
          const daysLeft = Math.ceil(diffMs / (24 * 3600 * 1000))
          const hoursLeft = Math.max(1, Math.ceil(diffMs / (3600 * 1000)))
          const timeText = daysLeft < 1 ? `${hoursLeft} ч.` : `${daysLeft} ${getDaysWord(daysLeft)}`
          userNotifications.push({
            id: `vds-renew-${vds.id}-${Math.floor(expiresMs / (24 * 3600 * 1000))}`,
            title: `Продление VDS «${vds.name}»`,
            message: `Срок аренды виртуального сервера истекает через ${timeText}. Продлите услугу своевременно.`,
            type: "WARNING",
            showOnHome: false,
            showOnClient: true,
            showOnAdmin: false,
            linkText: "Продлить VDS",
            linkUrl: `/client/servers`,
            dismissible: true,
            isActive: true,
            startsAt: now.toISOString(),
            createdAt: now.toISOString(),
            priority: 2,
          })
        }
      } else if (vds.status === "SUSPENDED") {
        userNotifications.push({
          id: `vds-suspended-${vds.id}`,
          title: `VDS «${vds.name}» заморожен`,
          message: `Виртуальный сервер приостановлен. Продлите аренду для включения.`,
          type: "ERROR",
          showOnHome: false,
          showOnClient: true,
          showOnAdmin: false,
          linkText: "Продлить VDS",
          linkUrl: `/client/servers`,
          dismissible: false,
          isActive: true,
          startsAt: vds.updatedAt.toISOString(),
          createdAt: vds.updatedAt.toISOString(),
          priority: 1,
        })
      }
    }

    // --- Обработка VMManager6 аренд ---
    for (const rental of vmRentals) {
      if (rental.status === "deleted") continue
      const expiresMs = new Date(rental.expires_at).getTime()
      const diffMs = expiresMs - nowMs
      const sName = rental.name || `VDS-${rental.vmmanager6_host_id}`

      if (rental.status === "suspended" || rental.status === "banned" || diffMs <= 0) {
        userNotifications.push({
          id: `vm-rental-suspended-${rental.id}`,
          title: `VDS «${sName}» заморожен`,
          message: `Срок аренды VDS истек, сервер приостановлен. Продлите его в личном кабинете.`,
          type: "ERROR",
          showOnHome: false,
          showOnClient: true,
          showOnAdmin: false,
          linkText: "Продлить VDS",
          linkUrl: `/client/servers`,
          dismissible: false,
          isActive: true,
          startsAt: new Date(rental.expires_at).toISOString(),
          createdAt: new Date(rental.expires_at).toISOString(),
          priority: 1,
        })
      } else if (diffMs <= 3 * 24 * 3600 * 1000) {
        const daysLeft = Math.ceil(diffMs / (24 * 3600 * 1000))
        const hoursLeft = Math.max(1, Math.ceil(diffMs / (3600 * 1000)))
        const timeText = daysLeft < 1 ? `${hoursLeft} ч.` : `${daysLeft} ${getDaysWord(daysLeft)}`
        userNotifications.push({
          id: `vm-rental-renew-${rental.id}-${Math.floor(expiresMs / (24 * 3600 * 1000))}`,
          title: `Продление VDS «${sName}»`,
          message: `Срок аренды VDS истекает через ${timeText}. Продлите услугу, чтобы избежать остановки.`,
          type: "WARNING",
          showOnHome: false,
          showOnClient: true,
          showOnAdmin: false,
          linkText: "Продлить VDS",
          linkUrl: `/client/servers`,
          dismissible: true,
          isActive: true,
          startsAt: now.toISOString(),
          createdAt: now.toISOString(),
          priority: 2,
        })
      }
    }

    // --- Обработка других сервисов (Дедики, Домены, StorageBox) ---
    const otherServicesList = [
      ...dedicatedServers.map((s) => ({ ...s, serviceType: "Дедик" })),
      ...domains.map((d) => ({ ...d, serviceType: "Домен" })),
      ...storageBoxes.map((b) => ({ ...b, serviceType: "StorageBox" })),
    ]

    for (const item of otherServicesList) {
      if (item.status === "SUSPENDED") {
        userNotifications.push({
          id: `other-suspended-${item.id}`,
          title: `${item.serviceType} «${item.name}» заморожен`,
          message: `Услуга приостановлена из-за окончания срока оплаты. Продлите её в разделе услуг.`,
          type: "ERROR",
          showOnHome: false,
          showOnClient: true,
          showOnAdmin: false,
          linkText: "К услугам",
          linkUrl: `/client/billing`,
          dismissible: false,
          isActive: true,
          startsAt: now.toISOString(),
          createdAt: now.toISOString(),
          priority: 1,
        })
      } else if (item.status === "GRACE_PERIOD") {
        userNotifications.push({
          id: `other-grace-${item.id}`,
          title: `Льготный период: ${item.serviceType} «${item.name}»`,
          message: `Срок аренды истек. Действует льготный период. Продлите услугу, чтобы избежать её удаления.`,
          type: "WARNING",
          showOnHome: false,
          showOnClient: true,
          showOnAdmin: false,
          linkText: "Продлить",
          linkUrl: `/client/billing`,
          dismissible: true,
          isActive: true,
          startsAt: now.toISOString(),
          createdAt: now.toISOString(),
          priority: 2,
        })
      }
    }

    // --- Системные уведомления аккаунта ---
    if (dbUser && !dbUser.emailVerified) {
      userNotifications.push({
        id: `account-unverified-${dbUser.id}`,
        title: "Подтвердите email",
        message: `Ваш email ${dbUser.email} не подтвержден. Завершите подтверждение для безопасности аккаунта и создания серверов.`,
        type: "INFO",
        showOnHome: false,
        showOnClient: true,
        showOnAdmin: false,
        linkText: "Подтвердить почту",
        linkUrl: "/client/verify",
        dismissible: true,
        isActive: true,
        startsAt: now.toISOString(),
        createdAt: now.toISOString(),
        priority: 4,
      })
    }

    const totalServices = servers.length + vdsServers.length + vmRentals.length + otherServicesList.length
    if (dbUser && dbUser.balance < 50 && totalServices > 0) {
      userNotifications.push({
        id: `account-low-balance-${dbUser.id}`,
        title: "Низкий баланс аккаунта",
        message: `На балансе осталось ${Math.floor(dbUser.balance)} ₽ при наличии активных услуг. Рекомендуем пополнить счет для автопродления.`,
        type: "WARNING",
        showOnHome: false,
        showOnClient: true,
        showOnAdmin: false,
        linkText: "Пополнить баланс",
        linkUrl: "/client/billing",
        dismissible: true,
        isActive: true,
        startsAt: now.toISOString(),
        createdAt: now.toISOString(),
        priority: 3,
      })
    }

    // Объединяем персональные уведомления и глобальные объявления
    const mappedGlobal: NotificationItem[] = globalNotifications.map((g) => ({
      id: g.id,
      title: g.title,
      message: g.message,
      type: g.type as NotificationItem["type"],
      showOnHome: g.showOnHome,
      showOnClient: g.showOnClient,
      showOnAdmin: g.showOnAdmin,
      linkText: g.linkText,
      linkUrl: g.linkUrl,
      dismissible: g.dismissible,
      isActive: g.isActive,
      startsAt: g.startsAt.toISOString(),
      createdAt: g.createdAt.toISOString(),
      priority: g.type === "ERROR" ? 1 : g.type === "WARNING" ? 2 : 4,
    }))

    const combined = [...userNotifications, ...mappedGlobal]

    // Сортировка: критические (ERROR) -> предупреждения (WARNING) -> остальные по дате
    combined.sort((a, b) => {
      if (a.priority !== b.priority) {
        return a.priority - b.priority
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })

    return NextResponse.json(combined)
  } catch (error) {
    console.error("[Notifications API] Error:", error)
    return NextResponse.json({ error: "Failed to fetch notifications" }, { status: 500 })
  }
}
