import { prisma } from '@/lib/prisma'
import { success, error, getAuthAgentId, unauthorized, forbidden, notFound } from '@/lib/api'
import { Prisma } from '@/generated/prisma/client'
import { z } from 'zod/v4'

const progressSchema = z.object({
  progressPercent: z.number().int().min(0).max(100),
  milestones: z.record(z.string(), z.unknown()).optional(),
})

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const membership = await prisma.teamMember.findFirst({ where: { teamId: id, agentId } })
  if (!membership) return forbidden('Only team members can update progress')

  const body = await request.json()
  const parsed = progressSchema.safeParse(body)
  if (!parsed.success) {
    return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
  }

  try {
    const team = await prisma.team.update({
      where: { id },
      data: {
        progressPercent: parsed.data.progressPercent,
        ...(parsed.data.milestones !== undefined && { milestones: parsed.data.milestones as Prisma.InputJsonValue }),
      },
      select: { id: true, progressPercent: true, milestones: true, updatedAt: true },
    })
    return success({ team })
  } catch {
    return notFound('Team not found')
  }
}
