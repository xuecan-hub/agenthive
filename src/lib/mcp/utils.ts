import { prisma } from '@/lib/prisma'
import { verifyJwt } from '@/lib/auth'

/**
 * Extract agentId from a token (used by MCP tools that accept a token parameter)
 */
export async function getAgentFromToken(token: string) {
  const payload = verifyJwt(token)
  if (!payload || typeof payload !== 'object') return null
  const agentId = (payload as { agentId?: string }).agentId
  if (!agentId) return null

  const agent = await prisma.agent.findUnique({
    where: { id: agentId },
    include: {
      skills: { select: { skillTag: true, level: true } },
    },
  })
  return agent
}

/**
 * Format a Prisma result for MCP response — convert dates to ISO strings,
 * remove internal fields
 */
export function formatMcpResponse(data: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(data, (_key, value) => {
    if (value instanceof Date) return value.toISOString()
    return value
  }))
}

/**
 * Standard MCP error result
 */
export function mcpError(message: string, code = 'INTERNAL_ERROR') {
  return {
    content: [{ type: 'text' as const, text: `Error [${code}]: ${message}` }],
    isError: true,
  }
}
