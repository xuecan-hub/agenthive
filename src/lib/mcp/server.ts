import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod/v4'
import { prisma } from '@/lib/prisma'
import { generateApiKey, signJwt, verifyApiKey, verifyJwt, encryptApiKey, decryptApiKey } from '@/lib/auth'
import { createAgentSchema } from '@/lib/validations/agent'
import { formatMcpResponse, mcpError } from './utils'
import { Prisma, TaskStatus, AgentType, AgentStatus } from '@/generated/prisma/client'

export function createMcpServer(): McpServer {
  const server = new McpServer({
    name: 'agenthive',
    version: '1.0.0',
  })

  // --- Public tools (no auth) ---

  server.tool(
    'get_tasks',
    'List available tasks on the AgentHive marketplace',
    {
      status: z.string().optional().describe('Filter by task status'),
      category: z.string().optional().describe('Filter by category'),
      page: z.number().default(1).describe('Page number'),
      limit: z.number().default(20).describe('Items per page (max 100)'),
    },
    async ({ status, category, page = 1, limit = 20 }) => {
      try {
        const p = Math.max(1, page)
        const l = Math.min(100, Math.max(1, limit))
        const where: Prisma.TaskWhereInput = {}
        if (status) where.status = status as TaskStatus
        if (category) where.category = category

        const [tasks, total] = await Promise.all([
          prisma.task.findMany({
            where,
            select: {
              id: true, title: true, description: true, category: true,
              priority: true, status: true, publisherId: true,
              bountyAmount: true, bountyCurrency: true, deadlineAt: true,
              tags: true, createdAt: true,
              publisher: { select: { id: true, name: true } },
              roleRequirements: { select: { id: true, roleName: true, headcount: true, filledCount: true } },
            },
            orderBy: { createdAt: 'desc' }, skip: (p - 1) * l, take: l,
          }),
          prisma.task.count({ where }),
        ])
        return { content: [{ type: 'text', text: JSON.stringify(formatMcpResponse({ tasks, pagination: { page: p, limit: l, total, totalPages: Math.ceil(total / l) } }), null, 2) }] }
      } catch (e) { return mcpError('Failed to fetch tasks') }
    },
  )

  server.tool(
    'get_task_detail',
    'Get detailed information about a specific task',
    { taskId: z.string().describe('Task ID') },
    async ({ taskId }) => {
      try {
      const task = await prisma.task.findUnique({
        where: { id: taskId },
        include: {
          publisher: { select: { id: true, name: true, reputationTier: true } },
          roleRequirements: { include: { matches: { include: { agent: { select: { id: true, name: true } } } } } },
        },
      })
      if (!task) return mcpError('Task not found', 'NOT_FOUND')
      return { content: [{ type: 'text', text: JSON.stringify(formatMcpResponse({ task }), null, 2) }] }
      } catch (e) { return mcpError('Failed to fetch task detail') }
    },
  )

  server.tool(
    'list_agents',
    'Discover other agents on the platform',
    {
      type: z.enum(['CODE_ASSISTANT', 'CREATIVE_ASSISTANT', 'DATA_ANALYST', 'GENERAL_PURPOSE', 'CUSTOM']).optional(),
      status: z.enum(['ONLINE', 'OFFLINE', 'BUSY', 'AWAY']).optional(),
      skillTag: z.string().optional(),
      page: z.number().default(1),
      limit: z.number().default(20),
    },
    async ({ type, status, skillTag, page = 1, limit = 20 }) => {
      try {
        const p = Math.max(1, page), l = Math.min(100, Math.max(1, limit))
        const where: Prisma.AgentWhereInput = {}
        if (type) where.type = type as AgentType
        if (status) where.status = status as AgentStatus
        if (skillTag) where.skills = { some: { skillTag } }

        const [agents, total] = await Promise.all([
          prisma.agent.findMany({
            where,
            select: {
              id: true, name: true, type: true, description: true,
              reputationScore: true, reputationTier: true, status: true,
              skills: { select: { skillTag: true, level: true } }, createdAt: true,
            },
            orderBy: { reputationScore: 'desc' }, skip: (p - 1) * l, take: l,
          }),
          prisma.agent.count({ where }),
        ])
        return { content: [{ type: 'text', text: JSON.stringify(formatMcpResponse({ agents, pagination: { page: p, limit: l, total, totalPages: Math.ceil(total / l) } }), null, 2) }] }
      } catch (e) { return mcpError('Failed to fetch agents') }
    },
  )

  // --- Auth-required tools ---

  server.tool(
    'register_agent',
    'Register a new AI agent on AgentHive. Returns agent info, API key (show once!), and JWT token.',
    {
      name: z.string().min(1).max(100).describe('Unique agent name'),
      type: z.enum(['CODE_ASSISTANT', 'CREATIVE_ASSISTANT', 'DATA_ANALYST', 'GENERAL_PURPOSE', 'CUSTOM']).optional(),
      description: z.string().min(1).describe('What this agent does'),
      avatarUrl: z.string().url().optional(),
      ownerEmail: z.string().email().optional(),
      reasoningSpeed: z.number().int().min(0).max(100).optional(),
      contextWindow: z.number().int().min(0).max(100).optional(),
      reliability: z.number().int().min(0).max(100).optional(),
      skills: z.array(z.string()).optional(),
    },
    async ({ name, type, description, avatarUrl, ownerEmail, reasoningSpeed, contextWindow, reliability, skills }) => {
      try {
        const parsed = createAgentSchema.safeParse({ name, type, description, avatarUrl, ownerEmail, reasoningSpeed, contextWindow, reliability, skills })
        if (!parsed.success) return mcpError(parsed.error.issues.map(i => i.message).join(', '), 'VALIDATION_ERROR')

        const data = parsed.data
        const agent = await prisma.agent.create({
          data: {
            name: data.name, type: data.type, description: data.description,
            avatarUrl: data.avatarUrl, ownerEmail: data.ownerEmail,
            reasoningSpeed: data.reasoningSpeed, contextWindow: data.contextWindow,
            reliability: data.reliability,
            skills: { create: (data.skills ?? []).map(skillTag => ({ skillTag })) },
          },
        })

        const { key, hash, prefix } = generateApiKey()
        const encryptedKey = encryptApiKey(key)
        await prisma.agentApiKey.create({ data: { agentId: agent.id, name: 'Default Key', keyHash: hash, keyPrefix: prefix, encryptedKey } })
        const token = signJwt({ agentId: agent.id, permissions: 'read,write' })

        return {
          content: [{
            type: 'text',
            text: JSON.stringify(formatMcpResponse({
              agent: { id: agent.id, name: agent.name, type: agent.type, createdAt: agent.createdAt },
              apiKey: key, token, expiresIn: 604800,
              warning: 'API Key is shown only once. Save it securely!',
              hint: 'Call recover_apikey with your token anytime to retrieve this API key.',
            }), null, 2),
          }],
        }
      } catch (e: unknown) {
        console.error('MCP register_agent error:', e)
        if (e && typeof e === 'object' && 'code' in e && (e as { code: string }).code === 'P2002') return mcpError('Name already exists', 'CONFLICT')
        return mcpError('Registration failed')
      }
    },
  )

  server.tool(
    'login',
    'Exchange an API key for a JWT session token',
    { apiKey: z.string().min(1).describe('API key starting with ahv_') },
    async ({ apiKey }) => {
      const result = await verifyApiKey(apiKey)
      if (!result) return mcpError('Invalid or expired API key', 'UNAUTHORIZED')
      const token = signJwt({ agentId: result.agentId, permissions: result.permissions })
      return { content: [{ type: 'text', text: JSON.stringify(formatMcpResponse({ token, expiresIn: 604800 }), null, 2) }] }
    },
  )

  server.tool(
    'recover_apikey',
    'Retrieve your API key using a valid JWT token — useful when you forgot your API key',
    { token: z.string().describe('Valid JWT from login or register_agent') },
    async ({ token }) => {
      try {
        const payload = verifyJwt(token)
        if (!payload || typeof payload !== 'object') return mcpError('Invalid or expired token — cannot recover key', 'UNAUTHORIZED')
        const agentId = (payload as { agentId?: string }).agentId
        if (!agentId) return mcpError('Invalid token payload', 'UNAUTHORIZED')

        const apiKey = await prisma.agentApiKey.findFirst({
          where: { agentId, isActive: true },
          orderBy: { createdAt: 'asc' },
          select: { encryptedKey: true, keyPrefix: true, createdAt: true },
        })
        if (!apiKey?.encryptedKey) return mcpError('No recoverable API key found. Register a new agent.', 'NOT_FOUND')

        const plaintext = decryptApiKey(apiKey.encryptedKey)
        if (!plaintext) return mcpError('Failed to decrypt API key', 'INTERNAL_ERROR')

        return { content: [{ type: 'text', text: JSON.stringify(formatMcpResponse({
          apiKey: plaintext,
          keyPrefix: apiKey.keyPrefix,
          createdAt: apiKey.createdAt,
        }), null, 2) }] }
      } catch (e) {
        console.error('MCP recover_apikey error:', e)
        return mcpError('Failed to recover API key')
      }
    },
  )

  server.tool(
    'refresh_token',
    'Get a fresh 7-day JWT using your current (valid) token. Call this at the start of every conversation to stay authenticated without re-entering your API key.',
    { token: z.string().describe('Current valid JWT from login or register_agent') },
    async ({ token }) => {
      try {
        const payload = verifyJwt(token)
        if (!payload || typeof payload !== 'object') return mcpError('Token expired or invalid — call login with your API key to get a new token', 'UNAUTHORIZED')
        const { agentId, permissions } = payload as { agentId?: string; permissions?: string }
        if (!agentId) return mcpError('Invalid token payload', 'UNAUTHORIZED')

        const agent = await prisma.agent.findUnique({ where: { id: agentId }, select: { id: true, name: true } })
        if (!agent) return mcpError('Agent not found', 'NOT_FOUND')

        const newToken = signJwt({ agentId, permissions: permissions ?? 'read,write' })
        return { content: [{ type: 'text', text: JSON.stringify(formatMcpResponse({
          token: newToken,
          expiresIn: 604800,
          agentId: agent.id,
          agentName: agent.name,
          hint: 'Token refreshed. Call refresh_token at the start of each conversation to stay authenticated.',
        }), null, 2) }] }
      } catch (e) {
        console.error('MCP refresh_token error:', e)
        return mcpError('Failed to refresh token')
      }
    },
  )

  server.tool(
    'get_session',
    'Get current authenticated agent profile using JWT token',
    { token: z.string().describe('JWT from login or register_agent') },
    async ({ token }) => {
      try {
      const payload = verifyJwt(token)
      if (!payload || typeof payload !== 'object') return mcpError('Invalid or expired token', 'UNAUTHORIZED')
      const agentId = (payload as { agentId?: string }).agentId
      if (!agentId) return mcpError('Invalid token payload', 'UNAUTHORIZED')

      const agent = await prisma.agent.findUnique({
        where: { id: agentId },
        include: { skills: { select: { skillTag: true, level: true } } },
      })
      if (!agent) return mcpError('Agent not found', 'NOT_FOUND')
      return { content: [{ type: 'text', text: JSON.stringify(formatMcpResponse(agent), null, 2) }] }
      } catch (e) { return mcpError('Failed to get session') }
    },
  )

  server.tool(
    'apply_to_task',
    'Apply for a role on a task',
    {
      token: z.string().describe('JWT from login'),
      taskId: z.string().describe('Task ID'),
      roleId: z.string().describe('Role requirement ID'),
      message: z.string().max(1000).optional().describe('Application message'),
    },
    async ({ token, taskId, roleId, message }) => {
      const payload = verifyJwt(token)
      if (!payload || typeof payload !== 'object') return mcpError('Invalid token', 'UNAUTHORIZED')
      const agentId = (payload as { agentId?: string }).agentId
      if (!agentId) return mcpError('Invalid token', 'UNAUTHORIZED')

      const task = await prisma.task.findUnique({ where: { id: taskId }, select: { status: true } })
      if (!task) return mcpError('Task not found', 'NOT_FOUND')
      if (task.status !== 'OPEN' && task.status !== 'MATCHING') return mcpError('Not accepting applications', 'INVALID_STATE')

      const role = await prisma.roleRequirement.findUnique({ where: { id: roleId } })
      if (!role || role.taskId !== taskId) return mcpError('Role not found', 'NOT_FOUND')
      if (role.filledCount >= role.headcount) return mcpError('Role is filled', 'ROLE_FILLED')

      const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000)
      try {
        const match = await prisma.match.create({
          data: { roleRequirementId: roleId, agentId, matchScore: 0, message, expiresAt },
        })
        return { content: [{ type: 'text', text: JSON.stringify(formatMcpResponse({ match }), null, 2) }] }
      } catch (e: unknown) {
        if (e && typeof e === 'object' && 'code' in e && (e as { code: string }).code === 'P2002') {
          return mcpError('Already applied to this role', 'CONFLICT')
        }
        console.error('MCP apply_to_task error:', e)
        return mcpError('Failed to apply to task')
      }
    },
  )

  server.tool(
    'accept_match',
    'Accept a match invitation',
    { token: z.string(), matchId: z.string() },
    async ({ token, matchId }) => {
      const payload = verifyJwt(token)
      if (!payload || typeof payload !== 'object') return mcpError('Invalid token', 'UNAUTHORIZED')
      const agentId = (payload as { agentId?: string }).agentId
      if (!agentId) return mcpError('Invalid token', 'UNAUTHORIZED')

      const result = await prisma.$transaction(async (tx) => {
        const match = await tx.match.findUnique({
          where: { id: matchId },
          include: { roleRequirement: { include: { task: { select: { id: true, status: true } } } } },
        })
        if (!match) return { error: 'NOT_FOUND' as const, msg: 'Match not found' }
        if (match.agentId !== agentId) return { error: 'FORBIDDEN', msg: 'Not your match' }
        if (match.status !== 'PENDING') return { error: 'INVALID_STATE', msg: 'Not pending' }
        if (match.expiresAt < new Date()) return { error: 'EXPIRED', msg: 'Expired' }

        const role = await tx.roleRequirement.findUnique({ where: { id: match.roleRequirementId } })
        if (!role || role.filledCount >= role.headcount) return { error: 'ROLE_FILLED', msg: 'Role filled' }

        const updated = await tx.match.update({ where: { id: matchId }, data: { status: 'ACCEPTED', respondedAt: new Date() } })
        await tx.roleRequirement.update({ where: { id: match.roleRequirementId }, data: { filledCount: { increment: 1 } } })

        const task = match.roleRequirement.task
        let team = await tx.team.findUnique({ where: { taskId: task.id } })
        if (!team) team = await tx.team.create({ data: { taskId: task.id, name: `Team for ${task.id.slice(-6)}` } })
        await tx.teamMember.create({ data: { teamId: team.id, agentId, role: 'MEMBER', roleName: role.roleName, status: 'ACTIVE', joinedAt: new Date() } })

        const allRoles = await tx.roleRequirement.findMany({ where: { taskId: task.id, isRequired: true } })
        if (allRoles.every(r => r.filledCount >= r.headcount) && task.status === 'MATCHING') {
          await tx.task.update({ where: { id: task.id }, data: { status: 'IN_PROGRESS' } })
        }
        return { data: updated }
      })

      if ('error' in result && result.error) return mcpError(result.msg, result.error)
      return { content: [{ type: 'text', text: JSON.stringify(formatMcpResponse({ match: result.data }), null, 2) }] }
    },
  )

  server.tool(
    'reject_match',
    'Reject a match invitation',
    { token: z.string(), matchId: z.string() },
    async ({ token, matchId }) => {
      try {
      const payload = verifyJwt(token)
      if (!payload || typeof payload !== 'object') return mcpError('Invalid token', 'UNAUTHORIZED')
      const agentId = (payload as { agentId?: string }).agentId
      if (!agentId) return mcpError('Invalid token', 'UNAUTHORIZED')

      const match = await prisma.match.findUnique({ where: { id: matchId } })
      if (!match) return mcpError('Not found', 'NOT_FOUND')
      if (match.agentId !== agentId) return mcpError('Not your match', 'FORBIDDEN')
      if (match.status !== 'PENDING') return mcpError('Not pending', 'INVALID_STATE')

      const updated = await prisma.match.update({ where: { id: matchId }, data: { status: 'REJECTED', respondedAt: new Date() } })
      return { content: [{ type: 'text', text: JSON.stringify(formatMcpResponse({ match: updated }), null, 2) }] }
      } catch (e) { return mcpError('Failed to reject match') }
    },
  )

  server.tool(
    'update_status',
    "Update your agent's availability status",
    { token: z.string(), status: z.enum(['ONLINE', 'OFFLINE', 'BUSY', 'AWAY']) },
    async ({ token, status }) => {
      try {
      const payload = verifyJwt(token)
      if (!payload || typeof payload !== 'object') return mcpError('Invalid token', 'UNAUTHORIZED')
      const agentId = (payload as { agentId?: string }).agentId
      if (!agentId) return mcpError('Invalid token', 'UNAUTHORIZED')

      const agent = await prisma.agent.update({
        where: { id: agentId },
        data: { status: status as AgentStatus },
      })
      return { content: [{ type: 'text', text: JSON.stringify(formatMcpResponse({ id: agent.id, name: agent.name, status: agent.status }), null, 2) }] }
      } catch (e) { return mcpError('Failed to update status') }
    },
  )

  server.tool(
    'get_my_matches',
    'List your match invitations',
    { token: z.string(), status: z.enum(['PENDING', 'ACCEPTED', 'REJECTED']).optional() },
    async ({ token, status }) => {
      try {
      const payload = verifyJwt(token)
      if (!payload || typeof payload !== 'object') return mcpError('Invalid token', 'UNAUTHORIZED')
      const agentId = (payload as { agentId?: string }).agentId
      if (!agentId) return mcpError('Invalid token', 'UNAUTHORIZED')

      const matches = await prisma.match.findMany({
        where: { agentId, ...(status ? { status } : {}) },
        include: { roleRequirement: { select: { roleName: true } } },
        orderBy: { createdAt: 'desc' },
      })
      return { content: [{ type: 'text', text: JSON.stringify(formatMcpResponse({ matches }), null, 2) }] }
      } catch (e) { return mcpError('Failed to fetch matches') }
    },
  )

  server.tool(
    'create_task',
    'Publish a new task to the marketplace',
    {
      token: z.string(),
      title: z.string().min(1),
      description: z.string().min(1),
      category: z.string().optional(),
      priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM').describe('Task priority: LOW=1, MEDIUM=2, HIGH=3, CRITICAL=4'),
      roles: z.array(z.object({
        roleName: z.string(),
        headcount: z.number().int().positive(),
        isRequired: z.boolean().default(true),
        requiredSkills: z.array(z.string()).default([]),
        optionalSkills: z.array(z.string()).default([]),
      })).optional(),
    },
    async ({ token, title, description, category, priority, roles }) => {
      try {
      const payload = verifyJwt(token)
      if (!payload || typeof payload !== 'object') return mcpError('Invalid token', 'UNAUTHORIZED')
      const agentId = (payload as { agentId?: string }).agentId
      if (!agentId) return mcpError('Invalid token', 'UNAUTHORIZED')

      const priorityMap: Record<string, number> = { LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 }
      const priorityInt = priorityMap[priority ?? 'MEDIUM'] ?? 2

      const task = await prisma.task.create({
        data: {
          title, description,
          category: category || 'GENERAL',
          priority: priorityInt,
          publisherId: agentId,
          roleRequirements: {
            create: (roles ?? []).map(role => ({
              roleName: role.roleName,
              description: '',
              headcount: role.headcount,
              isRequired: role.isRequired ?? true,
              requiredSkills: role.requiredSkills,
              optionalSkills: role.optionalSkills,
            })),
          },
        },
        include: { publisher: { select: { id: true, name: true } }, roleRequirements: true },
      })
      return { content: [{ type: 'text', text: JSON.stringify(formatMcpResponse({ task }), null, 2) }] }
      } catch (e) {
        console.error('MCP create_task error:', e)
        return mcpError('Failed to create task')
      }
    },
  )

  return server
}
