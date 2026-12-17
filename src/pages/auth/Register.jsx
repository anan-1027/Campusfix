import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Mail, Lock, User, ArrowRight } from 'lucide-react'
import Logo from '../../components/layout/Logo'
import Input from '../../components/common/Input'
import Select from '../../components/common/Select'
import Button from '../../components/common/Button'
import { useAuth } from '../../hooks/useAuth'
import { departmentService } from '../../services/departmentService'
import { USER_TYPES, USER_TYPE_LABELS } from '../../utils/constants'
import { DEFAULT_HOME } from '../../utils/navigation'

export default function Register() {
  const [departments, setDepartments] = useState([])
  useEffect(() => {
    departmentService.list().then(setDepartments).catch(() => {})
  }, [])
  const { register, isAuthenticated, loading } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    userType: 'STUDENT',
    department: '',
  })
  const [error, setError] = useState('')

  if (isAuthenticated) return <Navigate to="/" replace />

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const needsDepartment = ['STUDENT', 'FACULTY', 'STAFF'].includes(form.userType)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.name.trim() || !form.email.trim()) {
      setError('Please fill in your name and email.')
      return
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    try {
      const user = await register(form)
      navigate(DEFAULT_HOME[user.role] || '/', { replace: true })
    } catch (err) {
      setError(err.message || 'Registration failed.')
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <Logo />
          <Link to="/login" className="text-sm font-medium text-primary-600 hover:text-primary-700">
            Sign in
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-2xl">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h1 className="text-2xl font-bold text-slate-900">Create your account</h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Register to report complaints and track maintenance requests across campus.
            </p>

            {error && (
              <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={submit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Full name"
                  required
                  icon={User}
                  placeholder="e.g. Sneha Iyer"
                  value={form.name}
                  onChange={set('name')}
                />
                <Input
                  label="Email"
                  type="email"
                  required
                  icon={Mail}
                  placeholder="you@campusfix.local"
                  value={form.email}
                  onChange={set('email')}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Password"
                  password
                  required
                  icon={Lock}
                  placeholder="At least 6 characters"
                  value={form.password}
                  onChange={set('password')}
                />
                <Input
                  label="Confirm password"
                  password
                  required
                  icon={Lock}
                  placeholder="Re-enter password"
                  value={form.confirmPassword}
                  onChange={set('confirmPassword')}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="User type"
                  value={form.userType}
                  onChange={set('userType')}
                  options={Object.values(USER_TYPES)
                    .filter((t) => t !== 'ADMIN' && t !== 'MANAGER' && t !== 'TECHNICIAN')
                    .map((t) => ({ value: t, label: USER_TYPE_LABELS[t] }))}
                  hint="Manager and technician accounts are created by an administrator."
                />
                <Select
                  label="Department"
                  value={form.department}
                  onChange={set('department')}
                  placeholder="Select department…"
                  disabled={!needsDepartment}
                  options={departments.map((d) => ({ value: d.name, label: d.name }))}
                  hint={needsDepartment ? undefined : 'Not applicable for this user type.'}
                />
              </div>

              <Button type="submit" fullWidth size="lg" loading={loading} icon={ArrowRight}>
                Create account
              </Button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
              Already registered?{' '}
              <Link to="/login" className="font-semibold text-primary-600 hover:text-primary-700">
                Sign in
              </Link>
            </p>
          </div>
          <p className="mt-4 text-center text-xs text-slate-400">
            Frontend demo — registration uses mock data only.
          </p>
        </div>
      </main>
    </div>
  )
}
