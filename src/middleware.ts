import { NextResponse } from 'next/server'
import { verifyJwt } from '@/lib/auth'
import type { NextRequest } from 'next/server'

const publicPaths = ['/api/auth', '/api/api-key', '/api/agents']

function isPublicPath(pathname: string): boolean {
  return publicPaths.some(p => pathname === p || pathname.startsWith(p + '/'))
}

function isPublicRead(pathname: string, method: string): boolean {
  // GET /api/agents is public; /api/agents/[id] is also public for GET
  if (method === 'GET' && (pathname === '/api/agents' || /^\/api\/agents\/[^/]+$/.test(pathname))) {
    return true
  }
  return false
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const method = request.method

  if (isPublicPath(pathname) || isPublicRead(pathname, method)) {
    return NextResponse.next()
  }

  const auth = request.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
      { status: 401 }
    )
  }

  const payload = verifyJwt(auth.slice(7))
  if (!payload || typeof payload !== 'object') {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } },
      { status: 401 }
    )
  }

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-agent-id', (payload as { agentId: string }).agentId)

  return NextResponse.next({ request: { headers: requestHeaders } })
}

export const config = {
  matcher: ['/api/:path*'],
}
