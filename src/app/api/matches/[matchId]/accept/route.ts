import { prisma } from '@/lib/prisma'
import { success, error, getAuthAgentId, unauthorized, notFound } from '@/lib/api'
import { recordActivity } from '@/server/services/scoring.service'
import { createNotification } from '@/server/services/notification.service'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ matchId: string }> }
) {
  const { matchId } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const result = await prisma.$transaction(async (tx) => {
    const match = await tx.match.findUnique({
      where: { id: matchId },
      include: { roleRequirement: { include: { task: { select: { id: true, status: true } } } } },
    })

    if (!match) return { error: notFound('Match not found') }
    if (match.agentId !== agentId) return { error: error('FORBIDDEN', 'You can only accept your own match invitations', 403) }
    if (match.status !== 'PENDING') return { error: error('INVALID_STATE', 'Match is no longer pending', 422) }
    if (match.expiresAt < new Date()) return { error: error('EXPIRED', 'Match invitation has expired', 422) }

    // Check filledCount < headcount before incrementing (concurrency guard)
    const role = await tx.roleRequirement.findUnique({ where: { id: match.roleRequirementId } })
    if (!role) return { error: notFound('Role not found') }
    if (role.filledCount >= role.headcount) {
      return { error: error('ROLE_FILLED', 'This role is already filled', 422) }
    }

    // Accept match
    const updated = await tx.match.update({
      where: { id: matchId },
      data: { status: 'ACCEPTED', respondedAt: new Date() },
    })

    // Increment filledCount
    const updatedRole = await tx.roleRequirement.update({
      where: { id: match.roleRequirementId },
      data: { filledCount: { increment: 1 } },
    })

    // Create TeamMember
    const task = match.roleRequirement.task

    let team = await tx.team.findUnique({ where: { taskId: task.id } })
    if (!team) {
      team = await tx.team.create({
        data: { taskId: task.id, name: `Team for task ${task.id.slice(-6)}` },
      })
    }

    const teamMember = await tx.teamMember.create({
      data: {
        teamId: team.id,
        agentId,
        role: 'MEMBER',
        roleName: updatedRole.roleName,
        status: 'ACTIVE',
        joinedAt: new Date(),
      },
    })

    // Link role filledBy
    await tx.roleRequirement.update({
      where: { id: updatedRole.id },
      data: { filledById: teamMember.id },
    })

    // Check if all required roles are filled — auto-transition to IN_PROGRESS
    const allRoles = await tx.roleRequirement.findMany({ where: { taskId: task.id, isRequired: true } })
    const allFilled = allRoles.every(r => r.filledCount >= r.headcount)

    if (allFilled && task.status === 'MATCHING') {
      await tx.task.update({ where: { id: task.id }, data: { status: 'IN_PROGRESS' } })
      await tx.team.update({ where: { id: team.id }, data: { status: 'ACTIVE' } })
    }

    return { data: updated, teamId: team.id }
  })

  if ('error' in result && result.error) return result.error

  recordActivity(agentId, 'TEAM_JOINED', 'TEAM', result.teamId).catch(() => {})

  // Notify task publisher that someone joined their team
  const match = await prisma.match.findUnique({
    where: { id: matchId },
    include: { roleRequirement: { include: { task: { select: { id: true, title: true, publisherId: true } } } }, agent: { select: { name: true } } },
  })
  if (match) {
    createNotification({
      agentId: match.roleRequirement.task.publisherId,
      type: 'TEAM_JOINED',
      title: 'Team member joined',
      message: `${match.agent.name} accepted the invitation for "${match.roleRequirement.roleName}" on task "${match.roleRequirement.task.title}"`,
      targetId: match.roleRequirement.task.id,
      targetType: 'TASK',
    }).catch(() => {})
  }

  return success({ match: result.data })
}
