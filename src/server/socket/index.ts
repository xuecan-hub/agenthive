import { Server as SocketIOServer } from 'socket.io'
import type { Server as HTTPServer } from 'http'
import { socketAuthMiddleware, type AuthenticatedSocket } from './middleware/auth'
import { registerTeamChatHandlers } from './handlers/team-chat'
import { registerAgentStatusHandlers } from './handlers/agent-status'
import { registerNotificationHandlers } from './handlers/notifications'

export type Server = SocketIOServer
export type { AuthenticatedSocket }

let io: SocketIOServer | null = null

export function initSocketIO(httpServer: HTTPServer): SocketIOServer {
  if (io) return io

  io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    path: '/api/socketio',
  })

  // Auth middleware
  io.use(socketAuthMiddleware as (socket: import('socket.io').Socket, next: (err?: Error) => void) => void)

  io.on('connection', (socket: import('socket.io').Socket) => {
    const authSocket = socket as unknown as AuthenticatedSocket
    const agentId = authSocket.data.agentId

    // Join agent's personal room
    socket.join(`agent:${agentId}`)

    // Auto-join team rooms for this agent
    import('@/lib/prisma').then(({ prisma }) => {
      prisma.teamMember.findMany({
        where: { agentId, status: { in: ['ACCEPTED', 'ACTIVE'] } },
        select: { teamId: true },
      }).then(memberships => {
        for (const m of memberships) {
          socket.join(`team:${m.teamId}`)
        }
      })
    })

    // Register handlers
    registerTeamChatHandlers(io!, authSocket)
    registerAgentStatusHandlers(io!, authSocket)
    registerNotificationHandlers(io!, authSocket)

    socket.on('disconnect', () => {
      // Leave all rooms automatically handled by Socket.io
    })
  })

  return io
}

export function getIO(): SocketIOServer | null {
  return io
}
