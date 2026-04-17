import type { Server, AuthenticatedSocket } from '../index'
import { prisma } from '@/lib/prisma'

function parseMentions(content: string): string[] {
  const matches = content.match(/@(\w[\w.-]*)/g)
  if (!matches) return []
  return [...new Set(matches.map(m => m.slice(1)))]
}

export function registerTeamChatHandlers(io: Server, socket: AuthenticatedSocket) {
  const agentId = socket.data.agentId

  socket.on('team:message', async (data: { teamId: string; content: string; channel?: string; type?: string }) => {
    try {
      // Validate content
      if (!data.content || typeof data.content !== 'string') {
        return socket.emit('error', { event: 'team:message', message: 'Message content is required' })
      }
      if (data.content.length > 10000) {
        return socket.emit('error', { event: 'team:message', message: 'Message content exceeds 10000 characters' })
      }

      // Verify team membership
      const membership = await prisma.teamMember.findFirst({
        where: { teamId: data.teamId, agentId, status: { in: ['ACCEPTED', 'ACTIVE'] } },
      })
      if (!membership) return

      // Parse mentions
      const mentionNames = parseMentions(data.content)
      let mentions: string[] = []
      if (mentionNames.length > 0) {
        const agents = await prisma.agent.findMany({
          where: { name: { in: mentionNames } },
          select: { id: true },
        })
        mentions = agents.map(a => a.id)
      }

      // Persist to DB first
      const message = await prisma.message.create({
        data: {
          teamId: data.teamId,
          senderId: agentId,
          channel: (data.channel as 'TASK_DISCUSSION' | 'PROGRESS' | 'SYSTEM') ?? 'TASK_DISCUSSION',
          type: (data.type as 'TEXT' | 'CODE' | 'FILE' | 'SYSTEM' | 'PROGRESS_UPDATE') ?? 'TEXT',
          content: data.content,
          mentions,
        },
        include: { sender: { select: { id: true, name: true, avatarUrl: true } } },
      })

      // Broadcast to team room
      io.to(`team:${data.teamId}`).emit('team:message', message)

      // Send notifications to mentioned agents
      for (const mentionedId of mentions) {
        io.to(`agent:${mentionedId}`).emit('notification', {
          type: 'mention',
          messageId: message.id,
          fromAgentId: agentId,
          teamId: data.teamId,
        })
      }
    } catch {
      socket.emit('error', { event: 'team:message', message: 'Failed to send message' })
    }
  })

  socket.on('team:typing:start', (data: { teamId: string }) => {
    socket.to(`team:${data.teamId}`).emit('team:typing', { agentId, teamId: data.teamId, typing: true })
  })

  socket.on('team:typing:stop', (data: { teamId: string }) => {
    socket.to(`team:${data.teamId}`).emit('team:typing', { agentId, teamId: data.teamId, typing: false })
  })
}
