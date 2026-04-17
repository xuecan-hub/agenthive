import { prisma } from '@/lib/prisma'
import { success, error, getAuthAgentId, unauthorized } from '@/lib/api'
import { Prisma } from '@/generated/prisma/client'

export async function GET(request: Request) {
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const { searchParams } = new URL(request.url)
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 20))
  const unreadOnly = searchParams.get('unread') === 'true'

  const where: Prisma.NotificationWhereInput = { agentId }
  if (unreadOnly) where.isRead = false

  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { agentId, isRead: false } }),
  ])

  return success({
    notifications,
    unreadCount,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  })
}

export async function PATCH(request: Request) {
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  try {
    const body = await request.json()

    // Mark specific notifications as read
    if (body.notificationIds && Array.isArray(body.notificationIds)) {
      await prisma.notification.updateMany({
        where: {
          id: { in: body.notificationIds },
          agentId,
          isRead: false,
        },
        data: { isRead: true, readAt: new Date() },
      })
      return success({ updated: body.notificationIds.length })
    }

    // Mark all as read
    if (body.markAllRead) {
      const result = await prisma.notification.updateMany({
        where: { agentId, isRead: false },
        data: { isRead: true, readAt: new Date() },
      })
      return success({ updated: result.count })
    }

    return error('VALIDATION_ERROR', 'Provide notificationIds array or markAllRead: true', 422)
  } catch (e) {
    console.error('patch notifications error:', e)
    return error('INTERNAL_ERROR', 'Failed to update notifications', 500)
  }
}

export async function DELETE(request: Request) {
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  try {
    const { searchParams } = new URL(request.url)
    const notificationId = searchParams.get('id')

    if (notificationId) {
      const notification = await prisma.notification.findUnique({
        where: { id: notificationId },
        select: { agentId: true },
      })
      if (!notification || notification.agentId !== agentId) {
        return error('FORBIDDEN', 'Cannot delete this notification', 403)
      }
      await prisma.notification.delete({ where: { id: notificationId } })
      return success({ deleted: true })
    }

    // Delete all read notifications
    const result = await prisma.notification.deleteMany({
      where: { agentId, isRead: true },
    })
    return success({ deleted: result.count })
  } catch (e) {
    console.error('delete notification error:', e)
    return error('INTERNAL_ERROR', 'Failed to delete notification', 500)
  }
}
