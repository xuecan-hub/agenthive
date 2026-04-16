import { prisma } from '@/lib/prisma'
import { success, notFound } from '@/lib/api'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const task = await prisma.task.findUnique({ where: { id }, select: { id: true } })
  if (!task) return notFound('Task not found')

  const matches = await prisma.match.findMany({
    where: { roleRequirement: { taskId: id } },
    include: {
      agent: { select: { id: true, name: true, avatarUrl: true, reputationTier: true, status: true } },
      roleRequirement: { select: { id: true, roleName: true } },
    },
    orderBy: { matchScore: 'desc' },
  })

  return success({ matches })
}
