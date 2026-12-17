import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Send, ScanLine, ArrowLeft, CheckCircle2, Info } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card, { CardHeader } from '../../components/common/Card'
import Input from '../../components/common/Input'
import Select from '../../components/common/Select'
import Textarea from '../../components/common/Textarea'
import Button from '../../components/common/Button'
import FileUpload from '../../components/common/FileUpload'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { assetService } from '../../services/assetService'
import { complaintService } from '../../services/complaintService'
import { departmentService, roomService } from '../../services/departmentService'
import { COMPLAINT_CATEGORIES, PRIORITY, PRIORITY_LABELS } from '../../utils/constants'
import { parseAssetCode } from '../../utils/qrUtils'

const EMPTY_FORM = {
  asset: '',
  assetCode: '',
  building: '',
  room: '',
  department: '',
  category: '',
  title: '',
  description: '',
  priority: 'MEDIUM',
  image: null,
}

export default function ComplaintForm() {
  const [departments, setDepartments] = useState([])
  useEffect(() => {
    departmentService.list().then(setDepartments).catch(() => {})
  }, [])
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const qrAsset = parseAssetCode(params.get('asset'))
  const qrRoom = (params.get('room') || '').trim()
  const qrCat = (params.get('cat') || '').trim()

  const [form, setForm] = useState(EMPTY_FORM)
  const [prefilled, setPrefilled] = useState(false)
  const [resolving, setResolving] = useState(false)
  const [lookupError, setLookupError] = useState('')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  // Pre-fill from a classroom QR code / ?room=CC-101&cat=Fan parameters.
  useEffect(() => {
    if (!qrRoom || qrAsset) return
    let active = true
    setResolving(true)
    setLookupError('')
    Promise.all([roomService.list(), assetService.list().catch(() => [])])
      .then(([roomList, assetList]) => {
        if (!active) return
        const room = roomList.find((r) => r.number.toUpperCase() === qrRoom.toUpperCase())
        if (!room) throw new Error(`Classroom "${qrRoom}" is not registered.`)
        const cat = qrCat || ''
        const match = cat
          ? assetList.find((a) => a.roomId === room.id && a.category === cat)
          : null
        setForm((f) => ({
          ...f,
          asset: match ? match.name : cat ? `${cat} (${room.number})` : f.asset,
          assetCode: match ? match.code : 'N/A',
          building: room.building || 'CC Block',
          room: room.number,
          department: 'Facilities',
          category: cat || f.category,
        }))
        setPrefilled(true)
        toast.success(`Classroom ${room.number} detected — details filled automatically`)
      })
      .catch((err) => {
        if (!active) return
        setLookupError(err.message)
        toast.warning(err.message || 'Classroom not found — please complete the details manually')
      })
      .finally(() => active && setResolving(false))
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qrRoom, qrCat, qrAsset])

  // Pre-fill from an asset QR code / ?asset= query parameter.
  useEffect(() => {
    if (!qrAsset) return
    let active = true
    setResolving(true)
    setLookupError('')
    assetService
      .getByCode(qrAsset)
      .then((asset) => {
        if (!active) return
        setForm((f) => ({
          ...f,
          asset: asset.name,
          assetCode: asset.code,
          building: asset.building,
          room: asset.room,
          department: asset.department,
          category: asset.category,
        }))
        setPrefilled(true)
        toast.success(`Asset ${asset.code} detected — details filled automatically`)
      })
      .catch((err) => {
        if (!active) return
        setLookupError(err.message)
        setForm((f) => ({ ...f, assetCode: qrAsset }))
        toast.warning('Asset not found in registry — please complete the details manually')
      })
      .finally(() => active && setResolving(false))

    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qrAsset])

  const validate = () => {
    const next = {}
    if (!form.asset.trim()) next.asset = 'Asset is required.'
    if (!form.building.trim()) next.building = 'Building is required.'
    if (!form.room.trim()) next.room = 'Room is required.'
    if (!form.category) next.category = 'Select a category.'
    if (!form.title.trim()) next.title = 'Give your complaint a short title.'
    if (form.description.trim().length < 10) next.description = 'Describe the issue in at least 10 characters.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!validate()) {
      toast.error('Please fix the highlighted fields.')
      return
    }
    setSubmitting(true)
    try {
      const departmentId = departments.find((d) => d.name === form.department)?.id || user.departmentId
      const created = await complaintService.create({
        assetId: null,
        asset: form.asset,
        assetCode: form.assetCode || 'N/A',
        building: form.building,
        buildingId: null,
        room: form.room,
        department: form.department || user.department,
        departmentId,
        category: form.category,
        title: form.title,
        description: form.description,
        priority: form.priority,
        image: form.image,
        user: { id: user.id, name: user.name, email: user.email, userType: user.userType },
        submittedBy: user.name,
      })
      toast.success(`Complaint ${created.id} submitted successfully`)
      navigate(`/user/complaints/${created.id}`)
    } catch (err) {
      toast.error(err.message || 'Failed to submit complaint.')
    } finally {
      setSubmitting(false)
    }
  }

  const isPrefilled = prefilled && Boolean(form.assetCode)

  const summary = useMemo(
    () =>
      [
        { label: 'Asset', value: form.asset },
        { label: 'Building', value: form.building },
        { label: 'Room', value: form.room },
        { label: 'Department', value: form.department },
      ].filter((s) => s.value),
    [form],
  )

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Report a Complaint"
        subtitle={
          qrAsset
            ? `Opened from QR scan · asset code ${qrAsset}`
            : qrRoom
              ? `Opened from classroom QR · ${qrRoom}${qrCat ? ` · ${qrCat}` : ''}`
              : 'Fill in the details of the campus issue you are facing.'
        }
        breadcrumbs={[
          { label: 'Dashboard', to: '/user/dashboard' },
          { label: 'My Complaints', to: '/user/complaints' },
          { label: 'New Complaint' },
        ]}
        actions={
          <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(-1)}>
            Back
          </Button>
        }
      />

      {(qrAsset || qrRoom) && (
        <div className="mb-5 rounded-xl border border-primary-200 bg-primary-50 px-4 py-3.5">
          {resolving ? (
            <p className="flex items-center gap-2 text-sm text-primary-700">
              <ScanLine size={16} className="animate-pulse" /> Looking up{' '}
              <span className="font-semibold">{qrRoom || qrAsset}</span>…
            </p>
          ) : lookupError ? (
            <p className="flex items-start gap-2 text-sm text-rose-600">
              <Info size={16} className="mt-0.5 shrink-0" /> {lookupError}
            </p>
          ) : (
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-600 text-white">
                  <CheckCircle2 size={14} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-primary-800">
                    {qrRoom ? 'Classroom' : 'Asset'} details auto-filled from QR code
                  </p>
                  <p className="mt-0.5 text-xs text-primary-600">
                    You can still adjust anything that looks incorrect.
                  </p>
                </div>
              </div>
              <Link
                to="/user/scan-qr"
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary-200 bg-white px-3 py-1.5 text-xs font-medium text-primary-700 transition hover:bg-primary-50"
              >
                <ScanLine size={13} /> Scan another
              </Link>
            </div>
          )}
        </div>
      )}

      <form onSubmit={submit} className="space-y-5">
        <Card>
          <CardHeader title="Asset & Location" subtitle="Where is the problem?" />
          {isPrefilled && (
            <div className="mb-4 grid grid-cols-2 gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:grid-cols-4">
              {summary.map((s) => (
                <div key={s.label}>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-600">
                    {s.label}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-emerald-900">{s.value}</p>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Asset"
              name="asset"
              required
              placeholder="e.g. Projector"
              value={form.asset}
              onChange={set('asset')}
              error={errors.asset}
              hint={form.assetCode ? `Asset code: ${form.assetCode}` : 'Tip: scan the QR sticker to auto-fill.'}
            />
            <Input
              label="Building"
              name="building"
              required
              placeholder="e.g. C Block"
              value={form.building}
              onChange={set('building')}
              error={errors.building}
            />
            <Input
              label="Room"
              name="room"
              required
              placeholder="e.g. C-204"
              value={form.room}
              onChange={set('room')}
              error={errors.room}
            />
            <Select
              label="Department"
              name="department"
              value={form.department}
              onChange={set('department')}
              placeholder="Select department…"
              options={departments.map((d) => ({ value: d.name, label: d.name }))}
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Complaint Details" subtitle="Describe what is wrong" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Category"
              name="category"
              required
              value={form.category}
              onChange={set('category')}
              placeholder="Select category…"
              options={COMPLAINT_CATEGORIES}
              error={errors.category}
            />
            <Select
              label="Priority"
              name="priority"
              value={form.priority}
              onChange={set('priority')}
              options={Object.values(PRIORITY).map((p) => ({ value: p, label: PRIORITY_LABELS[p] }))}
              hint="Critical issues block teaching or safety."
            />
          </div>

          <div className="mt-4">
            <Input
              label="Title"
              name="title"
              required
              placeholder="Short summary of the issue"
              value={form.title}
              onChange={set('title')}
              error={errors.title}
            />
          </div>

          <div className="mt-4">
            <Textarea
              label="Description"
              name="description"
              required
              rows={5}
              placeholder="What exactly is happening? When did it start? Any error messages?"
              value={form.description}
              onChange={set('description')}
              error={errors.description}
            />
          </div>

          <div className="mt-4">
            <FileUpload
              label="Photo (optional)"
              hint="A clear photo helps the technician prepare before visiting."
              value={form.image}
              onChange={(dataUrl) => setForm((f) => ({ ...f, image: dataUrl }))}
            />
          </div>
        </Card>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => navigate('/user/complaints')} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" icon={Send} loading={submitting} size="lg">
            Submit Complaint
          </Button>
        </div>
      </form>
    </div>
  )
}
