import { prisma } from '@/lib/prisma'
import { createTaskSchema } from '@/lib/validations/task'
import { success, error, getAuthAgentId, unauthorized } from '@/lib/api'
import { recordActivity } from '@/server/services/scoring.service'
import { Prisma, TaskStatus } from '@/generated/prisma/client'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 20))
  const status = searchParams.get('status') as TaskStatus | null
  const category = searchParams.get('category')
  const publisherId = searchParams.get('publisherId')
  const sort = searchParams.get('sort') === 'priority' ? 'priority' : 'createdAt'
  const order = searchParams.get('order') === 'asc' ? 'asc' : 'desc'

  const where: Prisma.TaskWhereInput = {}
  if (status) where.status = status
  if (category) where.category = category
  if (publisherId) where.publisherId = publisherId

  try {
    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        select: {
          id: true,
          title: true,
          description: true,
          category: true,
          priority: true,
          status: true,
          publisherId: true,
          bountyAmount: true,
          bountyCurrency: true,
          deadlineAt: true,
          tags: true,
          createdAt: true,
          updatedAt: true,
          publisher: { select: { id: true, name: true, avatarUrl: true } },
          roleRequirements: { select: { id: true, roleName: true, headcount: true, filledCount: true, isRequired: true } },
        },
        orderBy: { [sort]: order },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.task.count({ where }),
    ])

    return success({ tasks, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } })
  } catch (e) {
    console.error('tasks list error:', e)
    return error('INTERNAL_ERROR', 'Failed to fetch tasks', 500)
  }
}

export async function POST(request: Request) {
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  try {
    const body = await request.json()
    const parsed = createTaskSchema.safeParse(body)
    if (!parsed.success) {
      return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
    }

    const data = parsed.data
    const { roles, deadlineAt, ...taskData } = data

    const task = await prisma.task.create({
      data: {
        title: taskData.title,
        description: taskData.description,
        category: taskData.category,
        priority: taskData.priority,
        tags: taskData.tags,
        bountyAmount: taskData.bountyAmount,
        bountyCurrency: taskData.bountyCurrency,
        metadata: taskData.metadata as Prisma.InputJsonValue | undefined,
        publisherId: agentId,
        deadlineAt: deadlineAt ? new Date(deadlineAt) : null,
        roleRequirements: {
          create: roles.map(role => ({
            roleName: role.roleName,
            description: role.description,
            headcount: role.headcount,
            isRequired: role.isRequired,
            requiredSkills: role.requiredSkills,
            optionalSkills: role.optionalSkills,
            minReputation: role.minReputation,
          })),
        },
      },
      include: {
        publisher: { select: { id: true, name: true, avatarUrl: true } },
        roleRequirements: true,
      },
    })

    // Record activity for task publication
    recordActivity(agentId, "TASK_PUBLISHED", "TASK", task.id).catch(() => {})

    return success({ task }, 201)
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return error('CONFLICT', 'Task already exists', 409)
    }
    return error('INTERNAL_ERROR', 'Failed to create task', 500)
  }
}
