import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const DEFAULT_IMAGES = {
  background: '/new.jpg',
  characters: '/rig123.png',
  charactersEnabled: true,
  statsEnabled: true,
}

export async function GET() {
  try {
    const settings = await prisma.adminSettings.findMany({
      where: {
        key: {
          in: [
            'heroBackgroundImage',
            'heroCharactersImage',
            'heroCharactersEnabled',
            'heroStatsEnabled',
          ],
        },
      },
      select: { key: true, value: true },
    })

    const values = new Map(settings.map((item) => [item.key, item.value]))
    const enabledRaw = values.get('heroCharactersEnabled')
    const statsEnabledRaw = values.get('heroStatsEnabled')

    return NextResponse.json(
      {
        background: values.get('heroBackgroundImage') || DEFAULT_IMAGES.background,
        characters: values.get('heroCharactersImage') || DEFAULT_IMAGES.characters,
        charactersEnabled: enabledRaw === undefined ? DEFAULT_IMAGES.charactersEnabled : enabledRaw === 'true',
        statsEnabled: statsEnabledRaw === undefined ? DEFAULT_IMAGES.statsEnabled : statsEnabledRaw === 'true',
      },
      {
        headers: { 'Cache-Control': 'no-store, max-age=0' },
      },
    )
  } catch (error) {
    console.error('[Hero settings] load error:', error)
    return NextResponse.json(DEFAULT_IMAGES, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    })
  }
}
