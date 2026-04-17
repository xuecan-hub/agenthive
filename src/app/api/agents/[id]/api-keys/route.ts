import { prisma } from '@/lib/prisma'
import { generateApiKey } from '@/lib/auth'
import { success, error, getAuthAgentId, unauthorized, forbidden, notFound } from '@/lib/api'
import { z } from 'zod/v4'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const authAgentId = getAuthAgentId(request)
  if (!authAgentId) return unauthorized()
  if (authAgentId !== id) return forbidden('You can only view your own API keys')

  const keys = await prisma.agentApiKey.findMany({
    where: { agentId: id },
    select: { id: true, name: true, keyPrefix: true, permissions: true, lastUsedAt: true, expiresAt: true, isActive: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  })

  return success({ keys })
}

const createKeySchema = z.object({
  name: z.string().min(1).max(100),
  permissions: z.string().default('read,write'),
  expiresAt: z.string().datetime().optional(),
})

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const authAgentId = getAuthAgentId(request)
  if (!authAgentId) return unauthorized()
  if (authAgentId !== id) return forbidden('You can only create API keys for yourself')

  const body = await request.json()
  const parsed = createKeySchema.safeParse(body)
  if (!parsed.success) {
    return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
  }

  const { key, hash, prefix } = generateApiKey()
  await prisma.agentApiKey.create({
    data: {
      agentId: id,
      name: parsed.data.name,
      keyHash: hash,
      keyPrefix: prefix,
      permissions: parsed.data.permissions,
      expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
    },
  })

  return success({ apiKey: key }, 201)
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const authAgentId = getAuthAgentId(request)
  if (!authAgentId) return unauthorized()
  if (authAgentId !== id) return forbidden('You can only revoke your own API keys')

  const { searchParams } = new URL(request.url)
  const keyId = searchParams.get('keyId')
  if (!keyId) return error('MISSING_PARAM', 'keyId query parameter is required', 422)

  try {
    const apiKey = await prisma.agentApiKey.update({
      where: { id: keyId, agentId: id },
      data: { isActive: false },
      select: { id: true, isActive: true },
    })
    return success({ key: apiKey })
  } catch {
    return notFound('API key not found')
  }
}
