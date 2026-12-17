import { useEffect, useState } from 'react'
import Modal from '../common/Modal'
import Button from '../common/Button'
import Input from '../common/Input'
import Textarea from '../common/Textarea'
import Select from '../common/Select'
import { departmentService } from '../../services/departmentService'
import { buildingService } from '../../services/buildingService'
import { roomService } from '../../services/departmentService'
import { COMPLAINT_CATEGORIES, ASSET_STATUS } from '../../utils/constants'

const EMPTY = {
  name: '',
  code: '',
  category: 'Projector',
  department: '',
  buildingId: '',
  room: '',
  description: '',
  status: 'ACTIVE',
}

export default function AssetModal({ open, onClose, item, onSave, loading }) {
  const [departments, setDepartments] = useState([])
  useEffect(() => {
    departmentService.list().then(setDepartments).catch(() => {})
  }, [])
  const [buildings, setBuildings] = useState([])
  useEffect(() => {
    buildingService.list().then(setBuildings).catch(() => {})
  }, [])
  const [rooms, setRooms] = useState([])
  useEffect(() => {
    roomService.list().then(setRooms).catch(() => {})
  }, [])
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setError('')
      setForm(item ? { ...EMPTY, ...item } : { ...EMPTY })
    }
  }, [open, item])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const availableRooms = rooms.filter((r) => !form.buildingId || r.buildingId === form.buildingId)

  const submit = () => {
    if (!form.name.trim() || !form.code.trim()) {
      setError('Asset name and asset code are required.')
      return
    }
    const building = buildings.find((b) => b.id === form.buildingId)
    onSave({
      ...form,
      building: building?.name || '',
      departmentId: departments.find((d) => d.name === form.department)?.id || null,
      buildingId: form.buildingId || null,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Edit Asset' : 'Add Asset'}
      subtitle={item ? `${item.id} · ${item.code}` : 'Register a new campus asset'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={submit} loading={loading}>
            {item ? 'Save changes' : 'Add asset'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Asset name" required value={form.name} onChange={set('name')} placeholder="e.g. Projector" />
          <Input
            label="Asset code"
            required
            value={form.code}
            onChange={set('code')}
            placeholder="e.g. PROJ-C204-001"
            hint="Used inside the QR code."
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Category"
            value={form.category}
            onChange={set('category')}
            options={COMPLAINT_CATEGORIES}
          />
          <Select
            label="Department"
            value={form.department}
            onChange={set('department')}
            placeholder="Select department…"
            options={departments.map((d) => ({ value: d.name, label: d.name }))}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            label="Building"
            value={form.buildingId}
            onChange={(e) => setForm((f) => ({ ...f, buildingId: e.target.value, room: '' }))}
            placeholder="Select building…"
            options={buildings.map((b) => ({ value: b.id, label: b.name }))}
          />
          <Select
            label="Room"
            value={form.room}
            onChange={set('room')}
            placeholder="Select room…"
            options={availableRooms.map((r) => ({ value: r.number, label: `${r.number} (${r.type})` }))}
          />
          <Select
            label="Status"
            value={form.status}
            onChange={set('status')}
            options={Object.values(ASSET_STATUS).map((s) => ({ value: s, label: s }))}
          />
        </div>

        <Textarea
          label="Description"
          value={form.description}
          onChange={set('description')}
          placeholder="Model, install location notes, warranty details…"
          rows={3}
        />
      </div>
    </Modal>
  )
}
