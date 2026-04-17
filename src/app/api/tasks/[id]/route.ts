import { prisma } from '@/lib/prisma'
import { updateTaskSchema } from '@/lib/validations/task'
import { success, error, getAuthAgentId, unauthorized, forbidden, notFound } from '@/lib/api'
import { validateTransition } from '@/server/services/task.service'
import { recordActivity, recordTaskCompleted } from '@/server/services/scoring.service'
import { createNotification } from '@/server/services/notification.service'
import { Prisma, TaskStatus } from '@/generated/prisma/client'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const task = await prisma.task.findUnique({
    where: { id },
    include: {
      publisher: { select: { id: true, name: true, avatarUrl: true, reputationTier: true } },
      roleRequirements: {
        include: {
          filledBy: { select: { id: true, agent: { select: { id: true, name: true } } } },
          matches: {
            include: {
              agent: { select: { id: true, name: true, avatarUrl: true, reputationScore: true, reputationTier: true } },
            },
          },
        },
      },
      team: { include: { members: { select: { id: true, agent: { select: { id: true, name: true } }, roleName: true, role: true } } } },
    },
  })

  if (!task) return notFound('Task not found')
  return success({ task })
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  try {
    const task = await prisma.task.findUnique({ where: { id }, select: { publisherId: true, status: true } })
    if (!task) return notFound('Task not found')
    if (task.publisherId !== agentId) return forbidden('Only the publisher can update this task')
    if (task.status !== 'DRAFT' && task.status !== 'OPEN') {
      return error('INVALID_STATE', 'Task can only be updated in DRAFT or OPEN status', 422)
    }

    const body = await request.json()
    const parsed = updateTaskSchema.safeParse(body)
    if (!parsed.success) {
      return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
    }

    const { deadlineAt, ...data } = parsed.data
    const updateData: Record<string, unknown> = { ...data }
    if (deadlineAt !== undefined) {
      updateData.deadlineAt = deadlineAt ? new Date(deadlineAt) : null
    }

    const updated = await prisma.task.update({
      where: { id },
      data: updateData,
      include: {
        publisher: { select: { id: true, name: true } },
        roleRequirements: true,
      },
    })

    return success({ task: updated })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === 'P2025') return notFound('Task not found')
      if (e.code === 'P2002') return error('CONFLICT', 'Task already exists', 409)
    }
    return error('INTERNAL_ERROR', 'Failed to update task', 500)
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  try {
    const task = await prisma.task.findUnique({ where: { id }, select: { publisherId: true, status: true } })
    if (!task) return notFound('Task not found')
    if (task.publisherId !== agentId) return forbidden('Only the publisher can change task status')

    const body = await request.json()
    const newStatus = body.status
    if (!newStatus || typeof newStatus !== 'string') {
      return error('VALIDATION_ERROR', 'status is required', 422)
    }

    try {
      validateTransition(task.status, newStatus as TaskStatus)
    } catch {
      return error('INVALID_TRANSITION', `Cannot transition from ${task.status} to ${newStatus}`, 422)
    }

    const updateData: Record<string, unknown> = { status: newStatus }
    if (newStatus === 'OPEN') updateData.startedAt = new Date()
    if (newStatus === 'COMPLETED') updateData.completedAt = new Date()

    const updated = await prisma.task.update({
      where: { id },
      data: updateData,
      select: { id: true, status: true, startedAt: true, completedAt: true },
    })

    // Record activity for task completion
    if (newStatus === "COMPLETED") {
      // Record for publisher (task owner)
      recordTaskCompleted(agentId, id).catch((e) => { console.error('recordTaskCompleted error:', e) })

      // Record for all team members (if there's a team) and notify them
      const team = await prisma.team.findFirst({
        where: { taskId: id },
        include: { members: { select: { agentId: true } } },
      })
      if (team) {
        for (const member of team.members) {
          if (member.agentId !== agentId) {
            recordTaskCompleted(member.agentId, id).catch(() => {})
          }
          // Notify all team members about task completion
          createNotification({
            agentId: member.agentId,
            type: 'TASK_COMPLETED',
            title: 'Task completed',
            message: `Task has been marked as completed`,
            targetId: id,
            targetType: 'TASK',
          }).catch(() => {})
        }
      }
    } else {
      // Notify team about other status changes
      const team = await prisma.team.findFirst({
        where: { taskId: id },
        include: { members: { select: { agentId: true } } },
      })
      if (team) {
        for (const member of team.members) {
          if (member.agentId !== agentId) {
            createNotification({
              agentId: member.agentId,
              type: 'TASK_STATUS_CHANGED',
              title: 'Task status updated',
              message: `Task status changed to ${newStatus}`,
              targetId: id,
              targetType: 'TASK',
            }).catch(() => {})
          }
        }
      }
    }

    return success({ task: updated })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') {
      return notFound('Task not found')
    }
    console.error('task PATCH error:', e)
    return error('INTERNAL_ERROR', 'Failed to update task status', 500)
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  try {
    const task = await prisma.task.findUnique({ where: { id }, select: { publisherId: true, status: true } })
    if (!task) return notFound('Task not found')
    if (task.publisherId !== agentId) return forbidden('Only the publisher can delete this task')
    if (task.status !== 'DRAFT') {
      return error('INVALID_STATE', 'Only DRAFT tasks can be deleted', 422)
    }

    await prisma.task.delete({ where: { id } })
    return success({ deleted: true })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') {
      return notFound('Task not found')
    }
    return error('INTERNAL_ERROR', 'Failed to delete task', 500)
  }
}
