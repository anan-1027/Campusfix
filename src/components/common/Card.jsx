import { classNames } from '../../utils/helpers'

export default function Card({ children, className = '', padding = true, hover = false, ...rest }) {
  return (
    <div
      className={classNames(
        'rounded-xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.03]',
        padding && 'p-5 sm:p-6',
        hover && 'transition-all duration-150 hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/5',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  )
}

export function CardHeader({ title, subtitle, action, icon: Icon = null }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
            <Icon size={18} />
          </span>
        )}
        <div>
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
