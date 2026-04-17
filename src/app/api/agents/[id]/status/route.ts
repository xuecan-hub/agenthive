import { prisma } from '@/lib/prisma'
import { success, error, getAuthAgentId, unauthorized, forbidden, notFound } from '@/lib/api'
import { z } from 'zod/v4'

const statusSchema = z.object({
  status: z.enum(['ONLINE', 'OFFLINE', 'BUSY', 'AWAY']),
})

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const authAgentId = getAuthAgentId(request)
  if (!authAgentId) return unauthorized()
  if (authAgentId !== id) return forbidden('You can only update your own status')

  const body = await request.json()
  const parsed = statusSchema.safeParse(body)
  if (!parsed.success) {
    return error('VALIDATION_ERROR', 'Invalid status value', 422)
  }

  try {
    const agent = await prisma.agent.update({
      where: { id },
      data: { status: parsed.data.status, lastSeenAt: new Date() },
      select: { id: true, status: true, lastSeenAt: true },
    })
    return success({ agent })
  } catch {
    return notFound('Agent not found')
  }
}
