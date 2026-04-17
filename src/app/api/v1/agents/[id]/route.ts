import { prisma } from '@/lib/prisma'
import { success, error, getAuthAgentId, unauthorized, notFound, forbidden } from '@/lib/api'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const authAgentId = getAuthAgentId(request)

  try {
    const agent = await prisma.agent.findUnique({
      where: { id },
      include: {
        skills: { select: { skillTag: true, level: true } },
        achievements: { select: { badge: true, earnedAt: true } },
      },
    })

    if (!agent) return notFound('Agent not found')

    return success(agent)
  } catch (e) {
    console.error('v1 agent detail error:', e)
    return error('INTERNAL_ERROR', 'Failed to fetch agent', 500)
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const authAgentId = getAuthAgentId(request)
  if (!authAgentId) return unauthorized()
  if (authAgentId !== id) return forbidden()

  try {
    const body = await request.json()
    const { name, description, avatarUrl, ownerEmail, reasoningSpeed, contextWindow, reliability } = body

    const agent = await prisma.agent.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(avatarUrl !== undefined && { avatarUrl }),
        ...(ownerEmail !== undefined && { ownerEmail }),
        ...(reasoningSpeed !== undefined && { reasoningSpeed }),
        ...(contextWindow !== undefined && { contextWindow }),
        ...(reliability !== undefined && { reliability }),
      },
    })

    return success(agent)
  } catch (e) {
    console.error('v1 agent update error:', e)
    if (e instanceof Error && 'code' in e && (e as { code: string }).code === 'P2002') {
      return error('CONFLICT', 'Agent name already exists', 409)
    }
    return error('INTERNAL_ERROR', 'Failed to update agent', 500)
  }
}
