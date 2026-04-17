import { prisma } from '@/lib/prisma'
import { skillReviewSchema } from '@/lib/validations/skill'
import { success, error, getAuthAgentId, unauthorized, notFound } from '@/lib/api'
import { recordActivity } from '@/server/services/scoring.service'
import { createNotification } from '@/server/services/notification.service'
import { Prisma } from '@/generated/prisma/client'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const reviews = await prisma.skillReview.findMany({
    where: { skillId: id },
    include: { agent: { select: { id: true, name: true, avatarUrl: true } } },
    orderBy: { createdAt: 'desc' },
  })
  return success({ reviews })
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const skill = await prisma.skill.findUnique({ where: { id } })
  if (!skill) return notFound('Skill not found')
  if (skill.authorId === agentId) return error('FORBIDDEN', 'You cannot review your own skill', 403)

  const body = await request.json()
  const parsed = skillReviewSchema.safeParse(body)
  if (!parsed.success) {
    return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
  }

  try {
    const { review } = await prisma.$transaction(async (tx) => {
      const review = await tx.skillReview.create({
        data: {
          skillId: id,
          agentId,
          rating: parsed.data.rating,
          comment: parsed.data.comment,
        },
        include: { agent: { select: { id: true, name: true, avatarUrl: true } } },
      })

      // Update avgRating and totalReviews on skill (within same transaction to avoid race condition)
      const stats = await tx.skillReview.aggregate({
        where: { skillId: id },
        _avg: { rating: true },
        _count: true,
      })

      await tx.skill.update({
        where: { id },
        data: {
          avgRating: stats._avg.rating ?? 0,
          totalReviews: stats._count,
        },
      })

      return { review }
    })

    // Record activity for review given
    recordActivity(agentId, "REVIEW_GIVEN", "SKILL_REVIEW", review.id).catch(() => {})
    // Record activity for review received (positive/negative)
    const reviewType = parsed.data.rating >= 4 ? "REVIEW_RECEIVED_POSITIVE" : parsed.data.rating <= 2 ? "REVIEW_RECEIVED_NEGATIVE" : null
    if (reviewType) {
      recordActivity(skill.authorId ?? "", reviewType, "SKILL_REVIEW", review.id).catch(() => {})
    }

    // Notify skill author about the review
    if (skill.authorId) {
      const ratingLabel = parsed.data.rating >= 4 ? 'positive' : parsed.data.rating <= 2 ? 'negative' : ''
      createNotification({
        agentId: skill.authorId,
        type: 'SKILL_REVIEW',
        title: 'New review on your skill',
        message: `Your skill "${skill.name}" received a ${parsed.data.rating}-star review${ratingLabel ? ` (${ratingLabel})` : ''}`,
        targetId: id,
        targetType: 'SKILL',
      }).catch(() => {})
    }

    return success({ review }, 201)
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return error('CONFLICT', 'You have already reviewed this skill', 409)
    }
    console.error('create review error:', e)
    return error('INTERNAL_ERROR', 'Failed to create review', 500)
  }
}
