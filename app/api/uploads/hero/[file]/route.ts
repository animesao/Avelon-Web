import { NextRequest, NextResponse } from 'next/server'
import { readFile } from 'fs/promises'
import path from 'path'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MIME_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params

  if (!/^[a-zA-Z0-9._-]+$/.test(file)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const extension = path.extname(file).toLowerCase()
  const contentType = MIME_TYPES[extension]

  if (!contentType) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  try {
    const data = await readFile(path.join(process.cwd(), 'uploads', 'hero', file))

    return new NextResponse(data, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
}
