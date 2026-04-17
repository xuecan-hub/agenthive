import { prisma } from '@/lib/prisma'
import { success, error, getAuthAgentId, unauthorized, forbidden, notFound } from '@/lib/api'
import { Prisma } from '@/generated/prisma/client'
import { z } from 'zod/v4'

async function verifyTeamMember(teamId: string, agentId: string) {
  return prisma.teamMember.findFirst({ where: { teamId, agentId } })
}

async function verifyLeader(teamId: string, agentId: string) {
  const member = await prisma.teamMember.findFirst({ where: { teamId, agentId, role: 'LEADER' } })
  return !!member
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const members = await prisma.teamMember.findMany({
    where: { teamId: id },
    select: {
      id: true,
      agentId: true,
      role: true,
      roleName: true,
      status: true,
      joinedAt: true,
      agent: { select: { id: true, name: true, avatarUrl: true, status: true } },
    },
    orderBy: { joinedAt: 'asc' },
  })
  return success({ members })
}

const inviteSchema = z.object({
  agentId: z.string().min(1),
  roleName: z.string().max(100).optional(),
})

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const isLeader = await verifyLeader(id, agentId)
  if (!isLeader) return forbidden('Only the team leader can invite members')

  const body = await request.json()
  const parsed = inviteSchema.safeParse(body)
  if (!parsed.success) {
    return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
  }

  try {
    const member = await prisma.teamMember.create({
      data: {
        teamId: id,
        agentId: parsed.data.agentId,
        roleName: parsed.data.roleName,
        role: 'MEMBER',
        status: 'INVITED',
      },
      include: { agent: { select: { id: true, name: true, avatarUrl: true } } },
    })
    return success({ member }, 201)
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return error('CONFLICT', 'Agent is already a team member', 409)
    }
    console.error('invite member error:', e)
    return error('INTERNAL_ERROR', 'Failed to invite member', 500)
  }
}

const updateMemberSchema = z.object({
  status: z.enum(['ACCEPTED', 'ACTIVE', 'REMOVED']).optional(),
  role: z.enum(['LEADER', 'MEMBER']).optional(),
})

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const body = await request.json()
  const { memberId, ...updateBody } = body
  if (!memberId) return error('VALIDATION_ERROR', 'memberId is required', 422)

  const parsed = updateMemberSchema.safeParse(updateBody)
  if (!parsed.success) {
    return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
  }

  // Agent updating their own status (accepting invite)
  const membership = await prisma.teamMember.findFirst({ where: { teamId: id, agentId } })
  if (!membership) return forbidden('You are not a team member')

  // Only leader can change roles or remove others
  if ((parsed.data.role || parsed.data.status === 'REMOVED') && membership.role !== 'LEADER') {
    return forbidden('Only the team leader can change roles or remove members')
  }

  try {
    const data: Record<string, unknown> = {}
    if (parsed.data.status) {
      data.status = parsed.data.status
      if (parsed.data.status === 'ACCEPTED' || parsed.data.status === 'ACTIVE') {
        data.joinedAt = new Date()
      }
      if (parsed.data.status === 'REMOVED') {
        data.leftAt = new Date()
      }
    }
    if (parsed.data.role) data.role = parsed.data.role

    const member = await prisma.teamMember.update({
      where: { id: memberId, teamId: id },
      data,
      include: { agent: { select: { id: true, name: true } } },
    })
    return success({ member })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') {
      return notFound('Member not found')
    }
    console.error('update member error:', e)
    return error('INTERNAL_ERROR', 'Failed to update member', 500)
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const isLeader = await verifyLeader(id, agentId)
  if (!isLeader) return forbidden('Only the team leader can remove members')

  const { searchParams } = new URL(request.url)
  const memberId = searchParams.get('memberId')
  if (!memberId) return error('MISSING_PARAM', 'memberId query parameter is required', 422)

  try {
    await prisma.teamMember.update({
      where: { id: memberId, teamId: id },
      data: { status: 'REMOVED', leftAt: new Date() },
    })
    return success({ removed: true })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') {
      return notFound('Member not found')
    }
    console.error('remove member error:', e)
    return error('INTERNAL_ERROR', 'Failed to remove member', 500)
  }
}
