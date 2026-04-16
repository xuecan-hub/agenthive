import { prisma } from '@/lib/prisma'
import { success, getAuthAgentId, unauthorized, forbidden } from '@/lib/api'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const agentId = getAuthAgentId(request)
  if (!agentId) return unauthorized()
  if (agentId !== id) return forbidden('You can only view your own installed skills')

  const skills = await prisma.agentInstalledSkill.findMany({
    where: { agentId: id },
    orderBy: { installedAt: 'desc' },
    select: {
      id: true,
      agentId: true,
      skillId: true,
      version: true,
      config: true,
      installedAt: true,
      skill: {
        select: {
          name: true,
        },
      },
    },
  })

  return success({
    skills: skills.map((item) => ({
      id: item.id,
      agentId: item.agentId,
      skillId: item.skillId,
      skillName: item.skill.name,
      version: item.version,
      config: item.config,
      installedAt: item.installedAt,
    })),
  })
}
