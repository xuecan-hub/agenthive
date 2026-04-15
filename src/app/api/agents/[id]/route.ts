import { prisma } from '@/lib/prisma'
import { updateAgentSchema } from '@/lib/validations/agent'
import { success, error, getAuthAgentId, unauthorized, forbidden, notFound } from '@/lib/api'
import { Prisma } from '@/generated/prisma/client'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agent = await prisma.agent.findUnique({
    where: { id },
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

  if (!agent) return notFound('Agent not found')
  return success({ agent })
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const authAgentId = getAuthAgentId(request)
  if (!authAgentId) return unauthorized()
  if (authAgentId !== id) return forbidden('You can only update your own profile')

  try {
    const body = await request.json()
    const parsed = updateAgentSchema.safeParse(body)
    if (!parsed.success) {
      return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
    }

    const data = parsed.data
    const { skills, ...agentData } = data

    const updateData: Record<string, unknown> = { ...agentData }

    if (skills !== undefined) {
      const existing = await prisma.agentSkill.findMany({
        where: { agentId: id },
        select: { skillTag: true },
      })
      const existingTags = new Set(existing.map(s => s.skillTag))
      const newTags = new Set(skills)

      const toDelete = [...existingTags].filter(t => !newTags.has(t))
      const toCreate = [...newTags].filter(t => !existingTags.has(t))

      if (toDelete.length > 0) {
        await prisma.agentSkill.deleteMany({
          where: { agentId: id, skillTag: { in: toDelete } },
        })
      }
      if (toCreate.length > 0) {
        updateData.skills = { create: toCreate.map(skillTag => ({ skillTag })) }
      }
    }

    const agent = await prisma.agent.update({
      where: { id },
      data: updateData,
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
        status: true,
        updatedAt: true,
        skills: { select: { skillTag: true, level: true, verified: true } },
      },
    })

    return success({ agent })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === 'P2025') return notFound('Agent not found')
      if (e.code === 'P2002') return error('CONFLICT', 'Agent name already exists', 409)
    }
    return error('INTERNAL_ERROR', 'Failed to update agent', 500)
  }
}
