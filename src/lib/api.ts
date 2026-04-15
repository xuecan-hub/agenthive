import { NextResponse } from 'next/server'
import { verifyJwt } from './auth'

export function success(data: unknown, status = 200) {
  return NextResponse.json({ success: true, data }, { status })
}

export function error(code: string, message: string, status = 400) {
  return NextResponse.json({ success: false, error: { code, message } }, { status })
}

export function unauthorized(message = 'Authentication required') {
  return error('UNAUTHORIZED', message, 401)
}

export function forbidden(message = 'Access denied') {
  return error('FORBIDDEN', message, 403)
}

export function notFound(message = 'Resource not found') {
  return error('NOT_FOUND', message, 404)
}

export function getAuthAgentId(request: Request): string | null {
  // Prefer x-agent-id set by middleware (avoids re-verifying JWT)
  const middlewareId = request.headers.get('x-agent-id')
  if (middlewareId) return middlewareId

  // Fallback: parse JWT directly (for routes where middleware didn't run)
  const auth = request.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) return null
  const payload = verifyJwt(auth.slice(7))
  if (!payload || typeof payload !== 'object') return null
  return (payload as { agentId?: string }).agentId ?? null
}
