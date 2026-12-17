import { Link, useNavigate } from 'react-router-dom'
import {
  ClipboardList,
  Send,
  Timer,
  CheckCircle2,
  Archive,
  PlusCircle,
  ScanLine,
  ArrowRight,
} from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import Card, { CardHeader } from '../../components/common/Card'
import Button from '../../components/common/Button'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ErrorMessage from '../../components/common/ErrorMessage'
import EmptyState from '../../components/common/EmptyState'
import StatusChart from '../../components/dashboard/StatusPieChart'
import { StatusBadge, PriorityBadge } from '../../components/common/Badge'
import { useAuth } from '../../hooks/useAuth'
import { useFetch } from '../../hooks/useFetch'
import { complaintService } from '../../services/complaintService'
import { dashboardService } from '../../services/dashboardService'
import { formatShortDate } from '../../utils/helpers'

export default function UserDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const { data, loading, error, reload } = useFetch(
    async () => {
      const [stats, recent] = await Promise.all([
        dashboardService.getUserStats(user.id),
        complaintService.list({ userId: user.id }),
      ])
      return { stats, recent: recent.slice(0, 6) }
    },
    [user?.id],
  )

  if (loading) return <LoadingSpinner label="Loading your dashboard…" />
  if (error) return <ErrorMessage message={error} onRetry={reload} />
  if (!data) return null

  const { stats, recent } = data

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user.name.split(' ')[0]}`}
        subtitle="Track your complaints and report new campus issues."
        actions={
          <>
            <Button variant="secondary" icon={ScanLine} onClick={() => navigate('/user/scan-qr')}>
              Scan QR Code
            </Button>
            <Button icon={PlusCircle} onClick={() => navigate('/user/complaints/new')}>
              Report Complaint
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <StatCard label="Total Complaints" value={stats.total} icon={ClipboardList} tone="primary" />
        <StatCard label="Submitted" value={stats.submitted} icon={Send} tone="sky" />
        <StatCard label="In Progress" value={stats.inProgress} icon={Timer} tone="amber" />
        <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Closed" value={stats.closed} icon={Archive} tone="slate" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent Complaints"
            subtitle="Your latest submissions and their current status"
            action={
              <Link to="/user/complaints">
                <Button variant="soft" size="sm" icon={ArrowRight}>
                  View all
                </Button>
              </Link>
            }
          />
          {recent.length === 0 ? (
            <EmptyState
              title="No complaints yet"
              message="Report your first campus issue to see it tracked here."
              action={
                <Button icon={PlusCircle} onClick={() => navigate('/user/complaints/new')}>
                  Report a complaint
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {recent.map((c) => (
                <Link
                  key={c.id}
                  to={`/user/complaints/${c.id}`}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-primary-300 hover:bg-primary-50/40 hover:shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-primary-600">{c.id}</span>
                      <PriorityBadge priority={c.priority} />
                    </div>
                    <p className="mt-1 truncate text-sm font-medium text-slate-800">{c.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {c.asset} · {c.building} {c.room} · {formatShortDate(c.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={c.status} />
                  <ArrowRight size={16} className="hidden shrink-0 text-slate-300 sm:block" />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Complaint Statistics" subtitle="Distribution across statuses" />
            <div className="h-56">
              <StatusChart data={stats.chart} centerLabel="Total" />
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-primary-600 to-primary-800 !border-primary-700">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15 text-white">
                <ScanLine size={20} />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">Facility issue nearby?</p>
                <p className="text-xs text-primary-100">Scan the asset QR sticker to pre-fill details.</p>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                className="flex-1 bg-white/95"
                onClick={() => navigate('/user/scan-qr')}
              >
                Scan QR
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="flex-1 bg-white/10 text-white hover:bg-white/20"
                onClick={() => navigate('/user/complaints/new')}
              >
                Report manually
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
