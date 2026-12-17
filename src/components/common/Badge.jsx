import { COMPLAINT_STATUS, PRIORITY, STATUS_LABELS, PRIORITY_LABELS } from '../../utils/constants'
import { classNames } from '../../utils/helpers'

const STATUS_STYLES = {
  [COMPLAINT_STATUS.SUBMITTED]: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  [COMPLAINT_STATUS.ASSIGNED]: 'bg-violet-50 text-violet-700 ring-violet-600/15',
  [COMPLAINT_STATUS.IN_PROGRESS]: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  [COMPLAINT_STATUS.RESOLVED]: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  [COMPLAINT_STATUS.CLOSED]: 'bg-slate-100 text-slate-600 ring-slate-500/15',
  [COMPLAINT_STATUS.REOPENED]: 'bg-rose-50 text-rose-700 ring-rose-600/15',
}

const PRIORITY_STYLES = {
  [PRIORITY.LOW]: 'bg-slate-100 text-slate-600 ring-slate-500/15',
  [PRIORITY.MEDIUM]: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  [PRIORITY.HIGH]: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  [PRIORITY.CRITICAL]: 'bg-rose-50 text-rose-700 ring-rose-600/15',
}

function Badge({ children, className = '', dot = false }) {
  return (
    <span
      className={classNames(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset',
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />}
      {children}
    </span>
  )
}

export { Badge as default }

export function StatusBadge({ status, showLabel = true, dot = true, className = '' }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-600 ring-slate-500/15'
  return (
    <Badge className={classNames(style, className)} dot={dot}>
      {showLabel ? STATUS_LABELS[status] || status : status}
    </Badge>
  )
}

export function PriorityBadge({ priority, showLabel = true, className = '' }) {
  const style = PRIORITY_STYLES[priority] || 'bg-slate-100 text-slate-600 ring-slate-500/15'
  return (
    <Badge className={classNames(style, className)} dot={false}>
      {showLabel ? PRIORITY_LABELS[priority] || priority : priority}
    </Badge>
  )
}
