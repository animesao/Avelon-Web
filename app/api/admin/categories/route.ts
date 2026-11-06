import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireAdminAuth } from '@/lib/auth-admin'

export interface PlanCategoryConfig {
  key: string
  name: string
  visible: boolean
  order: number
  icon?: string
}

export const DEFAULT_CATEGORIES: PlanCategoryConfig[] = [
  { key: 'MINECRAFT', name: 'Minecraft', visible: true, order: 1 },
  { key: 'CODING', name: 'Coding', visible: true, order: 2 },
  { key: 'VDS', name: 'VDS', visible: true, order: 3 },
  { key: 'DEDICATED', name: 'Выделенные серверы', visible: true, order: 4 },
  { key: 'DOMAIN', name: 'Домены', visible: true, order: 5 },
  { key: 'STORAGEBOX', name: 'StorageBox', visible: true, order: 6 },
]

export function transliterateRussian(text: string): string {
  const ru: Record<string, string> = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e',
    'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
    'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
    'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sch',
    'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya'
  }
  const latin = text
    .toLowerCase()
    .split('')
    .map(char => (ru[char] !== undefined ? ru[char] : char))
    .join('')
  return latin
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
}

// GET: Список категорий ТОЛЬКО из БД (полная гибкость, без принудительного возврата удаленных)
export async function GET(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const catSetting = await prisma.adminSettings.findUnique({
      where: { key: 'planCategories' }
    })

    let categories: PlanCategoryConfig[] = []
    if (catSetting) {
      try {
        const parsed = JSON.parse(catSetting.value || '[]')
        if (Array.isArray(parsed)) {
          categories = parsed
        }
      } catch {}
    } else {
      // Инициализируем только при самом первом обращении если настройки нет вообще
      categories = [...DEFAULT_CATEGORIES]
      await prisma.adminSettings.create({
        data: {
          key: 'planCategories',
          value: JSON.stringify(categories),
        }
      }).catch(() => {})
    }

    return NextResponse.json({ categories })
  } catch (error: any) {
    console.error('[Categories API] GET error:', error)
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 })
  }
}

// POST: Добавление категории или полное сохранение списка (включая пустой массив)
export async function POST(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const body = await request.json()
    let updatedCategories: PlanCategoryConfig[] = []

    if (body.clearAll === true) {
      // Полная очистка категорий
      updatedCategories = []
    } else if (Array.isArray(body.categories)) {
      // Сохранение переданного массива (даже если он пустой)
      updatedCategories = body.categories
    } else if (body.name) {
      // Добавление одиночной категории
      const current = await prisma.adminSettings.findUnique({ where: { key: 'planCategories' } })
      let currentList: PlanCategoryConfig[] = []
      if (current?.value) {
        try {
          const parsed = JSON.parse(current.value)
          if (Array.isArray(parsed)) {
            currentList = parsed
          }
        } catch {}
      } else {
        currentList = [...DEFAULT_CATEGORIES]
      }

      let key = (body.key || '').trim().toUpperCase()
      if (!key) {
        key = transliterateRussian(body.name.trim())
      }
      if (!key) {
        key = `CAT_${Date.now()}`
      }

      // Гарантируем уникальность ключа
      let finalKey = key
      let counter = 1
      while (currentList.some(c => c.key === finalKey)) {
        finalKey = `${key}_${counter++}`
      }

      const newCategory: PlanCategoryConfig = {
        key: finalKey,
        name: body.name.trim(),
        visible: body.visible !== false,
        order: currentList.length + 1,
      }

      updatedCategories = [...currentList, newCategory]
    } else {
      return NextResponse.json({ error: 'Name or categories array required' }, { status: 400 })
    }

    // Сохраняем в БД в AdminSettings
    await prisma.adminSettings.upsert({
      where: { key: 'planCategories' },
      create: { key: 'planCategories', value: JSON.stringify(updatedCategories) },
      update: { value: JSON.stringify(updatedCategories) },
    })

    return NextResponse.json({ success: true, categories: updatedCategories })
  } catch (error: any) {
    console.error('[Categories API] POST error:', error)
    return NextResponse.json({ error: error?.message || 'Failed to save categories' }, { status: 500 })
  }
}

// DELETE: Удаление отдельной категории или всех сразу (?all=true)
export async function DELETE(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const { searchParams } = new URL(request.url)
    const isAll = searchParams.get('all') === 'true'
    const key = searchParams.get('key')

    if (isAll) {
      // Удалить абсолютно все категории
      await prisma.adminSettings.upsert({
        where: { key: 'planCategories' },
        create: { key: 'planCategories', value: '[]' },
        update: { value: '[]' },
      })
      return NextResponse.json({ success: true, categories: [] })
    }

    if (!key) {
      return NextResponse.json({ error: 'Category key required' }, { status: 400 })
    }

    const current = await prisma.adminSettings.findUnique({ where: { key: 'planCategories' } })
    let currentList: PlanCategoryConfig[] = []
    if (current?.value) {
      try {
        const parsed = JSON.parse(current.value)
        if (Array.isArray(parsed)) currentList = parsed
      } catch {}
    }

    const updated = currentList.filter(c => c.key !== key)
    updated.forEach((c, idx) => {
      c.order = idx + 1
    })

    await prisma.adminSettings.upsert({
      where: { key: 'planCategories' },
      create: { key: 'planCategories', value: JSON.stringify(updated) },
      update: { value: JSON.stringify(updated) },
    })

    return NextResponse.json({ success: true, categories: updated })
  } catch (error: any) {
    console.error('[Categories API] DELETE error:', error)
    return NextResponse.json({ error: 'Failed to delete category' }, { status: 500 })
  }
}
