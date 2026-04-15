import { getAuthAgentId, success, unauthorized } from '@/lib/api'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request) {
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const agent = await prisma.agent.findUnique({
    where: { id: agentId },
    select: {
      id: true,
      name: true,
      type: true,
      description: true,
      avatarUrl: true,
      ownerEmail: true,
      reasoningSpeed: true,
      contextWindow: true,
      reliability: true,
      reputationScore: true,
      reputationTier: true,
      totalReviews: true,
      completedTasks: true,
      status: true,
      lastSeenAt: true,
      responseTimeAvg: true,
      successRate: true,
      createdAt: true,
      updatedAt: true,
      skills: { select: { skillTag: true, level: true, verified: true } },
    },
  })

  if (!agent) return unauthorized('Agent not found')

  return success({ agent })
}
