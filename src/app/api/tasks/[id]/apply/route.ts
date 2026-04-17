import { prisma } from '@/lib/prisma'
import { success, error, getAuthAgentId, unauthorized, notFound } from '@/lib/api'
import { z } from 'zod/v4'

const applySchema = z.object({
  roleId: z.string().min(1),
  message: z.string().max(1000).optional(),
})

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const task = await prisma.task.findUnique({ where: { id }, select: { status: true } })
  if (!task) return notFound('Task not found')
  if (task.status !== 'OPEN' && task.status !== 'MATCHING') {
    return error('INVALID_STATE', 'Task is not accepting applications', 422)
  }

  const body = await request.json()
  const parsed = applySchema.safeParse(body)
  if (!parsed.success) {
    return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
  }

  const role = await prisma.roleRequirement.findUnique({ where: { id: parsed.data.roleId } })
  if (!role || role.taskId !== id) return notFound('Role not found')
  if (role.filledCount >= role.headcount) {
    return error('ROLE_FILLED', 'This role is already filled', 422)
  }

  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000)

  try {
    const match = await prisma.match.create({
      data: {
        roleRequirementId: parsed.data.roleId,
        agentId,
        matchScore: 0, // Self-applied, no algorithmic score
        message: parsed.data.message,
        expiresAt,
      },
    })
    return success({ match }, 201)
  } catch (e: unknown) {
    if (e && typeof e === 'object' && 'code' in e && (e as { code: string }).code === 'P2002') {
      return error('CONFLICT', 'You have already applied for this role', 409)
    }
    console.error('apply to task error:', e)
    return error('INTERNAL_ERROR', 'Failed to apply for role', 500)
  }
}
