import { useEffect, useState } from 'react'
import Modal from '../common/Modal'
import Button from '../common/Button'
import Select from '../common/Select'
import { userService } from '../../services/userService'
import { PRIORITY, PRIORITY_LABELS, COMPLAINT_STATUS, STATUS_LABELS } from '../../utils/constants'

export function AssignTechnicianModal({ open, onClose, complaint, onConfirm, loading }) {
  const [technicianId, setTechnicianId] = useState(complaint?.assignedTechnician?.id || '')
  const [priority, setPriority] = useState(complaint?.priority || 'MEDIUM')
  const [technicians, setTechnicians] = useState([])

  useEffect(() => {
    if (!open) return
    userService
      .list({ role: 'TECHNICIAN', status: 'ACTIVE' })
      .then(setTechnicians)
      .catch(() => setTechnicians([]))
  }, [open])

  const techOptions = technicians.map((t) => ({
    value: t.id,
    label: `${t.name} · ${t.department || 'Unassigned department'}`,
  }))

  const submit = () => {
    const tech = technicians.find((t) => t.id === technicianId)
    if (!tech) return
    onConfirm({ technicianId: tech.id, technicianName: tech.name, priority })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Assign Technician"
      subtitle={complaint ? `${complaint.id} · ${complaint.title}` : ''}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={submit} loading={loading} disabled={!technicianId}>
            Assign
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {complaint && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-400">Asset</p>
                <p className="font-medium text-slate-700">{complaint.asset}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Location</p>
                <p className="font-medium text-slate-700">
                  {complaint.building} · {complaint.room}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Category</p>
                <p className="font-medium text-slate-700">{complaint.category}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Raised by</p>
                <p className="font-medium text-slate-700">{complaint.user?.name}</p>
              </div>
            </div>
          </div>
        )}

        <Select
          label="Technician"
          required
          placeholder="Select a technician…"
          options={techOptions}
          value={technicianId}
          onChange={(e) => setTechnicianId(e.target.value)}
        />

        <Select
          label="Priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          options={Object.values(PRIORITY).map((p) => ({ value: p, label: PRIORITY_LABELS[p] }))}
          hint="Adjust priority while assigning if the situation changed."
        />
      </div>
    </Modal>
  )
}

export function UpdateStatusModal({ open, onClose, complaint, onConfirm, loading }) {
  const [status, setStatus] = useState(complaint?.status || 'ASSIGNED')

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Update Status"
      subtitle={complaint?.id}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={() => onConfirm(status)} loading={loading}>
            Update status
          </Button>
        </>
      }
    >
      <Select
        label="New status"
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        options={Object.values(COMPLAINT_STATUS).map((s) => ({
          value: s,
          label: STATUS_LABELS[s],
        }))}
      />
    </Modal>
  )
}

export function ChangePriorityModal({ open, onClose, complaint, onConfirm, loading }) {
  const [priority, setPriority] = useState(complaint?.priority || 'MEDIUM')

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Change Priority"
      subtitle={complaint?.id}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={() => onConfirm(priority)} loading={loading}>
            Save priority
          </Button>
        </>
      }
    >
      <Select
        label="Priority"
        value={priority}
        onChange={(e) => setPriority(e.target.value)}
        options={Object.values(PRIORITY).map((p) => ({ value: p, label: PRIORITY_LABELS[p] }))}
      />
    </Modal>
  )
}
