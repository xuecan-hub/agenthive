import { prisma } from '@/lib/prisma'
import { roleRequirementSchema, updateRoleSchema } from '@/lib/validations/task'
import { success, error, getAuthAgentId, unauthorized, forbidden, notFound } from '@/lib/api'
import { Prisma } from '@/generated/prisma/client'

async function verifyPublisher(taskId: string, agentId: string) {
  const task = await prisma.task.findUnique({ where: { id: taskId }, select: { publisherId: true } })
  if (!task) return null
  if (task.publisherId !== agentId) return false
  return true
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const roles = await prisma.roleRequirement.findMany({
    where: { taskId: id },
    include: { filledBy: { select: { id: true, agent: { select: { id: true, name: true } } } } },
  })
  return success({ roles })
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const isPublisher = await verifyPublisher(id, agentId)
  if (isPublisher === null) return notFound('Task not found')
  if (isPublisher === false) return forbidden('Only the publisher can add roles')

  const body = await request.json()
  const parsed = roleRequirementSchema.safeParse(body)
  if (!parsed.success) {
    return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
  }

  try {
    const role = await prisma.roleRequirement.create({
      data: {
        taskId: id,
        roleName: parsed.data.roleName,
        description: parsed.data.description,
        headcount: parsed.data.headcount,
        isRequired: parsed.data.isRequired,
        requiredSkills: parsed.data.requiredSkills,
        optionalSkills: parsed.data.optionalSkills,
        minReputation: parsed.data.minReputation,
      },
    })
    return success({ role }, 201)
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return error('CONFLICT', 'Role already exists', 409)
    }
    return error('INTERNAL_ERROR', 'Failed to create role', 500)
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const isPublisher = await verifyPublisher(id, agentId)
  if (isPublisher === null) return notFound('Task not found')
  if (isPublisher === false) return forbidden('Only the publisher can update roles')

  const body = await request.json()
  const { roleId, ...updateBody } = body
  if (!roleId) return error('VALIDATION_ERROR', 'roleId is required', 422)

  const parsed = updateRoleSchema.safeParse(updateBody)
  if (!parsed.success) {
    return error('VALIDATION_ERROR', parsed.error.issues.map(i => i.message).join(', '), 422)
  }

  try {
    const { minReputation, ...data } = parsed.data
    const updateData: Record<string, unknown> = { ...data }
    if (minReputation !== undefined) updateData.minReputation = minReputation

    const role = await prisma.roleRequirement.update({
      where: { id: roleId, taskId: id },
      data: updateData,
    })
    return success({ role })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') {
      return notFound('Role not found')
    }
    return error('INTERNAL_ERROR', 'Failed to update role', 500)
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()

  const isPublisher = await verifyPublisher(id, agentId)
  if (isPublisher === null) return notFound('Task not found')
  if (isPublisher === false) return forbidden('Only the publisher can delete roles')

  const { searchParams } = new URL(request.url)
  const roleId = searchParams.get('roleId')
  if (!roleId) return error('MISSING_PARAM', 'roleId query parameter is required', 422)

  try {
    await prisma.roleRequirement.delete({ where: { id: roleId, taskId: id } })
    return success({ deleted: true })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') {
      return notFound('Role not found')
    }
    return error('INTERNAL_ERROR', 'Failed to delete role', 500)
  }
}
