import { Check, Circle } from 'lucide-react'
import { classNames } from '../../utils/helpers'
import { STATUS_FLOW, STATUS_LABELS } from '../../utils/constants'

const STATE = {
  done: 'bg-primary-600 border-primary-600 text-white',
  current: 'bg-white border-primary-600 text-primary-600 ring-4 ring-primary-100',
  todo: 'bg-white border-slate-300 text-slate-400',
}

export default function StatusTimeline({ history = [], currentStatus }) {
  const completed = new Set()
  history.forEach((h) => completed.add(h.status))

  const flow = [...STATUS_FLOW]
  if (currentStatus === 'REOPENED' && !flow.includes('REOPENED')) {
    const idx = flow.indexOf('RESOLVED')
    flow.splice(idx + 1, 0, 'REOPENED')
  }
  if (currentStatus === 'SUBMITTED' && !completed.has('SUBMITTED')) completed.add('SUBMITTED')

  const currentIndex = flow.indexOf(currentStatus)

  return (
    <ol className="relative space-y-0">
      {flow.map((status, index) => {
        const isDone = completed.has(status) && (currentIndex === -1 || index <= currentIndex)
        const isCurrent = status === currentStatus
        const state = isCurrent ? 'current' : isDone ? 'done' : 'todo'
        const step = history.find((h) => h.status === status)

        return (
          <li key={status} className="relative flex gap-4 pb-6 last:pb-0">
            {index < flow.length - 1 && (
              <span
                className={classNames(
                  'absolute left-[15px] top-8 h-[calc(100%-1rem)] w-0.5',
                  isDone && !isCurrent ? 'bg-primary-600' : 'bg-slate-200',
                )}
                aria-hidden="true"
              />
            )}
            <span
              className={classNames(
                'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                STATE[state],
              )}
            >
              {state === 'done' ? (
                <Check size={15} strokeWidth={3} />
              ) : state === 'current' ? (
                <Circle size={10} fill="currentColor" stroke="none" />
              ) : (
                <Circle size={8} fill="currentColor" stroke="none" className="opacity-40" />
              )}
            </span>
            <div className="min-w-0 pt-1">
              <p
                className={classNames(
                  'text-sm font-semibold',
                  isCurrent ? 'text-primary-700' : isDone ? 'text-slate-800' : 'text-slate-400',
                )}
              >
                {STATUS_LABELS[status] || status}
              </p>
              {step && (
                <p className="mt-0.5 text-xs text-slate-500">
                  {new Date(step.at).toLocaleString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  {' · '}
                  {step.by}
                </p>
              )}
              {step?.note && <p className="mt-0.5 text-xs italic text-slate-400">"{step.note}"</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
