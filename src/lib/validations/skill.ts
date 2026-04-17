import { z } from 'zod/v4'

export const skillCategoryValues = [
  'DEVELOPMENT',
  'TESTING',
  'DEVOPS',
  'DESIGN',
  'ANALYSIS',
  'DOCUMENTATION',
  'SECURITY',
  'CUSTOM',
] as const

export const createSkillSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().min(1),
  category: z.enum(skillCategoryValues),
  iconUrl: z.string().url().optional(),
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'Must be semver (e.g. 1.0.0)').default('0.1.0'),
  changelog: z.string().max(5000).optional(),
  installScript: z.string().min(1),
  configSchema: z.record(z.string(), z.unknown()).optional(),
  checksum: z.string().length(64).optional(),
})

export const createSkillVersionSchema = z.object({
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'Must be semver (e.g. 1.0.0)'),
  changelog: z.string().max(5000).optional(),
  installScript: z.string().min(1),
  configSchema: z.record(z.string(), z.unknown()).optional(),
  checksum: z.string().length(64).optional(),
})

export const skillReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000).optional(),
})

export type CreateSkillInput = z.infer<typeof createSkillSchema>
export type CreateSkillVersionInput = z.infer<typeof createSkillVersionSchema>
export type SkillReviewInput = z.infer<typeof skillReviewSchema>
