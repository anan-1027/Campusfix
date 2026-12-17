import { LogOut, UserRound, ChevronDown } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import DropdownMenu, { DropdownDivider, DropdownItem } from '../common/DropdownMenu'
import { getInitials, classNames } from '../../utils/helpers'
import { ROLE_LABELS, USER_TYPE_LABELS } from '../../utils/constants'
import { useAuth } from '../../hooks/useAuth'

export default function ProfileMenu({ user }) {
  const { logout } = useAuth()
  const navigate = useNavigate()

  if (!user) return null

  return (
    <DropdownMenu
      width="w-64"
      trigger={
        <button
          type="button"
          className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 transition hover:bg-slate-100"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-primary-700 text-xs font-bold text-white">
            {getInitials(user.name)}
          </span>
          <span className="hidden text-left md:block">
            <span className="block max-w-[8rem] truncate text-sm font-semibold leading-4 text-slate-800">
              {user.name}
            </span>
            <span className="block text-[11px] leading-4 text-slate-500">{ROLE_LABELS[user.role]}</span>
          </span>
          <ChevronDown size={14} className="hidden text-slate-400 md:block" />
        </button>
      }
    >
      {({ close }) => (
        <>
          <div className="flex items-center gap-3 px-4 pb-3 pt-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-primary-700 text-sm font-bold text-white">
              {getInitials(user.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
          <DropdownDivider />
          <div className="px-4 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Signed in as</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <span className="rounded-md bg-primary-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-primary-700">
                {ROLE_LABELS[user.role]}
              </span>
              {user.userType && (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                  {USER_TYPE_LABELS[user.userType]}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">{user.department}</p>
          </div>
          <DropdownDivider />
          <DropdownItem
            icon={UserRound}
            onClick={() => {
              close()
              navigate('/profile')
            }}
          >
            My profile
          </DropdownItem>
          <DropdownDivider />
          <DropdownItem
            icon={LogOut}
            danger
            onClick={() => {
              close()
              logout()
              navigate('/login')
            }}
          >
            Sign out
          </DropdownItem>
        </>
      )}
    </DropdownMenu>
  )
}

export function RoleChip({ role, className = '' }) {
  return (
    <span
      className={classNames(
        'rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
        className,
      )}
    >
      {ROLE_LABELS[role] || role}
    </span>
  )
}
