import { TrendingDown, TrendingUp } from 'lucide-react'
import { classNames } from '../../utils/helpers'

const TONES = {
  primary: 'bg-primary-50 text-primary-600',
  sky: 'bg-sky-50 text-sky-600',
  amber: 'bg-amber-50 text-amber-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  rose: 'bg-rose-50 text-rose-600',
  violet: 'bg-violet-50 text-violet-600',
  slate: 'bg-slate-100 text-slate-600',
}

export default function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'primary',
  hint,
  trend,
  className = '',
}) {
  return (
    <div
      className={classNames(
        'group rounded-xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.03] transition-all duration-150 hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/5',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase leading-tight tracking-wide text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
        </div>
        {Icon && (
          <span
            className={classNames(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105',
              TONES[tone] || TONES.primary,
            )}
          >
            <Icon size={19} />
          </span>
        )}
      </div>
      {(hint || trend) && (
        <div className="mt-3 flex items-center gap-1.5 text-xs">
          {trend !== undefined && (
            <span
              className={classNames(
                'inline-flex items-center gap-0.5 font-semibold',
                trend >= 0 ? 'text-emerald-600' : 'text-rose-600',
              )}
            >
              {trend >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              {Math.abs(trend)}%
            </span>
          )}
          {hint && <span className="text-slate-500">{hint}</span>}
        </div>
      )}
    </div>
  )
}
