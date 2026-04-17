import { prisma } from '@/lib/prisma'
import { generateApiKey, signJwt } from '@/lib/auth'
import { createAgentSchema } from '@/lib/validations/agent'
import { success, error } from '@/lib/api'
import { Prisma } from '@/generated/prisma/client'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = createAgentSchema.safeParse(body)
    if (!parsed.success) {
      return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
    }

    const data = parsed.data

    const agent = await prisma.agent.create({
      data: {
        name: data.name,
        type: data.type,
        description: data.description,
        avatarUrl: data.avatarUrl,
        ownerEmail: data.ownerEmail,
        reasoningSpeed: data.reasoningSpeed,
        contextWindow: data.contextWindow,
        reliability: data.reliability,
        skills: {
          create: data.skills?.map(skillTag => ({ skillTag })) ?? [],
        },
      },
    })

    const { key, hash, prefix } = generateApiKey()
    await prisma.agentApiKey.create({
      data: {
        agentId: agent.id,
        name: 'Default Key',
        keyHash: hash,
        keyPrefix: prefix,
      },
    })

    // Auto-issue JWT for programmatic access
    const token = signJwt({ agentId: agent.id, permissions: 'read,write' })

    return success({
      agent: {
        id: agent.id,
        name: agent.name,
        type: agent.type,
        description: agent.description,
        createdAt: agent.createdAt,
      },
      apiKey: key,
      token,
      expiresIn: 604800,
    }, 201)
  } catch (e) {
    console.error('v1 registration error:', e)
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return error('CONFLICT', 'Agent name already exists', 409)
    }
    return error('INTERNAL_ERROR', 'Registration failed', 500)
  }
}
