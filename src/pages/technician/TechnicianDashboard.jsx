import { Link, useNavigate } from 'react-router-dom'
import { Wrench, Inbox, Timer, CheckCircle2, ClipboardList, ArrowRight, MapPin, Calendar } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import Card, { CardHeader } from '../../components/common/Card'
import Button from '../../components/common/Button'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ErrorMessage from '../../components/common/ErrorMessage'
import EmptyState from '../../components/common/EmptyState'
import { StatusBadge, PriorityBadge } from '../../components/common/Badge'
import { useAuth } from '../../hooks/useAuth'
import { useFetch } from '../../hooks/useFetch'
import { dashboardService } from '../../services/dashboardService'
import { formatShortDate, classNames } from '../../utils/helpers'

export default function TechnicianDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const { data, loading, error, reload } = useFetch(
    () => dashboardService.getTechnicianStats(user.id),
    [user.id],
  )

  if (loading) return <LoadingSpinner label="Loading your assignments…" />
  if (error) return <ErrorMessage message={error} onRetry={reload} />
  if (!data) return null

  return (
    <div>
      <PageHeader
        title={`Technician Dashboard`}
        subtitle={`${user.name} · ${user.department} · track and update your assigned repairs`}
        actions={
          <Button icon={ArrowRight} onClick={() => navigate('/technician/complaints')}>
            View all assignments
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Assigned Complaints" value={data.total} icon={ClipboardList} tone="primary" />
        <StatCard label="New" value={data.new} icon={Inbox} tone="sky" />
        <StatCard label="In Progress" value={data.inProgress} icon={Timer} tone="amber" />
        <StatCard label="Resolved" value={data.resolved} icon={CheckCircle2} tone="emerald" />
      </div>

      <Card className="mt-5">
        <CardHeader
          title="My Assigned Complaints"
          subtitle="Complaints currently waiting on your action"
          icon={Wrench}
          action={
            <Link to="/technician/complaints">
              <Button variant="soft" size="sm" icon={ArrowRight}>
                Open work list
              </Button>
            </Link>
          }
        />

        {data.recent.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="No assignments yet"
            message="When a manager assigns you a complaint it will show up here."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {data.recent.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => navigate(`/technician/complaints/${c.id}`)}
                className="rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-primary-300 hover:shadow-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-primary-600">{c.id}</span>
                  <div className="flex gap-1.5">
                    <PriorityBadge priority={c.priority} />
                    <StatusBadge status={c.status} />
                  </div>
                </div>

                <p className="mt-2 line-clamp-2 text-sm font-medium text-slate-800">{c.title}</p>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <Wrench size={13} className="text-slate-400" /> {c.asset}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MapPin size={13} className="text-slate-400" /> {c.building} · {c.room}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Calendar size={13} className="text-slate-400" /> {formatShortDate(c.createdAt)}
                  </span>
                  <span
                    className={classNames(
                      'flex items-center gap-1.5 font-medium',
                      c.priority === 'CRITICAL' ? 'text-rose-600' : 'text-slate-500',
                    )}
                  >
                    {c.priority} priority
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
