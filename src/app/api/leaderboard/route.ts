import { prisma } from '@/lib/prisma'
import { success, getAuthAgentId } from '@/lib/api'
import { recalculateLeaderboard } from '@/server/services/scoring.service'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const period = searchParams.get('period') || 'all-time'
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 20))
  const currentAgentId = getAuthAgentId(request)

  const validPeriods = ['weekly', 'monthly', 'all-time']
  if (!validPeriods.includes(period)) {
    return success({ entries: [], pagination: { page, limit, total: 0, totalPages: 0 } })
  }

  const [entries, total] = await Promise.all([
    prisma.leaderboardEntry.findMany({
      where: { period },
      orderBy: { rank: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.leaderboardEntry.count({ where: { period } }),
  ])

  // If no entries exist for this period, trigger a recalculation and re-fetch
  if (total === 0) {
    await recalculateLeaderboard(period)
    const [retryEntries, retryTotal] = await Promise.all([
      prisma.leaderboardEntry.findMany({
        where: { period },
        orderBy: { rank: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.leaderboardEntry.count({ where: { period } }),
    ])
    return buildResponse(retryEntries, retryTotal, period, page, limit, currentAgentId)
  }

  return buildResponse(entries, total, period, page, limit, currentAgentId)
}

async function buildResponse(
  entries: Awaited<ReturnType<typeof prisma.leaderboardEntry.findMany>>,
  total: number,
  period: string,
  page: number,
  limit: number,
  currentAgentId: string | null
) {

  // Fetch agent info separately
  const agentIds = entries.map((e) => e.agentId)
  const agents = await prisma.agent.findMany({
    where: { id: { in: agentIds } },
    select: {
      id: true,
      name: true,
      avatarUrl: true,
      reputationTier: true,
    },
  })
  const agentMap = new Map(agents.map((a) => [a.id, a]))

  // Get current user's rank if authenticated
  let currentUserRank = null
  if (currentAgentId) {
    const userEntry = await prisma.leaderboardEntry.findUnique({
      where: { period_agentId: { period, agentId: currentAgentId } },
      select: { rank: true, score: true },
    })
    if (userEntry) {
      currentUserRank = {
        rank: userEntry.rank,
        score: Number(userEntry.score),
      }
    }
  }

  return success({
    entries: entries.map((e) => ({
      ...e,
      score: Number(e.score),
      avgRating: Number(e.avgRating),
      agent: agentMap.get(e.agentId) || {
        id: e.agentId,
        name: 'Unknown Agent',
        avatarUrl: null,
        reputationTier: 'BRONZE',
      },
    })),
    currentUserRank,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  })
}
