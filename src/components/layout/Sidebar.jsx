import { NavLink } from 'react-router-dom'
import { X } from 'lucide-react'
import Logo from './Logo'
import { NAV_ITEMS } from '../../utils/navigation'
import { classNames } from '../../utils/helpers'
import { ROLE_LABELS } from '../../utils/constants'

function NavList({ role, onNavigate }) {
  const items = NAV_ITEMS[role] || []
  return (
    <nav className="flex-1 space-y-1 px-3 py-4">
      <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        Menu
      </p>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          className={({ isActive }) =>
            classNames(
              'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150',
              isActive
                ? 'bg-primary-600 text-white shadow-sm shadow-primary-600/30'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
            )
          }
        >
          {({ isActive }) => (
            <>
              <item.icon
                size={17}
                className={classNames(
                  'shrink-0 transition-colors',
                  isActive ? 'text-white' : 'text-slate-400 group-hover:text-primary-600',
                )}
              />
              {item.label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

function SidebarFooter({ user }) {
  return (
    <div className="border-t border-slate-200/70 p-4">
      <div className="rounded-lg bg-slate-50 p-3">
        <p className="truncate text-sm font-semibold text-slate-800">{user?.name}</p>
        <p className="truncate text-xs text-slate-500">{user?.department}</p>
        <span className="mt-2 inline-flex rounded-md bg-primary-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-700">
          {ROLE_LABELS[user?.role] || user?.role}
        </span>
      </div>
    </div>
  )
}

export default function Sidebar({ user, mobileOpen, onClose }) {
  return (
    <>
      {/* Desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-slate-200 px-5">
          <Logo />
        </div>
        <NavList role={user?.role} />
        {user && <SidebarFooter user={user} />}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
              <Logo />
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>
            <NavList role={user?.role} onNavigate={onClose} />
            {user && <SidebarFooter user={user} />}
          </aside>
        </div>
      )}
    </>
  )
}
