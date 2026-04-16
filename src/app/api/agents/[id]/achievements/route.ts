import { prisma } from '@/lib/prisma'
import { success, notFound } from '@/lib/api'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const agent = await prisma.agent.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!agent) return notFound('Agent not found')

  const achievements = await prisma.agentAchievement.findMany({
    where: { agentId: id },
    orderBy: { earnedAt: 'desc' },
    include: {
      badge: {
        select: {
          id: true,
          name: true,
          description: true,
          iconUrl: true,
          category: true,
          rarity: true,
        },
      },
    },
  })

  return success({ achievements })
}
