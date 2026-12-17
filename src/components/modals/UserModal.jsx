import { useEffect, useState } from 'react'
import Modal from '../common/Modal'
import Button from '../common/Button'
import Input from '../common/Input'
import Select from '../common/Select'
import { departmentService } from '../../services/departmentService'
import { ROLES, USER_TYPES, USER_TYPE_LABELS, USER_STATUS } from '../../utils/constants'

const EMPTY = {
  name: '',
  email: '',
  role: 'USER',
  userType: 'STUDENT',
  department: '',
  phone: '',
  status: 'ACTIVE',
}

export default function UserModal({ open, onClose, user, onSave, loading }) {
  const [departments, setDepartments] = useState([])
  useEffect(() => {
    departmentService.list().then(setDepartments).catch(() => {})
  }, [])
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setError('')
      setForm(
        user
          ? { ...EMPTY, ...user }
          : { ...EMPTY },
      )
    }
  }, [open, user])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = () => {
    if (!form.name.trim() || !form.email.trim()) {
      setError('Name and email are required.')
      return
    }
    if (!user && !form.password) {
      setError('Password is required for new users.')
      return
    }
    onSave(form)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={user ? 'Edit User' : 'Add User'}
      subtitle={user ? `Updating ${user.id}` : 'Create a new CampusFix account'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={submit} loading={loading}>
            {user ? 'Save changes' : 'Create user'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full name"
            required
            placeholder="e.g. Rahul Verma"
            value={form.name}
            onChange={set('name')}
          />
          <Input
            label="Email"
            type="email"
            required
            placeholder="name@campusfix.local"
            value={form.email}
            onChange={set('email')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Role"
            value={form.role}
            onChange={(e) => setForm((f) => ({ ...f, role: e.target.value, userType: e.target.value }))}
            options={Object.values(ROLES).map((r) => ({ value: r, label: r }))}
          />
          <Select
            label="User type"
            value={form.userType}
            onChange={set('userType')}
            options={Object.values(USER_TYPES).map((t) => ({ value: t, label: USER_TYPE_LABELS[t] }))}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Department"
            value={form.department}
            onChange={set('department')}
            placeholder="Select department…"
            options={departments.map((d) => ({ value: d.name, label: d.name }))}
          />
          <Select
            label="Status"
            value={form.status}
            onChange={set('status')}
            options={Object.values(USER_STATUS).map((s) => ({ value: s, label: s }))}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Phone"
            placeholder="+91 98xxx xxxxx"
            value={form.phone || ''}
            onChange={set('phone')}
          />
          {!user && (
            <Input
              label="Password"
              password
              required
              placeholder="Temporary password"
              value={form.password || ''}
              onChange={set('password')}
              hint="Mock only — no real password check is performed."
            />
          )}
        </div>
      </div>
    </Modal>
  )
}
