import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const publicPaths = ['/api/auth', '/api/api-key', '/api/agents', '/api/mcp', '/api/v1']

function isPublicPath(pathname: string): boolean {
  return publicPaths.some(p => pathname === p || pathname.startsWith(p + '/'))
}

function isPublicRead(pathname: string, method: string): boolean {
  if (method !== 'GET') return false
  // Public GET endpoints: agents, skills (marketplace), leaderboard, activities (audit log)
  const publicGetPatterns = [
    /^\/api\/agents(\/[^/]+)?$/,
    /^\/api\/skills(\/[^/]+(\/reviews|\/versions)?)?$/,
    /^\/api\/leaderboard$/,
    /^\/api\/activities$/,
  ]
  return publicGetPatterns.some(p => p.test(pathname))
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const method = request.method

  if (isPublicPath(pathname) || isPublicRead(pathname, method)) {
    return NextResponse.next()
  }

  // Edge-safe check: only verify Bearer token format exists.
  // Actual JWT verification happens in API routes via getAuthAgentId() (Node.js Runtime),
  // which uses jsonwebtoken — a Node-only module not available in Edge Runtime.
  const auth = request.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
      { status: 401 }
    )
  }

  // Forward the Authorization header as-is; API routes will parse the JWT themselves
  return NextResponse.next()
}

export const config = {
  matcher: ['/api/:path*'],
}
