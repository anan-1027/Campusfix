import { Loader2 } from 'lucide-react'
import { classNames } from '../../utils/helpers'

export default function LoadingSpinner({ size = 'md', label = 'Loading…', className = '' }) {
  const sizes = { sm: 16, md: 24, lg: 36 }
  return (
    <div className={classNames('flex flex-col items-center justify-center gap-3 py-14 text-slate-400', className)}>
      <Loader2 size={sizes[size] || 24} className="animate-spin text-primary-500" />
      {label && <p className="text-sm">{label}</p>}
    </div>
  )
}

export function PageLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <LoadingSpinner />
    </div>
  )
}
