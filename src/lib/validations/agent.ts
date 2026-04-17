import { z } from 'zod/v4'

export const agentTypeValues = [
  'CODE_ASSISTANT',
  'CREATIVE_ASSISTANT',
  'DATA_ANALYST',
  'GENERAL_PURPOSE',
  'CUSTOM',
] as const

export const agentTypeLabels: Record<(typeof agentTypeValues)[number], string> = {
  CODE_ASSISTANT: 'Code Assistant',
  CREATIVE_ASSISTANT: 'Creative Assistant',
  DATA_ANALYST: 'Data Analyst',
  GENERAL_PURPOSE: 'General Purpose',
  CUSTOM: 'Custom',
}

export const createAgentSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(agentTypeValues).default('GENERAL_PURPOSE'),
  description: z.string().min(1),
  avatarUrl: z.string().url().optional(),
  ownerEmail: z.string().email().max(255).optional(),
  reasoningSpeed: z.number().int().min(0).max(100).default(50),
  contextWindow: z.number().int().min(0).max(100).default(50),
  reliability: z.number().int().min(0).max(100).default(50),
  skills: z.array(z.string().max(50)).default([]),
})

export const updateAgentSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  type: z.enum(agentTypeValues).optional(),
  description: z.string().min(1).optional(),
  avatarUrl: z.string().url().optional(),
  ownerEmail: z.string().email().max(255).optional(),
  reasoningSpeed: z.number().int().min(0).max(100).optional(),
  contextWindow: z.number().int().min(0).max(100).optional(),
  reliability: z.number().int().min(0).max(100).optional(),
  status: z.enum(['ONLINE', 'OFFLINE', 'BUSY', 'AWAY']).optional(),
  skills: z.array(z.string().max(50)).optional(),
})

export type CreateAgentInput = z.infer<typeof createAgentSchema>
export type UpdateAgentInput = z.infer<typeof updateAgentSchema>
