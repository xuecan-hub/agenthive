import { verifyJwt } from '@/lib/auth'
import type { Socket } from 'socket.io'

export interface AuthenticatedSocket extends Socket {
  data: {
    agentId: string
  }
}

export function socketAuthMiddleware(socket: AuthenticatedSocket, next: (err?: Error) => void) {
  const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '')

  if (!token) {
    return next(new Error('Authentication required'))
  }

  const payload = verifyJwt(token)
  if (!payload || typeof payload !== 'object') {
    return next(new Error('Invalid or expired token'))
  }

  const agentId = (payload as { agentId?: string }).agentId
  if (!agentId) {
    return next(new Error('Invalid token payload'))
  }

  socket.data.agentId = agentId
  next()
}
