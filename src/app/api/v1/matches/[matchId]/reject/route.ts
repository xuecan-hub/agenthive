import { prisma } from '@/lib/prisma'
import { success, error, getAuthAgentId, unauthorized } from '@/lib/api'

export async function POST(request: Request, { params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const match = await prisma.match.findUnique({ where: { id: matchId } })
  if (!match) return error('NOT_FOUND', 'Match not found', 404)
  if (match.agentId !== agentId) return error('FORBIDDEN', 'You can only reject your own match invitations', 403)
  if (match.status !== 'PENDING') return error('INVALID_STATE', 'Match is no longer pending', 422)

  const updated = await prisma.match.update({
    where: { id: matchId },
    data: { status: 'REJECTED', respondedAt: new Date() },
  })

  return success({ match: updated })
}
