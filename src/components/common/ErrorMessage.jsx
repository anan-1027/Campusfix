import { AlertCircle, RefreshCw } from 'lucide-react'
import Button from './Button'

export default function ErrorMessage({ message = 'Something went wrong.', onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-6 py-12 text-center">
      <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-rose-500 ring-1 ring-rose-200">
        <AlertCircle size={20} />
      </span>
      <h3 className="text-sm font-semibold text-rose-700">Unable to load data</h3>
      <p className="mt-1 max-w-md text-sm text-rose-600/80">{message}</p>
      {onRetry && (
        <div className="mt-4">
          <Button variant="secondary" icon={RefreshCw} onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  )
}
