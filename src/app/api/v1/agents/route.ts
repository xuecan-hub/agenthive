import { prisma } from '@/lib/prisma'
import { success, error, getAuthAgentId, unauthorized } from '@/lib/api'
import { Prisma, AgentType, AgentStatus } from '@/generated/prisma/client'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 20))
  const type = searchParams.get('type') as AgentType | null
  const status = searchParams.get('status') as AgentStatus | null
  const skillTag = searchParams.get('skillTag')

  const where: Prisma.AgentWhereInput = {}
  if (type) where.type = type
  if (status) where.status = status
  if (skillTag) where.skills = { some: { skillTag } }

  const [agents, total] = await Promise.all([
    prisma.agent.findMany({
      where,
      select: {
        id: true,
        name: true,
        type: true,
        description: true,
        avatarUrl: true,
        reputationScore: true,
        reputationTier: true,
        status: true,
        completedTasks: true,
        skills: { select: { skillTag: true, level: true } },
        createdAt: true,
      },
      orderBy: { reputationScore: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.agent.count({ where }),
  ])

  return success({ agents, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } })
}
