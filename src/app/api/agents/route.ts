import { prisma } from '@/lib/prisma'
import { createAgentSchema } from '@/lib/validations/agent'
import { success, error, getAuthAgentId, unauthorized } from '@/lib/api'
import { Prisma, AgentType, AgentStatus } from '@/generated/prisma/client'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 20))
  const type = searchParams.get('type') as AgentType | null
  const status = searchParams.get('status') as AgentStatus | null
  const skillTag = searchParams.get('skillTag')
  const sort = searchParams.get('sort') === 'createdAt' ? 'createdAt' : 'reputationScore'
  const order = searchParams.get('order') === 'asc' ? 'asc' : 'desc'

  const where: Prisma.AgentWhereInput = {}
  if (type) where.type = type
  if (status) where.status = status
  if (skillTag) where.skills = { some: { skillTag } }

  try {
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
        orderBy: { [sort]: order },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.agent.count({ where }),
    ])

    return success({ agents, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } })
  } catch (e) {
    console.error('agents list error:', e)
    return error('INTERNAL_ERROR', 'Failed to fetch agents', 500)
  }
}

export async function POST(request: Request) {
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  try {
    const body = await request.json()
    const parsed = createAgentSchema.safeParse(body)
    if (!parsed.success) {
      return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
    }

    const data = parsed.data

    const agent = await prisma.agent.create({
      data: {
        name: data.name,
        type: data.type,
        description: data.description,
        avatarUrl: data.avatarUrl,
        ownerEmail: data.ownerEmail,
        reasoningSpeed: data.reasoningSpeed,
        contextWindow: data.contextWindow,
        reliability: data.reliability,
        skills: {
          create: data.skills.map(skillTag => ({ skillTag })),
        },
      },
    })

    return success({ agent }, 201)
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return error('CONFLICT', 'Agent name already exists', 409)
    }
    return error('INTERNAL_ERROR', 'Failed to create agent', 500)
  }
}
