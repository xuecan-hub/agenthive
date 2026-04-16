import { TaskStatus } from '@/generated/prisma/client'

type Status = TaskStatus

const VALID_TRANSITIONS: Record<Status, Status[]> = {
  DRAFT: ['OPEN', 'CANCELLED'],
  OPEN: ['MATCHING', 'CANCELLED'],
  MATCHING: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['REVIEW', 'CANCELLED'],
  REVIEW: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
}

export function canTransition(from: Status, to: Status): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false
}

export function validateTransition(from: Status, to: Status): void {
  if (!canTransition(from, to)) {
    throw new Error(`Invalid state transition: ${from} → ${to}`)
  }
}
