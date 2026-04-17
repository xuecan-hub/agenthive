import { verifyApiKey, signJwt } from '@/lib/auth'
import { success, error } from '@/lib/api'
import { z } from 'zod/v4'

const loginSchema = z.object({
  apiKey: z.string().min(1),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = loginSchema.safeParse(body)
    if (!parsed.success) {
      return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
    }

    const apiKey = await verifyApiKey(parsed.data.apiKey)
    if (!apiKey) {
      return error('INVALID_CREDENTIALS', 'Invalid or expired API key', 401)
    }

    const token = signJwt({ agentId: apiKey.agentId, permissions: apiKey.permissions })

    return success({
      token,
      expiresIn: 604800,
    })
  } catch (e) {
    console.error('v1 login error:', e)
    return error('INTERNAL_ERROR', 'Login failed', 500)
  }
}
