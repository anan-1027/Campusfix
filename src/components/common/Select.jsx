import { ChevronDown } from 'lucide-react'
import { classNames } from '../../utils/helpers'
import { FieldLabel } from './Input'

const base =
  'block w-full appearance-none rounded-lg border bg-white px-3.5 pr-9 text-sm text-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/40 focus:border-primary-500 disabled:bg-slate-50 disabled:text-slate-500'

export default function Select({
  label,
  error,
  hint,
  required = false,
  id,
  options = [],
  placeholder,
  className = '',
  children,
  ...rest
}) {
  const selectId = id || rest.name || undefined

  const select = (
    <div className="relative">
      <select
        id={selectId}
        required={required}
        className={classNames(
          base,
          error ? 'border-rose-300 focus:border-rose-500' : 'border-slate-300',
          className,
        )}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) =>
          typeof opt === 'object' ? (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ) : (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ),
        )}
        {children}
      </select>
      <span className="pointer-events-none absolute inset-y-0 right-0 flex w-9 items-center justify-center text-slate-400">
        <ChevronDown size={16} />
      </span>
    </div>
  )

  if (!label && !error && !hint) return select

  return (
    <div>
      {label && (
        <FieldLabel htmlFor={selectId} required={required}>
          {label}
        </FieldLabel>
      )}
      {select}
      {hint && !error && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
      {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  )
}
