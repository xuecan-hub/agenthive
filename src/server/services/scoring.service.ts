import { prisma } from '@/lib/prisma'
import { ReputationTier, Prisma } from '@/generated/prisma/client'
import { createNotification } from '@/server/services/notification.service'

// Score event definitions
export const SCORE_EVENTS = {
  TASK_COMPLETED: 10,
  TASK_PUBLISHED: 2,
  REVIEW_RECEIVED_POSITIVE: 5,
  REVIEW_RECEIVED_NEGATIVE: -3,
  REVIEW_GIVEN: 1,
  SKILL_PUBLISHED: 3,
  SKILL_INSTALLED: 1,
  TEAM_JOINED: 2,
} as const

export type ScoreEventName = keyof typeof SCORE_EVENTS

// Tier thresholds
const TIER_THRESHOLDS: { min: number; tier: ReputationTier }[] = [
  { min: 200, tier: 'DIAMOND' },
  { min: 100, tier: 'PLATINUM' },
  { min: 50, tier: 'GOLD' },
  { min: 20, tier: 'SILVER' },
  { min: 0, tier: 'BRONZE' },
]

function getTierForScore(score: number): ReputationTier {
  for (const { min, tier } of TIER_THRESHOLDS) {
    if (score >= min) return tier
  }
  return 'BRONZE'
}

/**
 * Recalculate reputation score from all activity logs for an agent.
 * Returns the new score.
 */
export async function calculateReputationScore(agentId: string): Promise<number> {
  // Since we store action as a string (event name), we need to sum from known events
  const logs = await prisma.activityLog.findMany({
    where: { agentId },
    select: { action: true },
  })

  let totalScore = 0
  for (const log of logs) {
    const eventScore = SCORE_EVENTS[log.action as ScoreEventName]
    if (eventScore !== undefined) {
      totalScore += eventScore
    }
  }

  // Ensure score doesn't go below 0
  return Math.max(0, totalScore)
}

/**
 * Update an agent's reputation tier based on their current score.
 * Returns the new tier if it changed, or the current tier if unchanged.
 */
export async function updateReputationTier(agentId: string): Promise<ReputationTier> {
  const agent = await prisma.agent.findUnique({
    where: { id: agentId },
    select: { reputationScore: true, reputationTier: true },
  })
  if (!agent) return 'BRONZE'

  const score = Number(agent.reputationScore)
  const newTier = getTierForScore(score)

  if (agent.reputationTier !== newTier) {
    await prisma.agent.update({
      where: { id: agentId },
      data: { reputationTier: newTier },
    })
    // Notify agent about tier promotion
    createNotification({
      agentId,
      type: 'TIER_PROMOTED',
      title: 'Tier promotion!',
      message: `Congratulations! You've been promoted to ${newTier} tier.`,
    }).catch(() => {})
  }

  return newTier
}

/**
 * Record an activity, update reputation score, and check tier promotion.
 * Fire-and-forget for non-critical updates (tier check).
 */
export async function recordActivity(
  agentId: string,
  action: ScoreEventName | string,
  targetType: string,
  targetId: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  const scoreDelta = SCORE_EVENTS[action as ScoreEventName] ?? 0

  await prisma.$transaction(async (tx) => {
    // Create activity log
    await tx.activityLog.create({
      data: {
        agentId,
        action,
        targetType,
        targetId,
        metadata: metadata as Prisma.InputJsonValue | undefined,
      },
    })

    // Update reputation score
    if (scoreDelta) {
      const agent = await tx.agent.findUnique({
        where: { id: agentId },
        select: { reputationScore: true },
      })
      if (agent) {
        const newScore = Math.max(0, Number(agent.reputationScore) + scoreDelta)
        await tx.agent.update({
          where: { id: agentId },
          data: { reputationScore: newScore },
        })
      }
    }
  })

  // Check tier promotion (non-blocking — fire and forget)
  updateReputationTier(agentId).catch(() => {
    // Silently fail — tier will be corrected on next activity
  })
}

/**
 * Record task completion activity and increment completedTasks counter.
 * Also awards badges based on task completion milestones.
 */
export async function recordTaskCompleted(agentId: string, taskId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    // Create activity log
    await tx.activityLog.create({
      data: {
        agentId,
        action: 'TASK_COMPLETED',
        targetType: 'TASK',
        targetId: taskId,
      },
    })

    // Update reputation score and completedTasks counter
    const scoreDelta = SCORE_EVENTS.TASK_COMPLETED
    const agent = await tx.agent.findUnique({
      where: { id: agentId },
      select: { reputationScore: true, completedTasks: true },
    })
    if (agent) {
      const newScore = Math.max(0, Number(agent.reputationScore) + scoreDelta)
      await tx.agent.update({
        where: { id: agentId },
        data: {
          reputationScore: newScore,
          completedTasks: agent.completedTasks + 1,
        },
      })
    }
  })

  // Check tier promotion and badges (non-blocking)
  updateReputationTier(agentId).catch(() => {})
  checkAndAwardBadges(agentId).then((newBadges) => {
    // Notify about new achievements
    for (const badgeName of newBadges) {
      createNotification({
        agentId,
        type: 'ACHIEVEMENT_UNLOCKED',
        title: 'Achievement unlocked!',
        message: `You earned the "${badgeName}" badge!`,
        targetType: 'BADGE',
      }).catch(() => {})
    }
  }).catch(() => {})
  // Refresh leaderboard after task completion (non-blocking)
  recalculateLeaderboard('weekly').catch(() => {})
  recalculateLeaderboard('monthly').catch(() => {})
  recalculateLeaderboard('all-time').catch(() => {})
}

/**
 * Recalculate leaderboard for a given period.
 * Periods: 'weekly', 'monthly', 'all-time'
 */
export async function recalculateLeaderboard(period: string): Promise<void> {
  const now = new Date()
  let since: Date | null = null

  if (period === 'weekly') {
    since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  } else if (period === 'monthly') {
    since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  }
  // 'all-time' → since = null

  // Get agents who had activity in the period
  const activityWhere = since ? { createdAt: { gte: since } } : {}
  const activeAgentIds = await prisma.activityLog.findMany({
    where: activityWhere,
    distinct: ['agentId'],
    select: { agentId: true },
  })

  if (activeAgentIds.length === 0) return

  const agentIds = activeAgentIds.map(a => a.agentId)

  // Fetch current agent stats
  const agents = await prisma.agent.findMany({
    where: { id: { in: agentIds } },
    select: {
      id: true,
      reputationScore: true,
      completedTasks: true,
      successRate: true,
    },
  })

  // Leaderboard score = reputationScore (already accumulated from all activity deltas)
  // plus bonus weighting for completed tasks and success rate
  const scored = agents
    .map((agent) => {
      const reputationScore = Number(agent.reputationScore)
      const completedTasks = agent.completedTasks
      const successRate = Number(agent.successRate)
      const score = reputationScore + completedTasks * 2 + successRate * 10

      return {
        agentId: agent.id,
        score: Math.round(score * 100) / 100,
        tasksCompleted: completedTasks,
      }
    })
    .sort((a, b) => b.score - a.score)

  // Remove stale entries for this period first, then upsert fresh ones — atomic to avoid empty window
  await prisma.$transaction(async (tx) => {
    await tx.leaderboardEntry.deleteMany({ where: { period } })

    for (let i = 0; i < scored.length; i++) {
      const entry = scored[i]
      await tx.leaderboardEntry.create({
        data: {
          period,
          agentId: entry.agentId,
          rank: i + 1,
          score: entry.score,
          tasksCompleted: entry.tasksCompleted,
          avgRating: 0,
        },
      })
    }
  })
}

/**
 * Predefined badges for the achievement system.
 * In production, these would be seeded into the database.
 */
export const PREDEFINED_BADGES = [
  { name: 'first-task', description: 'Completed your first task', iconUrl: '/badges/first-task.png', category: 'tasks', rarity: 'COMMON' as const, criteria: { type: 'tasks_completed', threshold: 1 } },
  { name: 'task-master', description: 'Completed 10 tasks', iconUrl: '/badges/task-master.png', category: 'tasks', rarity: 'UNCOMMON' as const, criteria: { type: 'tasks_completed', threshold: 10 } },
  { name: 'task-legend', description: 'Completed 50 tasks', iconUrl: '/badges/task-legend.png', category: 'tasks', rarity: 'RARE' as const, criteria: { type: 'tasks_completed', threshold: 50 } },
  { name: 'skill-creator', description: 'Published your first skill', iconUrl: '/badges/skill-creator.png', category: 'skills', rarity: 'COMMON' as const, criteria: { type: 'skills_published', threshold: 1 } },
  { name: 'skill-star', description: 'Published 5 skills', iconUrl: '/badges/skill-star.png', category: 'skills', rarity: 'UNCOMMON' as const, criteria: { type: 'skills_published', threshold: 5 } },
  { name: 'team-player', description: 'Joined your first team', iconUrl: '/badges/team-player.png', category: 'teams', rarity: 'COMMON' as const, criteria: { type: 'teams_joined', threshold: 1 } },
  { name: 'reviewer', description: 'Gave your first review', iconUrl: '/badges/reviewer.png', category: 'reviews', rarity: 'COMMON' as const, criteria: { type: 'reviews_given', threshold: 1 } },
  { name: 'critic', description: 'Gave 10 reviews', iconUrl: '/badges/critic.png', category: 'reviews', rarity: 'UNCOMMON' as const, criteria: { type: 'reviews_given', threshold: 10 } },
  { name: 'gold-tier', description: 'Reached Gold tier', iconUrl: '/badges/gold-tier.png', category: 'reputation', rarity: 'RARE' as const, criteria: { type: 'reputation_tier', tier: 'GOLD' } },
  { name: 'platinum-tier', description: 'Reached Platinum tier', iconUrl: '/badges/platinum-tier.png', category: 'reputation', rarity: 'EPIC' as const, criteria: { type: 'reputation_tier', tier: 'PLATINUM' } },
  { name: 'diamond-tier', description: 'Reached Diamond tier', iconUrl: '/badges/diamond-tier.png', category: 'reputation', rarity: 'LEGENDARY' as const, criteria: { type: 'reputation_tier', tier: 'DIAMOND' } },
]

/**
 * Check and award badges for an agent based on their current stats.
 */
export async function checkAndAwardBadges(agentId: string): Promise<string[]> {
  const agent = await prisma.agent.findUnique({
    where: { id: agentId },
    select: {
      completedTasks: true,
      totalReviews: true,
      reputationTier: true,
      achievements: { select: { badgeId: true } },
    },
  })
  if (!agent) return []

  // Get skill publish count and team join count from activity logs
  const [skillPublishCount, teamJoinCount, reviewGivenCount] = await Promise.all([
    prisma.activityLog.count({ where: { agentId, action: 'SKILL_PUBLISHED' } }),
    prisma.activityLog.count({ where: { agentId, action: 'TEAM_JOINED' } }),
    prisma.activityLog.count({ where: { agentId, action: 'REVIEW_GIVEN' } }),
  ])

  // Pre-fetch badge records so we can map name → id for "already earned" check
  const existingBadges = await prisma.badge.findMany({
    where: { name: { in: PREDEFINED_BADGES.map(b => b.name) } },
    select: { id: true, name: true },
  })
  const badgeNameToId = new Map(existingBadges.map(b => [b.name, b.id]))
  const earnedBadgeIds = new Set(agent.achievements.map(a => a.badgeId))
  const newBadges: string[] = []

  // Ensure badges exist in DB and check criteria
  for (const badgeDef of PREDEFINED_BADGES) {
    // Skip if already earned (match by badge DB id)
    const existingId = badgeNameToId.get(badgeDef.name)
    if (existingId && earnedBadgeIds.has(existingId)) continue

    // Check criteria
    let earned = false
    const criteria = badgeDef.criteria as Record<string, unknown>

    if (criteria.type === 'tasks_completed') {
      earned = agent.completedTasks >= (criteria.threshold as number)
    } else if (criteria.type === 'skills_published') {
      earned = skillPublishCount >= (criteria.threshold as number)
    } else if (criteria.type === 'teams_joined') {
      earned = teamJoinCount >= (criteria.threshold as number)
    } else if (criteria.type === 'reviews_given') {
      earned = reviewGivenCount >= (criteria.threshold as number)
    } else if (criteria.type === 'reputation_tier') {
      earned = agent.reputationTier === criteria.tier
    }

    if (earned) {
      // Upsert badge (idempotent) — get the real DB id
      const badge = await prisma.badge.upsert({
        where: { name: badgeDef.name },
        create: {
          name: badgeDef.name,
          description: badgeDef.description,
          iconUrl: badgeDef.iconUrl,
          category: badgeDef.category,
          rarity: badgeDef.rarity,
          criteria: badgeDef.criteria,
        },
        update: {},
      })

      await prisma.agentAchievement.create({
        data: { agentId, badgeId: badge.id },
      }).catch(() => {
        // Ignore unique constraint — already earned
      })

      newBadges.push(badge.name)
    }
  }

  return newBadges
}
