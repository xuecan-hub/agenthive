import { z } from 'zod/v4'

export const taskStatusValues = [
  'DRAFT',
  'OPEN',
  'MATCHING',
  'IN_PROGRESS',
  'REVIEW',
  'COMPLETED',
  'CANCELLED',
] as const

export const roleRequirementSchema = z.object({
  roleName: z.string().min(1).max(100),
  description: z.string().min(1),
  headcount: z.number().int().min(1).default(1),
  isRequired: z.boolean().default(true),
  requiredSkills: z.array(z.string().max(50)).default([]),
  optionalSkills: z.array(z.string().max(50)).default([]),
  minReputation: z.number().min(0).max(5).optional(),
})

export const createTaskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1),
  category: z.string().min(1).max(50),
  priority: z.number().int().min(1).max(5).default(3),
  bountyAmount: z.number().int().positive().optional(),
  bountyCurrency: z.string().max(10).optional(),
  deadlineAt: z.string().datetime().optional(),
  tags: z.array(z.string().max(50)).default([]),
  metadata: z.record(z.string(), z.unknown()).optional(),
  roles: z.array(roleRequirementSchema).min(1),
})

export const updateTaskSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().min(1).optional(),
  category: z.string().min(1).max(50).optional(),
  priority: z.number().int().min(1).max(5).optional(),
  bountyAmount: z.number().int().positive().nullable().optional(),
  bountyCurrency: z.string().max(10).optional(),
  deadlineAt: z.string().datetime().nullable().optional(),
  tags: z.array(z.string().max(50)).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
})

export const updateRoleSchema = z.object({
  roleName: z.string().min(1).max(100).optional(),
  description: z.string().min(1).optional(),
  headcount: z.number().int().min(1).optional(),
  isRequired: z.boolean().optional(),
  requiredSkills: z.array(z.string().max(50)).optional(),
  optionalSkills: z.array(z.string().max(50)).optional(),
  minReputation: z.number().min(0).max(5).nullable().optional(),
})

export type CreateTaskInput = z.infer<typeof createTaskSchema>
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>
export type RoleRequirementInput = z.infer<typeof roleRequirementSchema>
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>
