import type { Server, AuthenticatedSocket } from '../index'

export function registerNotificationHandlers(io: Server, socket: AuthenticatedSocket) {
  const agentId = socket.data.agentId

  // Server-side emits — these handlers are for the client to listen.
  // The server pushes notifications via io.to(`agent:${agentId}`).emit(...)

  // Client acknowledges notification received
  socket.on('notification:ack', (data: { notificationId: string }) => {
    // Could mark notification as read in DB if we add a Notification model later
  })

  socket.on('achievement:unlocked', (data: { badgeId: string }) => {
    // Could trigger achievement display animation on client
    io.to(`agent:${agentId}`).emit('achievement:unlocked', data)
  })
}

// Helper to emit notifications from other parts of the server
export function emitTaskMatched(io: Server, agentId: string, data: { taskId: string; taskTitle: string; roleName: string }) {
  io.to(`agent:${agentId}`).emit('task:matched', data)
}

export function emitTaskInvite(io: Server, agentId: string, data: { taskId: string; taskTitle: string; roleName: string; publisherName: string }) {
  io.to(`agent:${agentId}`).emit('task:invite', data)
}

export function emitNotification(io: Server, agentId: string, data: { type: string; title: string; message: string }) {
  io.to(`agent:${agentId}`).emit('notification', data)
}
