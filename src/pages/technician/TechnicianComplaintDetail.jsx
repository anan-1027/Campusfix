import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Wrench,
  MapPin,
  Tag,
  UserRound,
  Send,
  CheckCircle2,
  Image as ImageIcon,
} from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card, { CardHeader } from '../../components/common/Card'
import Button from '../../components/common/Button'
import Select from '../../components/common/Select'
import Textarea from '../../components/common/Textarea'
import FileUpload from '../../components/common/FileUpload'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ErrorMessage from '../../components/common/ErrorMessage'
import StatusTimeline from '../../components/common/StatusTimeline'
import { StatusBadge, PriorityBadge } from '../../components/common/Badge'
import { useToast } from '../../hooks/useToast'
import { useFetch } from '../../hooks/useFetch'
import { complaintService } from '../../services/complaintService'
import {
  COMPLAINT_STATUS,
  STATUS_LABELS,
  STATUS_FLOW,
} from '../../utils/constants'
import { formatDate, formatDateTime, classNames } from '../../utils/helpers'

const TECHNICIAN_STATUS_OPTIONS = [
  { value: COMPLAINT_STATUS.ASSIGNED, label: 'Assigned (not started)' },
  { value: COMPLAINT_STATUS.IN_PROGRESS, label: 'In Progress' },
  { value: COMPLAINT_STATUS.RESOLVED, label: 'Resolved (ready for confirmation)' },
]

export default function TechnicianComplaintDetail() {
  const { id } = useParams()
  const toast = useToast()

  const { data: complaint, loading, error, reload, setData } = useFetch(
    () => complaintService.getById(id),
    [id],
  )

  const [form, setForm] = useState({ status: '', notes: '', image: null })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (complaint) {
      setForm({
        status:
          complaint.status === COMPLAINT_STATUS.SUBMITTED
            ? COMPLAINT_STATUS.ASSIGNED
            : complaint.status,
        notes: complaint.repairNotes || '',
        image: complaint.repairImage || null,
      })
    }
  }, [complaint?.id, complaint?.status])

  if (loading) return <LoadingSpinner label="Loading complaint…" />
  if (error) return <ErrorMessage message={error} onRetry={reload} />
  if (!complaint) return <ErrorMessage message="Complaint not found." onRetry={reload} />

  const allowedStatuses = TECHNICIAN_STATUS_OPTIONS.filter((opt) => {
    if (opt.value === COMPLAINT_STATUS.ASSIGNED) return true
    if (opt.value === COMPLAINT_STATUS.IN_PROGRESS) {
      return [COMPLAINT_STATUS.ASSIGNED, COMPLAINT_STATUS.IN_PROGRESS, COMPLAINT_STATUS.REOPENED].includes(complaint.status)
    }
    if (opt.value === COMPLAINT_STATUS.RESOLVED) {
      return [COMPLAINT_STATUS.ASSIGNED, COMPLAINT_STATUS.IN_PROGRESS, COMPLAINT_STATUS.REOPENED].includes(complaint.status)
    }
    return true
  })

  const submit = async (e) => {
    e.preventDefault()
    if (!form.notes.trim() && form.status === COMPLAINT_STATUS.RESOLVED) {
      toast.error('Add repair notes before marking as resolved.')
      return
    }
    setSubmitting(true)
    try {
      const updated = await complaintService.updateStatus(id, {
        status: form.status,
        notes: form.notes.trim() || undefined,
        repairImage: form.image || undefined,
      })
      setData(updated)
      toast.success(`Update saved — status is now ${STATUS_LABELS[form.status]}`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const quickResolve = async () => {
    setSubmitting(true)
    try {
      const updated = await complaintService.updateStatus(id, {
        status: COMPLAINT_STATUS.RESOLVED,
        notes: form.notes.trim() || 'Issue fixed and tested.',
        repairImage: form.image || undefined,
      })
      setData(updated)
      setForm((f) => ({ ...f, status: COMPLAINT_STATUS.RESOLVED }))
      toast.success('Complaint marked as resolved — waiting for user confirmation')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div>
      <PageHeader
        title={`Repair · ${complaint.id}`}
        subtitle={complaint.title}
        breadcrumbs={[
          { label: 'Dashboard', to: '/technician/dashboard' },
          { label: 'My Assignments', to: '/technician/complaints' },
          { label: complaint.id },
        ]}
        actions={
          <>
            <StatusBadge status={complaint.status} className="!text-xs !py-1.5" />
            <PriorityBadge priority={complaint.priority} className="!text-xs !py-1.5" />
            <Link to="/technician/complaints">
              <Button variant="secondary" icon={ArrowLeft}>
                Back
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Complaint details" subtitle={`Reported ${formatDate(complaint.createdAt)}`} />
            <p className="whitespace-pre-line text-sm leading-7 text-slate-600">{complaint.description}</p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-100 bg-slate-50/60 px-3.5 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Asset</p>
                <p className="mt-0.5 text-sm font-medium text-slate-700">
                  {complaint.asset} ({complaint.assetCode})
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/60 px-3.5 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Location</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                  <MapPin size={14} className="text-slate-400" />
                  {complaint.building} · {complaint.room}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/60 px-3.5 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Category</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                  <Tag size={14} className="text-slate-400" /> {complaint.category}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/60 px-3.5 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Reported by</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                  <UserRound size={14} className="text-slate-400" /> {complaint.user?.name}
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <ImageIcon size={13} /> User photo
                </p>
                {complaint.image ? (
                  <img
                    src={complaint.image}
                    alt="Complaint"
                    className="h-44 w-full rounded-lg border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-44 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-400">
                    <ImageIcon size={22} />
                    <p className="mt-1.5 text-xs">No photo provided</p>
                  </div>
                )}
              </div>
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <Wrench size={13} /> Current repair proof
                </p>
                {complaint.repairImage ? (
                  <img
                    src={complaint.repairImage}
                    alt="Repair proof"
                    className="h-44 w-full rounded-lg border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-44 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-400">
                    <Wrench size={22} />
                    <p className="mt-1.5 text-xs">Not uploaded yet</p>
                  </div>
                )}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Repair update form"
              subtitle="Change status, add notes and attach proof"
              icon={Wrench}
            />
            <form onSubmit={submit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Status"
                  name="status"
                  required
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  options={allowedStatuses}
                />
                <div className="flex items-end">
                  <Button
                    type="button"
                    variant="success"
                    icon={CheckCircle2}
                    fullWidth
                    loading={submitting}
                    disabled={[COMPLAINT_STATUS.RESOLVED, COMPLAINT_STATUS.CLOSED].includes(complaint.status)}
                    onClick={quickResolve}
                  >
                    Mark complaint resolved
                  </Button>
                </div>
              </div>

              <Textarea
                label="Repair notes"
                name="notes"
                rows={4}
                placeholder="What was diagnosed? What parts/actions were used? Any follow-up needed?"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                hint="Required when marking the complaint as resolved."
              />

              <FileUpload
                label="Repair / proof image"
                compact
                hint="A photo of the completed repair builds user trust."
                value={form.image}
                onChange={(dataUrl) => setForm((f) => ({ ...f, image: dataUrl }))}
              />

              <div className="flex justify-end">
                <Button type="submit" icon={Send} loading={submitting}>
                  Submit update
                </Button>
              </div>
            </form>
          </Card>

          {complaint.repairNotes && (
            <Card>
              <CardHeader title="Last repair notes" />
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900/80">
                {complaint.repairNotes}
              </p>
            </Card>
          )}
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Status Timeline" subtitle={`Current: ${STATUS_LABELS[complaint.status]}`} />
            <StatusTimeline history={complaint.history || []} currentStatus={complaint.status} />
          </Card>

          <Card>
            <CardHeader title="Activity history" />
            <div className="space-y-2.5">
              {[...(complaint.history || [])].reverse().map((h, idx) => (
                <div key={`${h.status}-${idx}`} className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={h.status} />
                    <span className="text-[11px] text-slate-400">{formatDateTime(h.at)}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">
                    <span className="font-semibold text-slate-600">{h.by}</span>
                    {h.note ? ` · ${h.note}` : ''}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="bg-slate-50">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Workflow</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {STATUS_FLOW.map((s, i) => (
                <span key={s} className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span
                    className={classNames(
                      'rounded-md px-2 py-1 text-[10px] font-semibold uppercase',
                      complaint.status === s ? 'bg-primary-600 text-white' : 'bg-white text-slate-500 ring-1 ring-slate-200',
                    )}
                  >
                    {STATUS_LABELS[s]}
                  </span>
                  {i < STATUS_FLOW.length - 1 && <span className="text-slate-300">→</span>}
                </span>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
