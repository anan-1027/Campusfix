import { useEffect, useState } from 'react'
import Modal from '../common/Modal'
import Button from '../common/Button'
import Input from '../common/Input'
import Textarea from '../common/Textarea'
import Select from '../common/Select'

export function DepartmentModal({ open, onClose, item, onSave, loading }) {
  const [form, setForm] = useState({ name: '', code: '', description: '', status: 'ACTIVE' })

  useEffect(() => {
    if (open) setForm(item ? { ...item } : { name: '', code: '', description: '', status: 'ACTIVE' })
  }, [open, item])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Edit Department' : 'Add Department'}
      subtitle={item ? item.id : 'Register a new university department'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={() => onSave(form)} loading={loading} disabled={!form.name.trim()}>
            {item ? 'Save changes' : 'Add department'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Department name" required value={form.name} onChange={set('name')} placeholder="e.g. IT Department" />
          <Input label="Code" value={form.code} onChange={set('code')} placeholder="e.g. IT" />
        </div>
        <Textarea
          label="Description"
          value={form.description}
          onChange={set('description')}
          placeholder="Short description of the department…"
          rows={3}
        />
        <Select
          label="Status"
          value={form.status}
          onChange={set('status')}
          options={[
            { value: 'ACTIVE', label: 'Active' },
            { value: 'INACTIVE', label: 'Inactive' },
          ]}
        />
      </div>
    </Modal>
  )
}

export function BuildingModal({ open, onClose, item, onSave, loading }) {
  const [form, setForm] = useState({ name: '', code: '', description: '', status: 'ACTIVE' })

  useEffect(() => {
    if (open) setForm(item ? { ...item } : { name: '', code: '', description: '', status: 'ACTIVE' })
  }, [open, item])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Edit Building' : 'Add Building'}
      subtitle={item ? item.id : 'Register a campus building'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={() => onSave(form)} loading={loading} disabled={!form.name.trim()}>
            {item ? 'Save changes' : 'Add building'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Building name" required value={form.name} onChange={set('name')} placeholder="e.g. C Block" />
          <Input label="Building code" value={form.code} onChange={set('code')} placeholder="e.g. C" />
        </div>
        <Textarea
          label="Description"
          value={form.description}
          onChange={set('description')}
          placeholder="Which departments / facilities does this building host?"
          rows={3}
        />
      </div>
    </Modal>
  )
}

export function RoomModal({ open, onClose, item, buildings = [], onSave, loading }) {
  const [form, setForm] = useState({ buildingId: '', building: '', number: '', floor: 'Ground', type: 'Classroom' })

  useEffect(() => {
    if (open) setForm(item ? { ...item } : { buildingId: buildings[0]?.id || '', building: buildings[0]?.name || '', number: '', floor: 'Ground', type: 'Classroom' })
  }, [open, item, buildings])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Edit Room' : 'Add Room'}
      subtitle={item ? item.number : 'Register a room inside a building'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={() => onSave(form)}
            loading={loading}
            disabled={!form.number.trim() || !form.buildingId}
          >
            {item ? 'Save changes' : 'Add room'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Select
          label="Building"
          required
          value={form.buildingId}
          onChange={(e) => {
            const b = buildings.find((x) => x.id === e.target.value)
            setForm((f) => ({ ...f, buildingId: e.target.value, building: b?.name || '' }))
          }}
          placeholder="Select building…"
          options={buildings.map((b) => ({ value: b.id, label: b.name }))}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Room number" required value={form.number} onChange={set('number')} placeholder="e.g. C-204" />
          <Select
            label="Floor"
            value={form.floor}
            onChange={set('floor')}
            options={['Ground', 'First', 'Second', 'Third', 'Fourth']}
          />
          <Select
            label="Type"
            value={form.type}
            onChange={set('type')}
            options={['Classroom', 'Smart Classroom', 'Lecture Hall', 'Lab', 'Office', 'Seminar Hall', 'Room', 'Other']}
          />
        </div>
      </div>
    </Modal>
  )
}
