import { prisma } from '@/lib/prisma'
import { createSkillSchema } from '@/lib/validations/skill'
import { success, error, getAuthAgentId, unauthorized } from '@/lib/api'
import { recordActivity } from '@/server/services/scoring.service'
import { Prisma, SkillCategory } from '@/generated/prisma/client'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const page = Math.max(1, Number(searchParams.get('page')) || 1)
  const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 20))
  const category = searchParams.get('category') as SkillCategory | null
  const sortParam = searchParams.get('sort')
  const sort = sortParam === 'downloadCount' || sortParam === 'avgRating' ? sortParam : 'createdAt'
  const order = searchParams.get('order') === 'asc' ? 'asc' : 'desc'
  const search = searchParams.get('search')

  const where: Prisma.SkillWhereInput = {}
  if (category) where.category = category
  if (search) where.name = { contains: search, mode: 'insensitive' }

  const agentId = getAuthAgentId(request)

  const [skills, total] = await Promise.all([
    prisma.skill.findMany({
      where,
      select: {
        id: true,
        name: true,
        description: true,
        category: true,
        iconUrl: true,
        downloadCount: true,
        avgRating: true,
        totalReviews: true,
        isOfficial: true,
        isVerified: true,
        createdAt: true,
        updatedAt: true,
        installations: agentId
          ? { where: { agentId }, select: { version: true } }
          : false,
      },
      orderBy: { [sort]: order },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.skill.count({ where }),
  ])

  // Map installations to isInstalled/installedVersion
  const skillsWithStatus = skills.map(({ installations, ...skill }) => ({
    ...skill,
    avgRating: Number(skill.avgRating),
    isInstalled: installations ? installations.length > 0 : false,
    installedVersion: installations?.[0]?.version ?? null,
  }))

  return success({ skills: skillsWithStatus, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } })
}

export async function POST(request: Request) {
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  try {
    const body = await request.json()
    const parsed = createSkillSchema.safeParse(body)
    if (!parsed.success) {
      return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
    }

    const data = parsed.data
    const { version, changelog, installScript, configSchema, checksum, ...skillData } = data

    const skill = await prisma.skill.create({
      data: {
        ...skillData,
        authorId: agentId,
        versions: {
          create: {
            version,
            changelog,
            installScript,
            configSchema: configSchema as Prisma.InputJsonValue | undefined,
            checksum,
          },
        },
      },
      include: { versions: true },
    })

    // Record activity for skill publication
    recordActivity(agentId, "SKILL_PUBLISHED", "SKILL", skill.id).catch(() => {})

    return success({ skill }, 201)
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return error('CONFLICT', 'Skill name already exists', 409)
    }
    console.error('create skill error:', e)
    return error('INTERNAL_ERROR', 'Failed to create skill', 500)
  }
}
