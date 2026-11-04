import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { requireAdminAuth } from "@/lib/auth-admin"

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const { id } = await params
    const body = await request.json()

    const updated = await prisma.notification.update({
      where: { id },
      data: {
        ...(body.title !== undefined && { title: body.title.trim() }),
        ...(body.message !== undefined && { message: body.message.trim() }),
        ...(body.type !== undefined && { type: body.type }),
        ...(body.userId !== undefined && { userId: body.userId || null }),
        ...(body.showOnHome !== undefined && { showOnHome: Boolean(body.showOnHome) }),
        ...(body.showOnClient !== undefined && { showOnClient: Boolean(body.showOnClient) }),
        ...(body.showOnAdmin !== undefined && { showOnAdmin: Boolean(body.showOnAdmin) }),
        ...(body.linkText !== undefined && { linkText: body.linkText?.trim() || null }),
        ...(body.linkUrl !== undefined && { linkUrl: body.linkUrl?.trim() || null }),
        ...(body.dismissible !== undefined && { dismissible: Boolean(body.dismissible) }),
        ...(body.isActive !== undefined && { isActive: Boolean(body.isActive) }),
        ...(body.expiresAt !== undefined && {
          expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        }),
      },
      include: {
        user: {
          select: { id: true, email: true, name: true },
        },
      },
    })

    return NextResponse.json({ success: true, notification: updated })
  } catch (error) {
    console.error("[Admin Notifications Update] Error:", error)
    return NextResponse.json({ error: "Ошибка при обновлении уведомления" }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = requireAdminAuth(request)
  if (authError) return authError

  try {
    const { id } = await params
    await prisma.notification.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[Admin Notifications Delete] Error:", error)
    return NextResponse.json({ error: "Ошибка при удалении уведомления" }, { status: 500 })
  }
}
