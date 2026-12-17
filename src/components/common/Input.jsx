import { useState } from 'react'
import { Eye, EyeOff, AlertCircle } from 'lucide-react'
import { classNames } from '../../utils/helpers'

const base =
  'block w-full rounded-lg border bg-white px-3.5 text-sm text-slate-800 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500/40 focus:border-primary-500 disabled:bg-slate-50 disabled:text-slate-500'

export function FieldLabel({ children, required = false, htmlFor }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-slate-700">
      {children}
      {required && <span className="ml-0.5 text-rose-500">*</span>}
    </label>
  )
}

export default function Input({
  label,
  error,
  hint,
  icon: Icon = null,
  required = false,
  id,
  className = '',
  password = false,
  ...rest
}) {
  const [visible, setVisible] = useState(false)
  const inputId = id || rest.name || undefined

  const input = (
    <div className="relative">
      {Icon && (
        <span className="pointer-events-none absolute inset-y-0 left-0 flex w-10 items-center justify-center text-slate-400">
          <Icon size={16} />
        </span>
      )}
      <input
        id={inputId}
        type={password ? (visible ? 'text' : 'password') : rest.type || 'text'}
        required={required}
        className={classNames(
          base,
          Icon && 'pl-10',
          password && 'pr-11',
          error ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/30' : 'border-slate-300',
          className,
        )}
        {...rest}
      />
      {password && (
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-400 transition hover:text-slate-600"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      )}
    </div>
  )

  if (!label && !error && !hint) return input

  return (
    <div>
      {label && (
        <FieldLabel htmlFor={inputId} required={required}>
          {label}
        </FieldLabel>
      )}
      {input}
      {hint && !error && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
      {error && (
        <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
          <AlertCircle size={13} /> {error}
        </p>
      )}
    </div>
  )
}
