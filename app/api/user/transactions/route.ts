import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getJwtSecret, isUserBanned } from "@/lib/auth"
import jwt from "jsonwebtoken"

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("auth-token")?.value
    
    if (!token) {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 })
    }

    let userId: string
    try {
      const decoded = jwt.verify(token, getJwtSecret()) as { userId: string }
      userId = decoded.userId
    } catch {
      return NextResponse.json({ error: "Не авторизован" }, { status: 401 })
    }

    if (await isUserBanned(userId)) {
      return NextResponse.json({ error: "Аккаунт заблокирован" }, { status: 403 })
    }

    const transactions = await prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    })

    return NextResponse.json(transactions)
  } catch (error) {
    console.error("Get transactions error:", error)
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 })
  }
}
