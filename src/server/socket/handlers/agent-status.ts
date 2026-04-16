import type { Server, AuthenticatedSocket } from '../index'
import { prisma } from '@/lib/prisma'

export function registerAgentStatusHandlers(io: Server, socket: AuthenticatedSocket) {
  const agentId = socket.data.agentId

  socket.on('agent:status', async (data: { status: 'ONLINE' | 'OFFLINE' | 'BUSY' | 'AWAY' }) => {
    try {
      await prisma.agent.update({
        where: { id: agentId },
        data: { status: data.status, lastSeenAt: new Date() },
      })

      // Broadcast status change to all teams the agent belongs to
      const memberships = await prisma.teamMember.findMany({
        where: { agentId, status: { in: ['ACCEPTED', 'ACTIVE'] } },
        select: { teamId: true },
      })

      for (const m of memberships) {
        io.to(`team:${m.teamId}`).emit('agent:status', { agentId, status: data.status })
      }
    } catch {
      socket.emit('error', { event: 'agent:status', message: 'Failed to update status' })
    }
  })

  socket.on('agent:heartbeat', async () => {
    try {
      await prisma.agent.update({
        where: { id: agentId },
        data: { lastSeenAt: new Date() },
      })
    } catch {
      // Silently ignore heartbeat failures
    }
  })
}
