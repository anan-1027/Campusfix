// Single source of truth for sidebar navigation per role.

import {
  LayoutDashboard,
  ClipboardList,
  PlusCircle,
  ScanLine,
  Users,
  Building2,
  DoorOpen,
  Boxes,
  QrCode,
  Wrench,
  UserCog,
} from 'lucide-react'
import { ROLES } from './constants'

export const NAV_ITEMS = {
  [ROLES.USER]: [
    { label: 'Dashboard', to: '/user/dashboard', icon: LayoutDashboard },
    { label: 'My Complaints', to: '/user/complaints', icon: ClipboardList },
    { label: 'Report Complaint', to: '/user/complaints/new', icon: PlusCircle },
    { label: 'Scan QR Code', to: '/user/scan-qr', icon: ScanLine },
  ],
  [ROLES.MANAGER]: [
    { label: 'Dashboard', to: '/manager/dashboard', icon: LayoutDashboard },
    { label: 'Department Complaints', to: '/manager/complaints', icon: ClipboardList },
  ],
  [ROLES.TECHNICIAN]: [
    { label: 'Dashboard', to: '/technician/dashboard', icon: LayoutDashboard },
    { label: 'My Assignments', to: '/technician/complaints', icon: Wrench },
  ],
  [ROLES.ADMIN]: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Users', to: '/admin/users', icon: Users },
    { label: 'Departments', to: '/admin/departments', icon: UserCog },
    { label: 'Buildings', to: '/admin/buildings', icon: Building2 },
    { label: 'Rooms', to: '/admin/rooms', icon: DoorOpen },
    { label: 'Assets', to: '/admin/assets', icon: Boxes },
    { label: 'QR Generation', to: '/admin/qr', icon: QrCode },
  ],
}

export const DEFAULT_HOME = {
  [ROLES.USER]: '/user/dashboard',
  [ROLES.MANAGER]: '/manager/dashboard',
  [ROLES.TECHNICIAN]: '/technician/dashboard',
  [ROLES.ADMIN]: '/admin/dashboard',
}
