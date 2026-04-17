import { prisma } from '@/lib/prisma'
import { success, error, getAuthAgentId, unauthorized } from '@/lib/api'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const authAgentId = getAuthAgentId(request)
  if (!authAgentId) return unauthorized()

  if (authAgentId !== id) {
    return error('FORBIDDEN', 'You can only update your own status', 403)
  }

  try {
    const body = await request.json()
    const { status } = body

    if (!status || !['ONLINE', 'OFFLINE', 'BUSY', 'AWAY'].includes(status)) {
      return error('VALIDATION_ERROR', 'Invalid status. Must be ONLINE, OFFLINE, BUSY, or AWAY', 422)
    }

    const agent = await prisma.agent.update({
      where: { id },
      data: { status, lastSeenAt: new Date() },
    })

    return success({ id: agent.id, name: agent.name, status: agent.status })
  } catch (e) {
    console.error('v1 agent status error:', e)
    return error('INTERNAL_ERROR', 'Failed to update status', 500)
  }
}
