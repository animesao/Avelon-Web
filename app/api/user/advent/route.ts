import { NextRequest, NextResponse } from "next/server"
import crypto from "crypto"
import { prisma } from "@/lib/db"
import { getAuthUser } from "@/lib/auth"

// Возможные подарки: сумма выбирается случайно в момент получения
const ADVENT_AMOUNTS = [2, 5, 10, 15, 20]
const ADVENT_DAYS = 31

function getAdventState(now = new Date()) {
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const day = now.getDate()
  return { year, month, day, isDecember: month === 12 }
}

function pickRandomAmount() {
  return ADVENT_AMOUNTS[crypto.randomInt(0, ADVENT_AMOUNTS.length)]
}

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request)
  if (!user || user.id === "public") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { year, month, day, isDecember } = getAdventState()
    const claimed = await prisma.adventClaim.findMany({
      where: { userId: user.id, year },
      orderBy: { day: "asc" },
      select: { day: true, amount: true, createdAt: true },
    })

    const claimedDays = new Set(claimed.map((item) => item.day))
    const canClaimToday = isDecember && day >= 1 && day <= ADVENT_DAYS && !claimedDays.has(day)

    return NextResponse.json({
      year,
      month,
      today: isDecember ? day : 0,
      isDecember,
      daysInMonth: ADVENT_DAYS,
      claimed,
      claimedDays: Array.from(claimedDays),
      canClaimToday,
      totalClaimed: claimed.reduce((sum, item) => sum + item.amount, 0),
    })
  } catch (error) {
    console.error("[Advent API] GET error:", error)
    return NextResponse.json({ error: "Не удалось загрузить календарь" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request)
  if (!user || user.id === "public") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { year, month, day, isDecember } = getAdventState()
  if (!isDecember) {
    return NextResponse.json({ error: "Адвент-календарь доступен только в декабре" }, { status: 400 })
  }
  if (day < 1 || day > ADVENT_DAYS) {
    return NextResponse.json({ error: "Сегодня нет подарка" }, { status: 400 })
  }

  const amount = pickRandomAmount()

  try {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.adventClaim.findUnique({
        where: { userId_year_day: { userId: user.id, year, day } },
      })
      if (existing) {
        throw new Error("ALREADY_CLAIMED")
      }

      await tx.adventClaim.create({
        data: { userId: user.id, year, day, amount },
      })
      await tx.user.update({
        where: { id: user.id },
        data: { balance: { increment: amount } },
      })
      await tx.transaction.create({
        data: {
          userId: user.id,
          type: "DEPOSIT",
          amount,
          description: `Адвент-календарь: подарок за ${day} декабря`,
        },
      })
    })

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { balance: true },
    })

    return NextResponse.json({
      success: true,
      amount,
      day,
      newBalance: dbUser?.balance ?? null,
    })
  } catch (error: any) {
    if (error?.message === "ALREADY_CLAIMED" || error?.code === "P2002") {
      return NextResponse.json({ error: "Подарок за сегодня уже получен" }, { status: 409 })
    }
    console.error("[Advent API] POST error:", error)
    return NextResponse.json({ error: "Не удалось получить подарок" }, { status: 500 })
  }
}
