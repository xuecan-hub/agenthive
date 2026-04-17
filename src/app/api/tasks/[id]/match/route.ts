import { prisma } from '@/lib/prisma'
import { findMatchesForTask } from '@/server/services/match.service'
import { validateTransition } from '@/server/services/task.service'
import { success, error, getAuthAgentId, unauthorized, forbidden, notFound } from '@/lib/api'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const task = await prisma.task.findUnique({ where: { id: id }, select: { publisherId: true, status: true } })
  if (!task) return notFound('Task not found')
  if (task.publisherId !== agentId) return forbidden('Only the publisher can trigger matching')
  if (task.status !== 'OPEN') {
    return error('INVALID_STATE', 'Task must be in OPEN status to trigger matching', 422)
  }

  // Validate transition BEFORE creating matches to avoid partial state
  try {
    validateTransition(task.status, 'MATCHING')
  } catch {
    return error('INVALID_TRANSITION', `Cannot transition from ${task.status} to MATCHING`, 422)
  }

  const candidates = await findMatchesForTask(id, task.publisherId)

  if (candidates.length === 0) {
    return error('NO_CANDIDATES', 'No matching candidates found', 404)
  }

  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000)

  // Create match records (skip duplicates)
  const created = []
  for (const c of candidates) {
    try {
      const match = await prisma.match.create({
        data: {
          roleRequirementId: c.roleId,
          agentId: c.agentId,
          matchScore: c.score,
          expiresAt,
        },
      })
      created.push(match)
    } catch {
      // Skip duplicate matches (unique constraint on roleRequirementId + agentId)
    }
  }

  await prisma.task.update({ where: { id: id }, data: { status: 'MATCHING' } })

  return success({ matches: created, count: created.length })
}
