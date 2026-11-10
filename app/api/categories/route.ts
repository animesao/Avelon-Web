import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

interface PlanCategoryConfig {
  key: string
  name: string
  visible: boolean
  order: number
  icon?: string
}

const DEFAULT_CATEGORIES: PlanCategoryConfig[] = [
  { key: 'MINECRAFT', name: 'Minecraft', visible: true, order: 1 },
  { key: 'CODING', name: 'Coding', visible: true, order: 2 },
  { key: 'VDS', name: 'VDS / VPS', visible: true, order: 3 },
  { key: 'DEDICATED', name: 'Выделенные серверы', visible: true, order: 4 },
  { key: 'DOMAIN', name: 'Домены', visible: true, order: 5 },
  { key: 'STORAGEBOX', name: 'StorageBox', visible: true, order: 6 },
]

export async function GET() {
  try {
    const catSetting = await prisma.adminSettings.findUnique({
      where: { key: 'planCategories' }
    })

    let categories: PlanCategoryConfig[] = []
    if (catSetting?.value) {
      try {
        const parsed = JSON.parse(catSetting.value)
        if (Array.isArray(parsed) && parsed.length > 0) {
          categories = parsed
        }
      } catch {}
    }

    if (categories.length === 0) {
      categories = [...DEFAULT_CATEGORIES]
    }

    // Фильтруем только видимые и сортируем по order
    const visibleCategories = categories
      .filter(c => c.visible !== false)
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))

    return NextResponse.json({ categories: visibleCategories })
  } catch (error) {
    console.error('[Categories API] GET error:', error)
    return NextResponse.json({ categories: DEFAULT_CATEGORIES })
  }
}
