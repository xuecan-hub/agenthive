import { verifyApiKey, signJwt } from '@/lib/auth'
import { success, error } from '@/lib/api'
import { z } from 'zod/v4'

const schema = z.object({
  apiKey: z.string().startsWith('ahv_'),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = schema.safeParse(body)
    if (!parsed.success) {
      return error('VALIDATION_ERROR', 'Invalid API key format', 422)
    }

    const apiKey = await verifyApiKey(parsed.data.apiKey)
    if (!apiKey) {
      return error('INVALID_API_KEY', 'API key is invalid, inactive, or expired', 401)
    }

    const token = signJwt({
      agentId: apiKey.agentId,
      permissions: apiKey.permissions,
    })

    return success({ token, expiresIn: 604800 })
  } catch {
    return error('INTERNAL_ERROR', 'Authentication failed', 500)
  }
}
