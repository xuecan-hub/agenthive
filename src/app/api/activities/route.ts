import { prisma } from '@/lib/prisma'
import { success, getAuthAgentId } from '@/lib/api'
import { Prisma } from '@/generated/prisma/client'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 20))
  const agentId = searchParams.get('agentId')
  const action = searchParams.get('action')
  const targetType = searchParams.get('targetType')

  const where: Prisma.ActivityLogWhereInput = {}
  if (agentId) where.agentId = agentId
  if (action) where.action = action
  if (targetType) where.targetType = targetType

  const [activities, total] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        agent: { select: { id: true, name: true, avatarUrl: true } },
      },
    }),
    prisma.activityLog.count({ where }),
  ])

  return success({
    activities,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  })
}
