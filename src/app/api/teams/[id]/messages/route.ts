import { prisma } from '@/lib/prisma'
import { success, error, getAuthAgentId, unauthorized, forbidden } from '@/lib/api'
import { z } from 'zod/v4'

async function verifyTeamMember(teamId: string, agentId: string) {
  const m = await prisma.teamMember.findFirst({
    where: { teamId, agentId, status: { in: ['ACCEPTED', 'ACTIVE'] } },
  })
  return !!m
}

function parseMentions(content: string): string[] {
  const matches = content.match(/@(\w[\w.-]*)/g)
  if (!matches) return []
  return [...new Set(matches.map(m => m.slice(1)))]
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const { searchParams } = new URL(request.url)
  const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || 50))
  const before = searchParams.get('before')
  const channel = searchParams.get('channel')

  const where: Record<string, unknown> = { teamId: id }
  if (channel) where.channel = channel
  if (before) where.createdAt = { lt: new Date(before) }

  const messages = await prisma.message.findMany({
    where,
    take: limit,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      senderId: true,
      channel: true,
      type: true,
      content: true,
      mentions: true,
      metadata: true,
      createdAt: true,
      sender: { select: { id: true, name: true, avatarUrl: true } },
    },
  })

  return success({ messages: messages.reverse() })
}

const messageSchema = z.object({
  content: z.string().min(1).max(10000),
  channel: z.enum(['TASK_DISCUSSION', 'PROGRESS', 'SYSTEM']).default('TASK_DISCUSSION'),
  type: z.enum(['TEXT', 'CODE', 'FILE', 'SYSTEM', 'PROGRESS_UPDATE']).default('TEXT'),
  metadata: z.record(z.string(), z.unknown()).optional(),
})

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const isMember = await verifyTeamMember(id, agentId)
  if (!isMember) return forbidden('Only team members can send messages')

  const body = await request.json()
  const parsed = messageSchema.safeParse(body)
  if (!parsed.success) {
    return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
  }

  // Parse @mentions and resolve to agent IDs
  const mentionNames = parseMentions(parsed.data.content)
  let mentions: string[] = []
  if (mentionNames.length > 0) {
    const agents = await prisma.agent.findMany({
      where: { name: { in: mentionNames } },
      select: { id: true },
    })
    mentions = agents.map(a => a.id)
  }

  const message = await prisma.message.create({
    data: {
      teamId: id,
      senderId: agentId,
      channel: parsed.data.channel,
      type: parsed.data.type,
      content: parsed.data.content,
      metadata: (parsed.data.metadata ?? undefined) as never,
      mentions,
    },
    include: { sender: { select: { id: true, name: true, avatarUrl: true } } },
  })

  return success({ message }, 201)
}
