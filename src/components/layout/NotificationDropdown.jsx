import { useEffect, useState } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import DropdownMenu from '../common/DropdownMenu'
import { notificationService } from '../../services/notificationService'
import { timeAgo, classNames } from '../../utils/helpers'
import { useToast } from '../../hooks/useToast'

const TYPE_COLORS = {
  ASSIGNED: 'bg-violet-50 text-violet-600',
  IN_PROGRESS: 'bg-amber-50 text-amber-600',
  RESOLVED: 'bg-emerald-50 text-emerald-600',
  CONFIRMATION: 'bg-sky-50 text-sky-600',
  NEW: 'bg-primary-50 text-primary-600',
  CRITICAL: 'bg-rose-50 text-rose-600',
  REOPENED: 'bg-rose-50 text-rose-600',
  SYSTEM: 'bg-slate-100 text-slate-500',
}

export default function NotificationDropdown({ role }) {
  const [items, setItems] = useState([])
  const toast = useToast()

  useEffect(() => {
    let active = true
    notificationService.list(role).then((list) => {
      if (active) setItems(list)
    })
    return () => {
      active = false
    }
  }, [role])

  const unread = items.filter((n) => !n.read).length

  return (
    <DropdownMenu
      width="w-[22rem] max-w-[92vw]"
      trigger={
        <button
          type="button"
          className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
          aria-label={`Notifications${unread ? ` (${unread} unread)` : ''}`}
        >
          <Bell size={19} />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
              {unread}
            </span>
          )}
        </button>
      }
    >
      {({ close }) => (
        <>
          <div className="flex items-center justify-between border-b border-slate-100 px-4 pb-2.5 pt-1.5">
            <p className="text-sm font-semibold text-slate-800">Notifications</p>
            <button
              type="button"
              onClick={() => {
                setItems((prev) => prev.map((n) => ({ ...n, read: true })))
                toast.success('All notifications marked as read')
                close()
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 transition hover:text-primary-700"
            >
              <CheckCheck size={13} /> Mark all read
            </button>
          </div>
          <div className="max-h-96 overflow-y-auto scrollbar-thin">
            {items.length === 0 && (
              <p className="px-4 py-8 text-center text-sm text-slate-400">You're all caught up.</p>
            )}
            {items.map((n) => {
              const content = (
                <div
                  className={classNames(
                    'flex gap-3 border-b border-slate-50 px-4 py-3 transition hover:bg-slate-50',
                    !n.read && 'bg-primary-50/40',
                  )}
                >
                  <span
                    className={classNames(
                      'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold',
                      TYPE_COLORS[n.type] || 'bg-slate-100 text-slate-500',
                    )}
                  >
                    {n.type.slice(0, 2)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-slate-800">{n.title}</span>
                      {!n.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500" />}
                    </span>
                    <span className="mt-0.5 block text-xs leading-5 text-slate-500">{n.message}</span>
                    <span className="mt-1 block text-[11px] text-slate-400">{timeAgo(n.time)}</span>
                  </span>
                </div>
              )
              return n.link ? (
                <Link key={n.id} to={n.link} onClick={close} className="block">
                  {content}
                </Link>
              ) : (
                <div key={n.id}>{content}</div>
              )
            })}
          </div>
        </>
      )}
    </DropdownMenu>
  )
}
