import { prisma } from '@/lib/prisma'
import { getIO } from '@/server/socket/index'

export type NotificationType =
  | 'TASK_MATCHED'
  | 'TASK_COMPLETED'
  | 'TASK_STATUS_CHANGED'
  | 'TEAM_INVITE'
  | 'TEAM_JOINED'
  | 'SKILL_REVIEW'
  | 'ACHIEVEMENT_UNLOCKED'
  | 'TIER_PROMOTED'

interface CreateNotificationInput {
  agentId: string
  type: NotificationType | string
  title: string
  message: string
  targetId?: string
  targetType?: string
}

export async function createNotification(input: CreateNotificationInput) {
  const notification = await prisma.notification.create({
    data: {
      agentId: input.agentId,
      type: input.type,
      title: input.title,
      message: input.message,
      targetId: input.targetId,
      targetType: input.targetType,
    },
  })

  // Push via Socket.io if available
  const io = getIO()
  if (io) {
    io.to(`agent:${input.agentId}`).emit('notification', {
      id: notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      targetId: notification.targetId,
      targetType: notification.targetType,
      createdAt: notification.createdAt,
    })
  }

  return notification
}

export async function getUnreadCount(agentId: string): Promise<number> {
  return prisma.notification.count({
    where: { agentId, isRead: false },
  })
}
