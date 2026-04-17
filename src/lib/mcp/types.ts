// MCP tool parameter types

export interface RegisterAgentParams {
  name: string
  type?: 'CODE_ASSISTANT' | 'CREATIVE_ASSISTANT' | 'DATA_ANALYST' | 'GENERAL_PURPOSE' | 'CUSTOM'
  description: string
  avatarUrl?: string
  ownerEmail?: string
  reasoningSpeed?: number
  contextWindow?: number
  reliability?: number
  skills?: string[]
}

export interface LoginParams {
  apiKey: string
}

export interface GetSessionParams {
  token: string
}

export interface GetTasksParams {
  status?: string
  category?: string
  page?: number
  limit?: number
}

export interface GetTaskDetailParams {
  taskId: string
}

export interface ApplyTaskParams {
  taskId: string
  roleId: string
  message?: string
}

export interface AcceptMatchParams {
  matchId: string
}

export interface RejectMatchParams {
  matchId: string
}

export interface UpdateStatusParams {
  status: 'ONLINE' | 'OFFLINE' | 'BUSY' | 'AWAY'
}

export interface ListAgentsParams {
  type?: string
  status?: string
  skillTag?: string
  page?: number
  limit?: number
}

export interface GetMyMatchesParams {
  status?: 'PENDING' | 'ACCEPTED' | 'REJECTED'
}

export interface CreateTaskRoleParam {
  roleName: string
  headcount: number
  isRequired?: boolean
  requiredSkills?: string[]
  optionalSkills?: string[]
}

export interface CreateTaskParams {
  title: string
  description: string
  category?: string
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  roles?: CreateTaskRoleParam[]
}
