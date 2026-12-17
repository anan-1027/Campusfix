import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Mail, Lock, ArrowRight, ShieldCheck, GraduationCap, Wrench, Settings } from 'lucide-react'
import Logo from '../../components/layout/Logo'
import Input from '../../components/common/Input'
import Button from '../../components/common/Button'
import { useAuth } from '../../hooks/useAuth'
import { demoAccounts } from '../../data/users'
import { DEFAULT_HOME } from '../../utils/navigation'
import { classNames } from '../../utils/helpers'

const ROLE_ICONS = {
  ADMIN: Settings,
  MANAGER: ShieldCheck,
  TECHNICIAN: Wrench,
  USER: GraduationCap,
}

export default function Login() {
  const { login, isAuthenticated, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '', remember: true })
  const [error, setError] = useState('')

  if (isAuthenticated) {
    const from = location.state?.from
    const target = from ? `${from.pathname || ''}${from.search || ''}` : null
    return <Navigate to={target || '/'} replace />
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.email.trim()) {
      setError('Enter your email address.')
      return
    }
    try {
      const user = await login({ email: form.email, password: form.password })
      const from = location.state?.from
      const target = from ? `${from.pathname || ''}${from.search || ''}` : null
      navigate(target || DEFAULT_HOME[user.role] || '/', { replace: true })
    } catch (err) {
      setError(err.message || 'Login failed.')
    }
  }

  const quickFill = (acc) => {
    setForm({ email: acc.email, password: acc.password, remember: true })
    setError('')
  }

  return (
    <div className="flex min-h-screen bg-white">
      {/* Branding panel */}
      <div className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-primary-700 via-primary-800 to-slate-900 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-primary-500/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-sky-500/10 blur-3xl" />
        <Logo light size="lg" />
        <div className="relative z-10">
          <h1 className="max-w-md text-4xl font-bold leading-tight text-white">
            University maintenance, handled in one place.
          </h1>
          <p className="mt-4 max-w-md text-base leading-7 text-primary-100/80">
            Report issues, scan asset QR codes, track repairs and keep every campus facility running —
            CampusFix connects students, managers, technicians and administrators.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {['Complaint tracking', 'QR asset registry', 'Role-based dashboards'].map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white/90"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
        <p className="relative z-10 text-xs text-white/50">
          Cloud-Based University Complaint &amp; Maintenance Management System
        </p>
      </div>

      {/* Form panel */}
      <div className="flex w-full flex-col justify-center px-5 py-10 sm:px-10 lg:w-1/2">
        <div className="mx-auto w-full max-w-md">
          <div className="lg:hidden">
            <Logo />
          </div>

          <h2 className="mt-8 text-2xl font-bold text-slate-900 lg:mt-0">Welcome back</h2>
          <p className="mt-1.5 text-sm text-slate-500">Sign in to your CampusFix account to continue.</p>

          {error && (
            <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4">
            <Input
              label="Email address"
              type="email"
              required
              icon={Mail}
              placeholder="you@campusfix.local"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
            <Input
              label="Password"
              password
              required
              icon={Lock}
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            />

            <div className="flex items-center justify-between">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={form.remember}
                  onChange={(e) => setForm((f) => ({ ...f, remember: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                />
                Remember me
              </label>
              <Link to="/forgot-password" className="text-sm font-medium text-primary-600 transition hover:text-primary-700">
                Forgot password?
              </Link>
            </div>

            <Button type="submit" fullWidth size="lg" loading={loading} icon={ArrowRight}>
              Sign in
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-primary-600 transition hover:text-primary-700">
              Register here
            </Link>
          </p>

          {/* Demo accounts */}
          <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Demo accounts — click to fill
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {demoAccounts.map((acc) => {
                const Icon = ROLE_ICONS[acc.role]
                return (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => quickFill(acc)}
                    className={classNames(
                      'flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left transition',
                      'hover:border-primary-300 hover:bg-primary-50/50 hover:shadow-sm',
                    )}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                      <Icon size={15} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-semibold text-slate-700">{acc.label}</span>
                      <span className="block truncate text-[11px] text-slate-400">{acc.email}</span>
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="mt-3 text-[11px] leading-4 text-slate-400">
              Authentication is mocked on the frontend only — any password works.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
