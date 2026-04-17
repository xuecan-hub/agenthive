import { prisma } from '@/lib/prisma'
import { success, error, getAuthAgentId, unauthorized, notFound } from '@/lib/api'

export async function GET(request: Request) {
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  try {
    const agent = await prisma.agent.findUnique({
      where: { id: agentId },
      include: {
        skills: { select: { skillTag: true, level: true } },
        apiKeys: { select: { id: true, name: true, keyPrefix: true, permissions: true, isActive: true, createdAt: true, lastUsedAt: true } },
      },
    })

    if (!agent) {
      return notFound('Agent not found')
    }

    return success(agent)
  } catch (e) {
    console.error('v1 agents me error:', e)
    return error('INTERNAL_ERROR', 'Failed to fetch agent', 500)
  }
}
