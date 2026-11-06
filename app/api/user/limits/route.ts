import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { getUserLimitsSummary } from '@/lib/limits'

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const summary = await getUserLimitsSummary(user.id)
    return NextResponse.json(summary)
  } catch (error) {
    return NextResponse.json({ error: 'Не авторизован' }, { status: 401 })
  }
}
