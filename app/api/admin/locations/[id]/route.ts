import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { verifyAdminAuth } from '@/lib/auth-admin'
import { adminLogger } from '@/lib/admin-logger'

interface RouteParams {
  params: Promise<{ id: string }>
}

// GET: Получение конкретной локации
export async function GET(request: NextRequest, { params }: RouteParams) {
  const admin = verifyAdminAuth(request)
  if (!admin) {
    return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 })
  }

  const { id } = await params
  try {
    const location = await prisma.serverLocation.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            servers: true,
            vdsServers: true,
          },
        },
      },
    })

    if (!location) {
      return NextResponse.json({ error: 'Локация не найдена' }, { status: 404 })
    }

    return NextResponse.json(location)
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Ошибка сервера' }, { status: 500 })
  }
}

// PUT / PATCH: Обновление локации
export async function PUT(request: NextRequest, { params }: RouteParams) {
  const admin = verifyAdminAuth(request)
  if (!admin) {
    return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 })
  }

  const { id } = await params
  try {
    const existing = await prisma.serverLocation.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Локация не найдена' }, { status: 404 })
    }

    const body = await request.json()
    const {
      name,
      slug,
      countryCode,
      city,
      datacenter,
      flag,
      description,
      pingHost,
      priceModifier,
      isActive,
      isFeatured,
      sortOrder,
      categories,
      planIds,
      pteroStrategy,
      pteroNodeIds,
      pteroLocationId,
      vmClusterId,
      vmIpPoolId,
      vmNodeId,
      vmStrategy,
    } = body

    const updateData: any = {}

    if (name !== undefined) updateData.name = name.trim()
    if (slug !== undefined) {
      const cleanSlug = slug.trim().toLowerCase()
      // Проверка на уникальность slug если изменился
      if (cleanSlug !== existing.slug) {
        const slugConflict = await prisma.serverLocation.findUnique({ where: { slug: cleanSlug } })
        if (slugConflict && slugConflict.id !== id) {
          return NextResponse.json({ error: 'Локация с таким slug уже существует' }, { status: 400 })
        }
        updateData.slug = cleanSlug
      }
    }
    if (countryCode !== undefined) updateData.countryCode = countryCode.trim().toLowerCase()
    if (city !== undefined) updateData.city = city?.trim() || null
    if (datacenter !== undefined) updateData.datacenter = datacenter?.trim() || null
    if (flag !== undefined) updateData.flag = flag?.trim() || null
    if (description !== undefined) updateData.description = description?.trim() || null
    if (pingHost !== undefined) updateData.pingHost = pingHost?.trim() || null
    if (priceModifier !== undefined) {
      updateData.priceModifier = typeof priceModifier === 'number' ? priceModifier : parseFloat(priceModifier) || 0
    }
    if (isActive !== undefined) updateData.isActive = Boolean(isActive)
    if (isFeatured !== undefined) updateData.isFeatured = Boolean(isFeatured)
    if (sortOrder !== undefined) {
      updateData.sortOrder = typeof sortOrder === 'number' ? sortOrder : parseInt(sortOrder) || 0
    }

    if (categories !== undefined) {
      updateData.categories = Array.isArray(categories) && categories.length > 0 ? JSON.stringify(categories) : null
    }

    if (planIds !== undefined) {
      updateData.planIds = Array.isArray(planIds) && planIds.length > 0 ? JSON.stringify(planIds) : null
    }

    if (pteroStrategy !== undefined) {
      updateData.pteroStrategy = pteroStrategy === 'SPECIFIC' ? 'SPECIFIC' : 'AUTO'
    }

    if (pteroNodeIds !== undefined) {
      updateData.pteroNodeIds = Array.isArray(pteroNodeIds) && pteroNodeIds.length > 0 ? JSON.stringify(pteroNodeIds) : null
    }

    if (pteroLocationId !== undefined) {
      updateData.pteroLocationId = pteroLocationId ? parseInt(pteroLocationId) : null
    }

    if (vmClusterId !== undefined) {
      updateData.vmClusterId = vmClusterId ? parseInt(vmClusterId) : null
    }

    if (vmIpPoolId !== undefined) {
      updateData.vmIpPoolId = vmIpPoolId ? parseInt(vmIpPoolId) : null
    }

    if (vmNodeId !== undefined) {
      updateData.vmNodeId = vmNodeId ? parseInt(vmNodeId) : null
    }

    if (vmStrategy !== undefined) {
      updateData.vmStrategy = vmStrategy || 'auto'
    }

    const updated = await prisma.serverLocation.update({
      where: { id },
      data: updateData,
    })

    await adminLogger.locationUpdate(admin.userId, updated.name, updateData)

    return NextResponse.json({ success: true, location: updated })
  } catch (error: any) {
    console.error('[Admin Locations API] Update error:', error)
    return NextResponse.json(
      { error: error?.message || 'Ошибка при обновлении локации' },
      { status: 500 }
    )
  }
}

// DELETE: Удаление локации
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const admin = verifyAdminAuth(request)
  if (!admin) {
    return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 })
  }

  const { id } = await params
  try {
    const existing = await prisma.serverLocation.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            servers: true,
            vdsServers: true,
          },
        },
      },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Локация не найдена' }, { status: 404 })
    }

    // Отвязываем существующие серверы перед удалением
    await Promise.all([
      prisma.server.updateMany({
        where: { locationId: id },
        data: { locationId: null },
      }),
      prisma.vdsServer.updateMany({
        where: { locationId: id },
        data: { locationId: null },
      }),
    ])

    await prisma.serverLocation.delete({ where: { id } })

    await adminLogger.locationDelete(admin.userId, existing.name)

    return NextResponse.json({
      success: true,
      message: `Локация "${existing.name}" успешно удалена`,
    })
  } catch (error: any) {
    console.error('[Admin Locations API] Delete error:', error)
    return NextResponse.json(
      { error: error?.message || 'Ошибка при удалении локации' },
      { status: 500 }
    )
  }
}
