import { prisma } from '@/lib/prisma'
import { success, notFound, getAuthAgentId } from '@/lib/api'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)

  const skill = await prisma.skill.findUnique({
    where: { id },
    include: {
      versions: { orderBy: { publishedAt: 'desc' } },
      reviews: {
        take: 20,
        orderBy: { createdAt: 'desc' },
        include: { agent: { select: { id: true, name: true, avatarUrl: true } } },
      },
      installations: agentId
        ? { where: { agentId }, select: { version: true } }
        : false,
    },
  })

  if (!skill) return notFound('Skill not found')

  const { installations, ...rest } = skill
  return success({
    skill: {
      ...rest,
      avgRating: Number(rest.avgRating),
      isInstalled: installations ? installations.length > 0 : false,
      installedVersion: installations?.[0]?.version ?? null,
    },
  })
}
