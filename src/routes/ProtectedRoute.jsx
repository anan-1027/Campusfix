import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { AccessDenied } from '../components/common/NotFound'

/**
 * Frontend route guard. Mock auth only — the real enforcement will happen
 * on FastAPI, this keeps the UI navigation role-aware.
 */
export default function ProtectedRoute({ roles }) {
  const { user, isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (roles && roles.length > 0 && !roles.includes(user.role)) {
    return <AccessDenied />
  }

  return <Outlet />
}
