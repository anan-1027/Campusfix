import { classNames } from '../../utils/helpers'
import { FieldLabel } from './Input'

const base =
  'block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/40 focus:border-primary-500 disabled:bg-slate-50'

export default function Textarea({
  label,
  error,
  hint,
  required = false,
  id,
  rows = 4,
  className = '',
  ...rest
}) {
  const inputId = id || rest.name || undefined

  const field = (
    <textarea
      id={inputId}
      rows={rows}
      required={required}
      className={classNames(
        base,
        error ? 'border-rose-300 focus:border-rose-500' : 'border-slate-300',
        className,
      )}
      {...rest}
    />
  )

  if (!label && !error && !hint) return field

  return (
    <div>
      {label && (
        <FieldLabel htmlFor={inputId} required={required}>
          {label}
        </FieldLabel>
      )}
      {field}
      {hint && !error && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
      {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  )
}
