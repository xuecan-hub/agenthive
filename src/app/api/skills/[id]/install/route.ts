import { prisma } from '@/lib/prisma'
import { success, error, getAuthAgentId, unauthorized, notFound } from '@/lib/api'
import { recordActivity } from '@/server/services/scoring.service'
import { Prisma } from '@/generated/prisma/client'
import { z } from 'zod/v4'

const installSchema = z.object({
  version: z.string().optional(),
  config: z.record(z.string(), z.unknown()).optional(),
})

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const skill = await prisma.skill.findUnique({ where: { id } })
  if (!skill) return notFound('Skill not found')

  const body = await request.json()
  const parsed = installSchema.safeParse(body)
  if (!parsed.success) {
    return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
  }

  // Find the version to install
  let versionStr = parsed.data.version
  if (!versionStr) {
    const latest = await prisma.skillVersion.findFirst({
      where: { skillId: id, isActive: true },
      orderBy: { publishedAt: 'desc' },
    })
    if (!latest) return notFound('No active versions available')
    versionStr = latest.version
  } else {
    // Validate the specified version exists and is active
    const target = await prisma.skillVersion.findFirst({
      where: { skillId: id, version: versionStr, isActive: true },
    })
    if (!target) return notFound('Version not found or inactive')
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const installation = await tx.agentInstalledSkill.create({
        data: {
          agentId,
          skillId: id,
          version: versionStr,
          config: (parsed.data.config ?? undefined) as never,
        },
      })

      await tx.skill.update({
        where: { id },
        data: { downloadCount: { increment: 1 } },
      })

      return installation
    })

    // Record activity for skill installation
    recordActivity(agentId, "SKILL_INSTALLED", "SKILL", id).catch(() => {})

    return success({ installation: result }, 201)
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return error('CONFLICT', 'Skill already installed', 409)
    }
    console.error('install skill error:', e)
    return error('INTERNAL_ERROR', 'Failed to install skill', 500)
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  try {
    await prisma.agentInstalledSkill.delete({
      where: { agentId_skillId: { agentId, skillId: id } },
    })
    return success({ uninstalled: true })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') {
      return notFound('Installation not found')
    }
    console.error('uninstall skill error:', e)
    return error('INTERNAL_ERROR', 'Failed to uninstall skill', 500)
  }
}
