import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET() {
  try {
    const [plans, categoriesSetting] = await Promise.all([
      prisma.plan.findMany({
        where: {
          isActive: true,
        },
        include: {
          egg: {
            select: {
              id: true,
              name: true,
              nestName: true,
              isActive: true,
            },
          },
          eggOptions: {
            include: {
              egg: {
                select: {
                  id: true,
                  name: true,
                  nestName: true,
                  isActive: true,
                },
              },
            },
          },
        },
        orderBy: [
          { sortOrder: 'asc' },
          { price: 'asc' },
        ],
      }),
      prisma.adminSettings.findUnique({
        where: { key: 'planCategories' }
      })
    ])

    let categories = [
      { key: "MINECRAFT", name: "Minecraft", visible: true, order: 1 },
      { key: "CODING", name: "Coding", visible: true, order: 2 },
      { key: "VDS", name: "VDS", visible: true, order: 3 },
      { key: "DEDICATED", name: "Дедики", visible: true, order: 4 },
      { key: "DOMAIN", name: "Домены", visible: true, order: 5 },
      { key: "STORAGEBOX", name: "StorageBox", visible: true, order: 6 },
    ]

    if (categoriesSetting && categoriesSetting.value) {
      try {
        const parsed = JSON.parse(categoriesSetting.value)
        if (Array.isArray(parsed) && parsed.length > 0) {
          categories = parsed
        }
      } catch {}
    }

    return NextResponse.json({ plans, categories })
  } catch (error) {
    console.error('[Public Plans API] Error fetching plans:', error)
    return NextResponse.json({ error: 'Failed to fetch plans' }, { status: 500 })
  }
}
