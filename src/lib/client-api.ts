const API_BASE = '/api'

export class ApiError extends Error {
  constructor(public code: string, message: string, public status: number) {
    super(message)
  }
}

export async function apiFetch<T = unknown>(
  path: string,
  options?: RequestInit & { token?: string }
): Promise<T> {
  const { token, ...init } = options ?? {}
  const headers = new Headers(init.headers)
  headers.set('Content-Type', 'application/json')
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  } else {
    // Fallback: read token from stored user object
    const stored = typeof window !== 'undefined' ? localStorage.getItem('agenthive_user') : null
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as { token: string }
        if (parsed.token) headers.set('Authorization', `Bearer ${parsed.token}`)
      } catch { /* ignore invalid stored data */ }
    }
  }
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers })
  const body = await res.json()
  if (!body.success) {
    throw new ApiError(body.error?.code ?? 'UNKNOWN', body.error?.message ?? 'Request failed', res.status)
  }
  return body.data as T
}
