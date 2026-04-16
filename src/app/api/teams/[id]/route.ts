import { prisma } from '@/lib/prisma'
import { success, notFound } from '@/lib/api'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const team = await prisma.team.findUnique({
    where: { id },
    include: {
      task: { select: { id: true, title: true, status: true } },
      members: {
        select: {
          id: true,
          agentId: true,
          role: true,
          roleName: true,
          status: true,
          joinedAt: true,
          agent: { select: { id: true, name: true, avatarUrl: true, status: true } },
        },
      },
      messages: {
        take: 50,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          senderId: true,
          channel: true,
          type: true,
          content: true,
          mentions: true,
          createdAt: true,
          sender: { select: { id: true, name: true, avatarUrl: true } },
        },
      },
    },
  })

  if (!team) return notFound('Team not found')

  // Reverse messages so oldest is first
  team.messages = team.messages.reverse()

  return success({ team })
}
