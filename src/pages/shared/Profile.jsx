import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Mail, Building2, BadgeCheck, Phone, Save, LogOut } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card, { CardHeader } from '../../components/common/Card'
import Input from '../../components/common/Input'
import Select from '../../components/common/Select'
import Button from '../../components/common/Button'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { departmentService } from '../../services/departmentService'
import { getInitials } from '../../utils/helpers'
import { ROLE_LABELS as ROLE_LABEL_MAP, USER_TYPE_LABELS } from '../../utils/constants'

export default function Profile() {
  const [departments, setDepartments] = useState([])
  useEffect(() => {
    departmentService.list().then(setDepartments).catch(() => {})
  }, [])
  const { user, updateUser, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    department: user.department,
  })
  const [saving, setSaving] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    await new Promise((r) => setTimeout(r, 500))
    updateUser({ name: form.name, phone: form.phone, department: form.department })
    setSaving(false)
    toast.success('Profile updated (mock)')
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="My Profile"
        subtitle="Your CampusFix account details."
        breadcrumbs={[{ label: 'Dashboard' }, { label: 'My Profile' }]}
      />

      <Card className="mb-5">
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 text-2xl font-bold text-white shadow-lg shadow-primary-600/25">
            {getInitials(user.name)}
          </span>
          <div className="text-center sm:text-left">
            <h2 className="text-xl font-bold text-slate-900">{user.name}</h2>
            <p className="mt-0.5 flex items-center justify-center gap-1.5 text-sm text-slate-500 sm:justify-start">
              <Mail size={14} /> {user.email}
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5 sm:justify-start">
              <span className="inline-flex items-center gap-1 rounded-md bg-primary-50 px-2 py-1 text-[11px] font-semibold uppercase text-primary-700">
                <BadgeCheck size={12} /> {ROLE_LABEL_MAP[user.role] || user.role}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold uppercase text-slate-600">
                {USER_TYPE_LABELS[user.userType] || user.userType}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-600">
                <Building2 size={12} /> {user.department}
              </span>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Account details" subtitle="Update your contact information" />
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <Input label="Email" type="email" value={form.email} disabled hint="Contact an administrator to change your email." />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Phone"
              icon={Phone}
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="+91 98xxx xxxxx"
            />
            <Select
              label="Department"
              value={form.department}
              onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
              options={departments.map((d) => ({ value: d.name, label: d.name }))}
            />
          </div>

          <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-between">
            <Button
              variant="ghost"
              icon={LogOut}
              className="!text-rose-600 hover:!bg-rose-50"
              onClick={() => {
                logout()
                navigate('/login')
              }}
            >
              Sign out
            </Button>
            <Button type="submit" icon={Save} loading={saving}>
              Save changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
