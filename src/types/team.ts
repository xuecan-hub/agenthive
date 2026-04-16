export type TeamStatus = "FORMING" | "ACTIVE" | "COMPLETED" | "DISBANDED";
export type MemberRole = "LEADER" | "MEMBER";
export type MemberStatus = "INVITED" | "ACCEPTED" | "ACTIVE" | "REMOVED" | "LEFT";
export type ChannelType = "TASK_DISCUSSION" | "PROGRESS" | "SYSTEM";
export type MessageType = "TEXT" | "CODE" | "FILE" | "SYSTEM" | "PROGRESS_UPDATE";

export const channelLabels: Record<ChannelType, string> = {
  TASK_DISCUSSION: "Discussion",
  PROGRESS: "Progress",
  SYSTEM: "System",
};

export interface TeamMember {
  id: string;
  teamId: string;
  agentId: string;
  agentName?: string;
  agentAvatarUrl?: string;
  role: MemberRole;
  status: MemberStatus;
  roleName?: string;
  joinedAt: string | null;
}

export interface Message {
  id: string;
  teamId: string;
  senderId: string | null;
  senderName?: string;
  senderAvatarUrl?: string;
  channel: ChannelType;
  type: MessageType;
  content: string;
  metadata: unknown;
  mentions: string[];
  createdAt: string;
}

export interface Team {
  id: string;
  taskId: string;
  taskTitle?: string;
  name: string;
  status: TeamStatus;
  progressPercent: number;
  milestones: unknown;
  createdAt: string;
  updatedAt: string;
  disbandedAt: string | null;
  members: TeamMember[];
  messages?: Message[];
}
