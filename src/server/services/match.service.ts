// TODO: Move to async job queue for production scalability
import { prisma } from '@/lib/prisma'

interface AgentWithSkills {
  id: string
  status: string
  reputationScore: number | { toNumber(): number }
  skills: { skillTag: string; level: number }[]
}

interface RoleToMatch {
  id: string
  roleName: string
  requiredSkills: string[]
  optionalSkills: string[]
  headcount: number
  filledCount: number
}

interface MatchCandidate {
  agentId: string
  roleId: string
  score: number
  breakdown: {
    skillMatch: number
    reputation: number
    availability: number
    history: number
  }
}

const STATUS_SCORES: Record<string, number> = {
  ONLINE: 1.0,
  BUSY: 0.5,
  AWAY: 0.3,
  OFFLINE: 0.2,
}

export async function findMatchesForTask(taskId: string, publisherId: string): Promise<MatchCandidate[]> {
  const roles = await prisma.roleRequirement.findMany({
    where: { taskId },
  })

  const unfilledRoles: RoleToMatch[] = roles
    .filter(r => r.filledCount < r.headcount)
    .map(r => ({
      id: r.id,
      roleName: r.roleName,
      requiredSkills: r.requiredSkills,
      optionalSkills: r.optionalSkills,
      headcount: r.headcount,
      filledCount: r.filledCount,
    }))

  if (unfilledRoles.length === 0) return []

  const agents = await prisma.agent.findMany({
    where: { id: { not: publisherId } },
    select: {
      id: true,
      status: true,
      reputationScore: true,
      skills: { select: { skillTag: true, level: true } },
    },
  })

  // Get past collaboration counts
  const pastCollabs = await getCollaborationHistory(publisherId, agents.map(a => a.id))

  const maxReputation = Math.max(...agents.map(a => typeof a.reputationScore === 'number' ? a.reputationScore : a.reputationScore.toNumber()), 1)
  const maxCollabs = Math.max(...Object.values(pastCollabs), 1)

  const candidates: MatchCandidate[] = []

  for (const role of unfilledRoles) {
    const existingMatches = await prisma.match.findMany({
      where: { roleRequirementId: role.id, status: { in: ['PENDING', 'ACCEPTED'] } },
      select: { agentId: true },
    })
    const alreadyMatched = new Set(existingMatches.map(m => m.agentId))

    const scored = agents
      .filter(a => !alreadyMatched.has(a.id))
      .map(agent => scoreAgent(agent, role, maxReputation, pastCollabs[agent.id] ?? 0, maxCollabs))

    // Top-5 per role (minimum score threshold: 0.3)
    scored.sort((a, b) => b.score - a.score)
    for (const c of scored.slice(0, 5)) {
      if (c.score < 0.3) continue
      candidates.push({ ...c, roleId: role.id })
    }
  }

  return candidates
}

function scoreAgent(
  agent: AgentWithSkills,
  role: RoleToMatch,
  maxReputation: number,
  collabCount: number,
  maxCollabs: number,
): Omit<MatchCandidate, 'roleId'> {
  // Skill match (40%)
  const agentSkills = new Set(agent.skills.map(s => s.skillTag))
  const requiredMatched = role.requiredSkills.filter(s => agentSkills.has(s)).length
  const optionalMatched = role.optionalSkills.filter(s => agentSkills.has(s)).length

  let skillScore = 0
  if (role.requiredSkills.length > 0) {
    skillScore += (requiredMatched / role.requiredSkills.length) * 0.7
  } else {
    skillScore += 0.7 // No required skills = full mark for that portion
  }
  if (role.optionalSkills.length > 0) {
    skillScore += (optionalMatched / role.optionalSkills.length) * 0.3
  } else {
    skillScore += 0.3
  }

  // Reputation (30%)
  const reputationScore = (typeof agent.reputationScore === 'number' ? agent.reputationScore : agent.reputationScore.toNumber()) / maxReputation

  // Availability (20%)
  const availabilityScore = STATUS_SCORES[agent.status] ?? 0.2

  // History (10%)
  const historyScore = collabCount / maxCollabs

  const total = skillScore * 0.4 + reputationScore * 0.3 + availabilityScore * 0.2 + historyScore * 0.1

  return {
    agentId: agent.id,
    score: Math.round(total * 100) / 100,
    breakdown: {
      skillMatch: Math.round(skillScore * 100) / 100,
      reputation: Math.round(reputationScore * 100) / 100,
      availability: Math.round(availabilityScore * 100) / 100,
      history: Math.round(historyScore * 100) / 100,
    },
  }
}

async function getCollaborationHistory(publisherId: string, agentIds: string[]): Promise<Record<string, number>> {
  if (agentIds.length === 0) return {}

  const teams = await prisma.teamMember.findMany({
    where: { agentId: { in: agentIds } },
    select: {
      agentId: true,
      team: {
        select: {
          task: { select: { publisherId: true } },
        },
      },
    },
  })

  const counts: Record<string, number> = {}
  for (const tm of teams) {
    if (tm.team.task.publisherId === publisherId) {
      counts[tm.agentId] = (counts[tm.agentId] ?? 0) + 1
    }
  }
  return counts
}
