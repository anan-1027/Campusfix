import { FileQuestion, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from './Button'

function Placeholder({ icon: Icon, title, message, actionLabel, actionTo }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 ring-1 ring-primary-100">
        <Icon size={30} />
      </span>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">{message}</p>
      <Link to={actionTo || '/'} className="mt-6">
        <Button variant="primary">{actionLabel}</Button>
      </Link>
    </div>
  )
}

export function NotFound({ title = 'Page not found', message = 'The page you are looking for does not exist or has been moved.' }) {
  return (
    <Placeholder
      icon={FileQuestion}
      title={title}
      message={message}
      actionLabel="Back to dashboard"
      actionTo="/"
    />
  )
}

export function AccessDenied({
  title = 'Access denied',
  message = 'You do not have permission to view this page. Please contact your administrator if you believe this is a mistake.',
}) {
  return (
    <Placeholder
      icon={ShieldAlert}
      title={title}
      message={message}
      actionLabel="Back to dashboard"
      actionTo="/"
    />
  )
}
