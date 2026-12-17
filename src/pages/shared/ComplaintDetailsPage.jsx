import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  MapPin,
  Building2,
  Tag,
  Calendar,
  UserRound,
  Wrench,
  MessageSquare,
  Image as ImageIcon,
  CheckCircle2,
  RotateCcw,
  UserPlus,
  Flag,
  RefreshCw,
  Mail,
} from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card, { CardHeader } from '../../components/common/Card'
import Button from '../../components/common/Button'
import Textarea from '../../components/common/Textarea'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ErrorMessage from '../../components/common/ErrorMessage'
import StatusTimeline from '../../components/common/StatusTimeline'
import { StatusBadge, PriorityBadge } from '../../components/common/Badge'
import { AssignTechnicianModal, ChangePriorityModal, UpdateStatusModal } from '../../components/modals/ComplaintModals'
import EmailModal from '../../components/modals/EmailModal'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { useFetch } from '../../hooks/useFetch'
import { complaintService } from '../../services/complaintService'
import { ROLES, COMPLAINT_STATUS, STATUS_LABELS } from '../../utils/constants'
import { formatDate, formatDateTime, classNames } from '../../utils/helpers'

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50/60 px-3.5 py-3">
      <span className="mt-0.5 text-slate-400">
        <Icon size={16} />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
        <p className="mt-0.5 truncate text-sm font-medium text-slate-700">{value || '—'}</p>
      </div>
    </div>
  )
}

function ImagePanel({ title, src, icon: Icon = ImageIcon }) {
  return (
    <div>
      <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
        <Icon size={13} /> {title}
      </p>
      {src ? (
        <img
          src={src}
          alt={title}
          className="h-40 w-full rounded-lg border border-slate-200 object-cover"
        />
      ) : (
        <div className="flex h-40 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-400">
          <ImageIcon size={22} />
          <p className="mt-1.5 text-xs">No image provided</p>
        </div>
      )}
    </div>
  )
}

export default function ComplaintDetailsPage({ backTo }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const toast = useToast()

  const { data: complaint, loading, error, reload, setData } = useFetch(
    () => complaintService.getById(id),
    [id],
  )

  const [comment, setComment] = useState('')
  const [addingComment, setAddingComment] = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)
  const [priorityOpen, setPriorityOpen] = useState(false)
const [statusOpen, setStatusOpen] = useState(false)
const [emailOpen, setEmailOpen] = useState(false)
const [busy, setBusy] = useState(false)

  if (loading) return <LoadingSpinner label="Loading complaint…" />
  if (error) return <ErrorMessage message={error} onRetry={reload} />
  if (!complaint) return <ErrorMessage message="Complaint not found." onRetry={reload} />

  const isOwner = complaint.user?.id === user.id
  const isManager = user.role === ROLES.MANAGER || user.role === ROLES.ADMIN
  const isTechnician = user.role === ROLES.TECHNICIAN
  const canConfirm = isOwner && complaint.status === COMPLAINT_STATUS.RESOLVED

  const addComment = async () => {
    if (!comment.trim()) return
    setAddingComment(true)
    try {
      const updated = await complaintService.addComment(id, {
        text: comment.trim(),
        author: user.name,
        role: user.role,
      })
      setData(updated)
      setComment('')
      toast.success('Comment added')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setAddingComment(false)
    }
  }

  const confirmResolution = async (confirmed) => {
    setBusy(true)
    try {
      const updated = await complaintService.confirmResolution(id, { confirmed })
      setData(updated)
      toast.success(
        confirmed
          ? 'Thanks! Complaint marked as closed.'
          : 'Complaint reopened — a technician will review it again.',
      )
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleAssign = async (payload) => {
    setBusy(true)
    try {
      const updated = await complaintService.assign(id, payload)
      setData(updated)
      setAssignOpen(false)
      toast.success(`Complaint assigned to ${payload.technicianName}`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handlePriority = async (priority) => {
    setBusy(true)
    try {
      const updated = await complaintService.updateStatus(id, { status: complaint.status, notes: `Priority changed to ${priority}.` })
      const patched = { ...updated, priority }
      setData(patched)
      setPriorityOpen(false)
      toast.success('Priority updated')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleStatus = async (status) => {
    setBusy(true)
    try {
      const updated = await complaintService.updateStatus(id, { status })
      setData(updated)
      setStatusOpen(false)
      toast.success(`Status updated to ${STATUS_LABELS[status]}`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const backPath = backTo || (isManager ? '/manager/complaints' : isTechnician ? '/technician/complaints' : '/user/complaints')

  return (
    <div>
      <PageHeader
        title={complaint.id}
        subtitle={complaint.title}
        breadcrumbs={[
          { label: 'Dashboard' },
          { label: isManager ? 'Department Complaints' : isTechnician ? 'My Assignments' : 'My Complaints', to: backPath },
          { label: complaint.id },
        ]}
        actions={
          <>
            <StatusBadge status={complaint.status} className="!text-xs !py-1.5" />
            <PriorityBadge priority={complaint.priority} className="!text-xs !py-1.5" />
            <Button variant="secondary" icon={Mail} onClick={() => setEmailOpen(true)}>
              Email
            </Button>
            <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(backPath)}>
              Back
            </Button>
          </>
        }
      />

      <EmailModal
        open={emailOpen}
        onClose={() => setEmailOpen(false)}
        complaintId={complaint.id}
        complaintTitle={complaint.title}
      />

      {canConfirm && (
        <div className="mb-5 flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 size={18} />
            </span>
            <div>
              <p className="text-sm font-semibold text-emerald-800">Is the problem actually fixed?</p>
              <p className="text-xs text-emerald-600">
                The technician marked this complaint as resolved. Confirm only if it works properly now.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="secondary" icon={RotateCcw} disabled={busy} onClick={() => confirmResolution(false)}>
              No, Reopen
            </Button>
            <Button variant="success" icon={CheckCircle2} loading={busy} onClick={() => confirmResolution(true)}>
              Yes, Confirm
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader
              title={complaint.title}
              subtitle={`Submitted ${formatDate(complaint.createdAt)}`}
              action={
                <div className="flex flex-wrap gap-2">
                  {isManager && (
                    <>
                      <Button size="sm" variant="soft" icon={UserPlus} onClick={() => setAssignOpen(true)}>
                        Assign
                      </Button>
                      <Button size="sm" variant="secondary" icon={Flag} onClick={() => setPriorityOpen(true)}>
                        Priority
                      </Button>
                      <Button size="sm" variant="secondary" icon={RefreshCw} onClick={() => setStatusOpen(true)}>
                        Status
                      </Button>
                    </>
                  )}
                  {isTechnician && (
                    <Link to={`/technician/complaints/${complaint.id}`}>
                      <Button size="sm" icon={Wrench}>
                        Open repair form
                      </Button>
                    </Link>
                  )}
                </div>
              }
            />

            <p className="whitespace-pre-line text-sm leading-7 text-slate-600">{complaint.description}</p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <DetailRow icon={Tag} label="Asset" value={`${complaint.asset} (${complaint.assetCode})`} />
              <DetailRow
                icon={MapPin}
                label="Location"
                value={`${complaint.building} · ${complaint.room}`}
              />
              <DetailRow icon={Building2} label="Department" value={complaint.department} />
              <DetailRow icon={Calendar} label="Category" value={complaint.category} />
              <DetailRow icon={UserRound} label="Reported by" value={complaint.user?.name} />
              <DetailRow
                icon={Wrench}
                label="Assigned technician"
                value={complaint.assignedTechnician?.name || 'Not assigned yet'}
              />
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <ImagePanel title="Complaint photo" src={complaint.image} />
              <ImagePanel
                title="Repair / proof photo"
                src={complaint.repairImage}
                icon={Wrench}
              />
            </div>

            {complaint.repairNotes && (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-700">
                  <Wrench size={13} /> Repair notes
                </p>
                <p className="mt-1.5 text-sm leading-6 text-amber-900/80">{complaint.repairNotes}</p>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Comments"
              subtitle={`${complaint.comments?.length || 0} message${(complaint.comments?.length || 0) === 1 ? '' : 's'}`}
              icon={MessageSquare}
            />
            <div className="space-y-3">
              {(complaint.comments || []).length === 0 && (
                <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-400">
                  No comments yet.
                </p>
              )}
              {(complaint.comments || []).map((c) => (
                <div key={c.id} className="flex gap-3 rounded-lg bg-slate-50 p-3.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700">
                    {c.author.split(' ').map((p) => p[0]).slice(0, 2).join('')}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-800">{c.author}</p>
                      <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500 ring-1 ring-slate-200">
                        {c.role}
                      </span>
                      <span className="text-[11px] text-slate-400">{formatDateTime(c.at)}</span>
                    </div>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{c.text}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex gap-2">
              <Textarea
                rows={2}
                placeholder="Add a comment…"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="!py-2.5"
              />
              <Button
                className="self-end"
                loading={addingComment}
                disabled={!comment.trim()}
                onClick={addComment}
              >
                Send
              </Button>
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Status Timeline" subtitle={`Current: ${STATUS_LABELS[complaint.status]}`} />
            <StatusTimeline history={complaint.history || []} currentStatus={complaint.status} />
          </Card>

          <Card>
            <CardHeader title="Status History" />
            <div className="space-y-2.5">
              {[...(complaint.history || [])].reverse().map((h, idx) => (
                <div key={`${h.status}-${idx}`} className="rounded-lg border border-slate-100 bg-slate-50/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={h.status} />
                    <span className="text-[11px] text-slate-400">{formatDateTime(h.at)}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">
                    <span className={classNames('font-semibold', 'text-slate-600')}>{h.by}</span>
                    {h.note ? ` · ${h.note}` : ''}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <AssignTechnicianModal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        complaint={complaint}
        onConfirm={handleAssign}
        loading={busy}
      />
      <ChangePriorityModal
        open={priorityOpen}
        onClose={() => setPriorityOpen(false)}
        complaint={complaint}
        onConfirm={handlePriority}
        loading={busy}
      />
      <UpdateStatusModal
        open={statusOpen}
        onClose={() => setStatusOpen(false)}
        complaint={complaint}
        onConfirm={handleStatus}
        loading={busy}
      />
    </div>
  )
}
