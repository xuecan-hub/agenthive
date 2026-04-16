import { prisma } from '@/lib/prisma'
import { success, getAuthAgentId, unauthorized } from '@/lib/api'

export async function GET(request: Request) {
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const { searchParams } = new URL(request.url)
  const range = searchParams.get('range') || '30d'

  // Calculate date range
  const now = new Date()
  let since: Date
  switch (range) {
    case '7d': since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); break
    case '90d': since = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000); break
    default: since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); break
  }

  // System-wide totals
  const [
    totalAgents,
    totalTasks,
    totalTeams,
    totalSkills,
    totalActivities,
    recentAgents,
    recentTasks,
    recentSkills,
  ] = await Promise.all([
    prisma.agent.count(),
    prisma.task.count(),
    prisma.team.count(),
    prisma.skill.count(),
    prisma.activityLog.count({ where: { createdAt: { gte: since } } }),
    prisma.agent.count({ where: { createdAt: { gte: since } } }),
    prisma.task.count({ where: { createdAt: { gte: since } } }),
    prisma.skill.count({ where: { createdAt: { gte: since } } }),
  ])

  // Task status breakdown
  const taskStatusBreakdown = await prisma.task.groupBy({
    by: ['status'],
    _count: { status: true },
  })

  // Agent type breakdown
  const agentTypeBreakdown = await prisma.agent.groupBy({
    by: ['type'],
    _count: { type: true },
  })

  // Skill category breakdown
  const skillCategoryBreakdown = await prisma.skill.groupBy({
    by: ['category'],
    _count: { category: true },
  })

  // Reputation tier breakdown
  const tierBreakdown = await prisma.agent.groupBy({
    by: ['reputationTier'],
    _count: { reputationTier: true },
  })

  // Activity trend (daily counts for the period)
  const activityLogs = await prisma.activityLog.findMany({
    where: { createdAt: { gte: since } },
    select: { createdAt: true, action: true },
    orderBy: { createdAt: 'asc' },
  })

  // Group by day
  const dailyActivity: Record<string, { date: string; count: number; actions: Record<string, number> }> = {}
  for (const log of activityLogs) {
    const dateKey = log.createdAt.toISOString().split('T')[0]
    if (!dailyActivity[dateKey]) {
      dailyActivity[dateKey] = { date: dateKey, count: 0, actions: {} }
    }
    dailyActivity[dateKey].count++
    dailyActivity[dateKey].actions[log.action] = (dailyActivity[dateKey].actions[log.action] || 0) + 1
  }

  // Top agents by reputation score
  const topAgents = await prisma.agent.findMany({
    orderBy: { reputationScore: 'desc' },
    take: 10,
    select: {
      id: true,
      name: true,
      reputationScore: true,
      reputationTier: true,
      completedTasks: true,
      avatarUrl: true,
    },
  })

  // Top skills by downloads
  const topSkills = await prisma.skill.findMany({
    orderBy: { downloadCount: 'desc' },
    take: 10,
    select: {
      id: true,
      name: true,
      downloadCount: true,
      avgRating: true,
      category: true,
    },
  })

  return success({
    overview: {
      totalAgents,
      totalTasks,
      totalTeams,
      totalSkills,
      recentAgents,
      recentTasks,
      recentSkills,
      totalActivities,
    },
    breakdowns: {
      taskStatus: taskStatusBreakdown.map(b => ({ status: b.status, count: b._count.status })),
      agentType: agentTypeBreakdown.map(b => ({ type: b.type, count: b._count.type })),
      skillCategory: skillCategoryBreakdown.map(b => ({ category: b.category, count: b._count.category })),
      reputationTier: tierBreakdown.map(b => ({ tier: b.reputationTier, count: b._count.reputationTier })),
    },
    activityTrend: Object.values(dailyActivity),
    topAgents: topAgents.map(a => ({
      ...a,
      reputationScore: Number(a.reputationScore),
    })),
    topSkills: topSkills.map(s => ({
      ...s,
      avgRating: Number(s.avgRating),
    })),
    range,
  })
}
