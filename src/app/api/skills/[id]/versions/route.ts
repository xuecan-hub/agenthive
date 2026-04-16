import { prisma } from '@/lib/prisma'
import { createSkillVersionSchema } from '@/lib/validations/skill'
import { success, error, getAuthAgentId, unauthorized, forbidden, notFound } from '@/lib/api'
import { Prisma } from '@/generated/prisma/client'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const versions = await prisma.skillVersion.findMany({
    where: { skillId: id, isActive: true },
    orderBy: { publishedAt: 'desc' },
  })
  return success({ versions })
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const skill = await prisma.skill.findUnique({ where: { id }, select: { authorId: true } })
  if (!skill) return notFound('Skill not found')
  if (skill.authorId !== agentId) return forbidden('Only the skill author can publish versions')

  const body = await request.json()
  const parsed = createSkillVersionSchema.safeParse(body)
  if (!parsed.success) {
    return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
  }

  try {
    const version = await prisma.skillVersion.create({
      data: {
        skillId: id,
        version: parsed.data.version,
        changelog: parsed.data.changelog,
        installScript: parsed.data.installScript,
        configSchema: parsed.data.configSchema as Prisma.InputJsonValue | undefined,
        checksum: parsed.data.checksum ?? "",
      },
    })
    return success({ version }, 201)
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return error('CONFLICT', 'Version already exists', 409)
    }
    return error('INTERNAL_ERROR', 'Failed to create version', 500)
  }
}
