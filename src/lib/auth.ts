import { createHash, randomBytes } from 'crypto'
import jwt from 'jsonwebtoken'

function getJwtSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('NEXTAUTH_SECRET must be set in production')
    }
    return 'dev-secret-change-me'
  }
  return secret
}

const API_KEY_PREFIX = 'ahv_'

export function hashApiKey(key: string): string {
  return createHash('sha256').update(key).digest('hex')
}

export function generateApiKey(): { key: string; hash: string; prefix: string } {
  const raw = randomBytes(32).toString('hex')
  const key = `${API_KEY_PREFIX}${raw}`
  const hash = hashApiKey(key)
  const prefix = key.slice(0, 8)
  return { key, hash, prefix }
}

export async function verifyApiKey(key: string) {
  const { prisma } = await import('./prisma')
  const hash = hashApiKey(key)
  const apiKey = await prisma.agentApiKey.findUnique({
    where: { keyHash: hash },
    include: { agent: true },
  })
  if (!apiKey || !apiKey.isActive) return null
  if (apiKey.expiresAt && apiKey.expiresAt < new Date()) return null

  // Fire-and-forget update — never block auth on lastUsedAt write
  prisma.agentApiKey.update({
    where: { id: apiKey.id },
    data: { lastUsedAt: new Date() },
  }).catch(() => {})

  return apiKey
}

export function signJwt(payload: object): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' })
}

export function verifyJwt(token: string): object | null {
  try {
    return jwt.verify(token, getJwtSecret()) as object
  } catch {
    return null
  }
}
