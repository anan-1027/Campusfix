import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Tag,
  Building2,
  DoorOpen,
  Layers,
  Activity,
  ClipboardList,
  Calendar,
  ShieldCheck,
  QrCode,
} from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card, { CardHeader } from '../../components/common/Card'
import Button from '../../components/common/Button'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ErrorMessage from '../../components/common/ErrorMessage'
import QRCodePanel from '../../components/common/QRCodePanel'
import { StatusBadge, PriorityBadge } from '../../components/common/Badge'
import { useToast } from '../../hooks/useToast'
import { useFetch } from '../../hooks/useFetch'
import { assetService } from '../../services/assetService'
import { complaintService } from '../../services/complaintService'
import { ASSET_STATUS, STATUS_LABELS } from '../../utils/constants'
import { formatShortDate, formatDate } from '../../utils/helpers'

const STATUS_STYLES = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  MAINTENANCE: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  RETIRED: 'bg-slate-100 text-slate-500 ring-slate-500/15',
}

function InfoRow({ icon: Icon, label, value }) {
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

export default function AssetDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [qrSeed, setQrSeed] = useState(0)
  const [regenerating, setRegenerating] = useState(false)

  const { data: asset, loading, error, reload } = useFetch(() => assetService.getById(id), [id])
  const { data: complaints = [] } = useFetch(
    async () => {
      const all = await complaintService.list()
      return all.filter((c) => c.assetCode === asset?.code)
    },
    [asset?.code],
    { immediate: Boolean(asset) },
  )

  if (loading) return <LoadingSpinner label="Loading asset…" />
  if (error) return <ErrorMessage message={error} onRetry={reload} />
  if (!asset) return <ErrorMessage message="Asset not found." onRetry={reload} />

  const regenerate = () => {
    setRegenerating(true)
    setTimeout(() => {
      setQrSeed((s) => s + 1)
      setRegenerating(false)
      toast.success('QR code regenerated for the current complaint URL')
    }, 700)
  }

  return (
    <div>
      <PageHeader
        title={asset.name}
        subtitle={`${asset.code} · ${asset.building} · ${asset.room}`}
        breadcrumbs={[
          { label: 'Dashboard', to: '/admin/dashboard' },
          { label: 'Assets', to: '/admin/assets' },
          { label: asset.code },
        ]}
        actions={
          <>
            <span className={`rounded-full px-3 py-1.5 text-xs font-semibold uppercase ring-1 ring-inset ${STATUS_STYLES[asset.status]}`}>
              {asset.status}
            </span>
            <Link to="/admin/assets">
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
            <CardHeader title="Asset information" subtitle={`Registered ${formatDate(asset.createdAt)}`} />
            <div className="grid gap-3 sm:grid-cols-2">
              <InfoRow icon={Tag} label="Asset name" value={asset.name} />
              <InfoRow icon={Layers} label="Category" value={asset.category} />
              <InfoRow icon={Building2} label="Department" value={asset.department} />
              <InfoRow icon={Building2} label="Building" value={asset.building} />
              <InfoRow icon={DoorOpen} label="Room" value={asset.room} />
              <InfoRow
                icon={Activity}
                label="Current status"
                value={ASSET_STATUS[asset.status] || asset.status}
              />
              <InfoRow icon={Calendar} label="Purchase date" value={formatShortDate(asset.purchaseDate)} />
              <InfoRow icon={ShieldCheck} label="Warranty till" value={formatShortDate(asset.warrantyTill)} />
            </div>
            {asset.description && (
              <p className="mt-4 rounded-lg border border-slate-100 bg-white p-4 text-sm leading-6 text-slate-600">
                {asset.description}
              </p>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Complaint history"
              subtitle={`${complaints.length} complaint${complaints.length === 1 ? '' : 's'} logged against this asset`}
              icon={ClipboardList}
            />
            {complaints.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-400">
                No complaints recorded for this asset yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {complaints.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => navigate(`/admin/dashboard`)}
                    className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5 text-left transition hover:border-primary-300 hover:bg-primary-50/40"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-primary-600">{c.id}</span>
                        <PriorityBadge priority={c.priority} />
                      </div>
                      <p className="mt-1 truncate text-sm font-medium text-slate-800">{c.title}</p>
                      <p className="mt-0.5 text-xs text-slate-400">{formatShortDate(c.createdAt)}</p>
                    </div>
                    <StatusBadge status={c.status} />
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Asset QR Code"
              subtitle="Encodes the pre-filled complaint URL"
              icon={QrCode}
            />
            <QRCodePanel
              key={qrSeed}
              assetCode={asset.code}
              regenerating={regenerating}
              onRegenerate={regenerate}
            />
            <p className="mt-4 rounded-lg bg-primary-50 px-3.5 py-3 text-xs leading-5 text-primary-700">
              Print this sticker and paste it on the asset. Anyone scanning it opens the complaint form
              with asset, building, room and department already filled.
            </p>
          </Card>

          <Card>
            <CardHeader title="Quick stats" />
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
                <span className="flex items-center gap-2 text-sm text-slate-600">
                  <ClipboardList size={15} className="text-slate-400" /> Complaint count
                </span>
                <span className="text-lg font-bold text-slate-900">{asset.complaintCount}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
                <span className="flex items-center gap-2 text-sm text-slate-600">
                  <Activity size={15} className="text-slate-400" /> Registered
                </span>
                <span className="text-sm font-semibold text-slate-800">{formatShortDate(asset.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
                <span className="flex items-center gap-2 text-sm text-slate-600">
                  <Layers size={15} className="text-slate-400" /> Asset ID
                </span>
                <span className="font-mono text-sm font-semibold text-slate-800">{asset.id}</span>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-slate-400">
              Statuses tracked: {Object.values(ASSET_STATUS).join(' · ')} · Latest complaint status:{' '}
              {complaints[0] ? STATUS_LABELS[complaints[0].status] : '—'}
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}
