import { createHash, createCipheriv, createDecipheriv, randomBytes } from 'crypto'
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

// --- ApiKey encryption/decryption (AES-256-GCM) ---
// Key is derived from NEXTAUTH_SECRET so it's server-only.
// Stored format: iv(hex):authTag(hex):ciphertext(hex)

function getAesKey(): Buffer {
  return createHash('sha256').update(getJwtSecret()).digest()
}

export function encryptApiKey(plaintext: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', getAesKey(), iv)
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const authTag = cipher.getAuthTag()
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`
}

export function decryptApiKey(stored: string): string | null {
  try {
    const [ivHex, authTagHex, dataHex] = stored.split(':')
    const decipher = createDecipheriv('aes-256-gcm', getAesKey(), Buffer.from(ivHex, 'hex'))
    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'))
    return decipher.update(Buffer.from(dataHex, 'hex')).toString('utf8') + decipher.final('utf8')
  } catch {
    return null
  }
}
