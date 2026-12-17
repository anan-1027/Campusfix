// Central application constants.
// These mirror the future FastAPI enums so the UI never needs to change.

export const APP_NAME = import.meta.env.VITE_APP_NAME || 'CampusFix'

export const ROLES = {
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  TECHNICIAN: 'TECHNICIAN',
  USER: 'USER',
}

export const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Administrator',
  [ROLES.MANAGER]: 'Department Manager',
  [ROLES.TECHNICIAN]: 'Technician',
  [ROLES.USER]: 'Student / Faculty / Staff',
}

export const USER_TYPES = {
  STUDENT: 'STUDENT',
  FACULTY: 'FACULTY',
  STAFF: 'STAFF',
  MANAGER: 'MANAGER',
  TECHNICIAN: 'TECHNICIAN',
  ADMIN: 'ADMIN',
}

export const USER_TYPE_LABELS = {
  [USER_TYPES.STUDENT]: 'Student',
  [USER_TYPES.FACULTY]: 'Faculty',
  [USER_TYPES.STAFF]: 'Staff',
  [USER_TYPES.MANAGER]: 'Department Manager',
  [USER_TYPES.TECHNICIAN]: 'Technician',
  [USER_TYPES.ADMIN]: 'Administrator',
}

export const COMPLAINT_STATUS = {
  SUBMITTED: 'SUBMITTED',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
  REOPENED: 'REOPENED',
}

export const STATUS_LABELS = {
  [COMPLAINT_STATUS.SUBMITTED]: 'Submitted',
  [COMPLAINT_STATUS.ASSIGNED]: 'Assigned',
  [COMPLAINT_STATUS.IN_PROGRESS]: 'In Progress',
  [COMPLAINT_STATUS.RESOLVED]: 'Resolved',
  [COMPLAINT_STATUS.CLOSED]: 'Closed',
  [COMPLAINT_STATUS.REOPENED]: 'Reopened',
}

export const STATUS_FLOW = [
  COMPLAINT_STATUS.SUBMITTED,
  COMPLAINT_STATUS.ASSIGNED,
  COMPLAINT_STATUS.IN_PROGRESS,
  COMPLAINT_STATUS.RESOLVED,
  COMPLAINT_STATUS.CLOSED,
]

export const PRIORITY = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
}

export const PRIORITY_LABELS = {
  [PRIORITY.LOW]: 'Low',
  [PRIORITY.MEDIUM]: 'Medium',
  [PRIORITY.HIGH]: 'High',
  [PRIORITY.CRITICAL]: 'Critical',
}

export const ASSET_STATUS = {
  ACTIVE: 'ACTIVE',
  MAINTENANCE: 'MAINTENANCE',
  RETIRED: 'RETIRED',
}

export const DEPARTMENT_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
}

export const USER_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
}

export const COMPLAINT_CATEGORIES = ['Fan', 'Projector', 'Chair', 'Light']

export const SORT_DIRECTIONS = {
  ASC: 'asc',
  DESC: 'desc',
}
