import { NextRequest, NextResponse } from 'next/server'
import { mkdir, unlink, writeFile } from 'fs/promises'
import path from 'path'
import crypto from 'crypto'
import { prisma } from '@/lib/db'
import { requireAdminAuth } from '@/lib/auth-admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const SLOT_KEYS = {
  background: 'heroBackgroundImage',
  characters: 'heroCharactersImage',
} as const

type HeroSlot = keyof typeof SLOT_KEYS

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
}

const MAX_FILE_SIZE = 15 * 1024 * 1024

function isHeroSlot(value: string): value is HeroSlot {
  return value === 'background' || value === 'characters'
}

function getUploadsDir() {
  return path.join(process.cwd(), 'uploads', 'hero')
}

export async function POST(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const formData = await request.formData()
    const slot = String(formData.get('slot') || '')
    const file = formData.get('file')

    if (!isHeroSlot(slot)) {
      return NextResponse.json({ error: 'Неверный слот изображения' }, { status: 400 })
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Файл не передан' }, { status: 400 })
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'Файл больше 15 МБ' }, { status: 400 })
    }

    const extension = MIME_EXTENSIONS[file.type]
    if (!extension) {
      return NextResponse.json(
        { error: 'Поддерживаются изображения PNG, JPG, WEBP, AVIF или GIF' },
        { status: 400 },
      )
    }

    const uploadsDir = getUploadsDir()
    await mkdir(uploadsDir, { recursive: true })

    const filename = `${slot}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${extension}`
    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(path.join(uploadsDir, filename), buffer)

    const url = `/api/uploads/hero/${filename}`
    const key = SLOT_KEYS[slot]

    const previous = await prisma.adminSettings.findUnique({ where: { key } })

    await prisma.adminSettings.upsert({
      where: { key },
      create: { key, value: url },
      update: { value: url },
    })

    if (previous?.value?.startsWith('/api/uploads/hero/')) {
      const previousFile = path.basename(previous.value)
      try {
        await unlink(path.join(uploadsDir, previousFile))
      } catch {}
    }

    return NextResponse.json({ success: true, slot, url })
  } catch (error) {
    console.error('[Hero image] upload error:', error)
    return NextResponse.json({ error: 'Не удалось сохранить изображение' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const slot = request.nextUrl.searchParams.get('slot') || ''

    if (!isHeroSlot(slot)) {
      return NextResponse.json({ error: 'Неверный слот изображения' }, { status: 400 })
    }

    const key = SLOT_KEYS[slot]
    const previous = await prisma.adminSettings.findUnique({ where: { key } })

    if (previous) {
      await prisma.adminSettings.delete({ where: { key } }).catch(() => {})

      if (previous.value.startsWith('/api/uploads/hero/')) {
        try {
          await unlink(path.join(getUploadsDir(), path.basename(previous.value)))
        } catch {}
      }
    }

    return NextResponse.json({
      success: true,
      slot,
      url: slot === 'background' ? '/new.jpg' : '/rig123.png',
    })
  } catch (error) {
    console.error('[Hero image] reset error:', error)
    return NextResponse.json({ error: 'Не удалось сбросить изображение' }, { status: 500 })
  }
}
