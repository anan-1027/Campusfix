import { Link, useNavigate } from 'react-router-dom'
import {
  ClipboardList,
  Inbox,
  UserPlus,
  Timer,
  CheckCircle2,
  Archive,
  Layers,
  Flag,
  Tag,
  Building2,
  ArrowRight,
} from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import Card, { CardHeader } from '../../components/common/Card'
import Button from '../../components/common/Button'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ErrorMessage from '../../components/common/ErrorMessage'
import ChartCard from '../../components/dashboard/ChartCard'
import StatusPieChart from '../../components/dashboard/StatusPieChart'
import BarChartView from '../../components/dashboard/BarChartView'
import { StatusBadge, PriorityBadge } from '../../components/common/Badge'
import { useAuth } from '../../hooks/useAuth'
import { useFetch } from '../../hooks/useFetch'
import { dashboardService } from '../../services/dashboardService'
import { complaintService } from '../../services/complaintService'
import { formatShortDate } from '../../utils/helpers'

export default function ManagerDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const { data, loading, error, reload } = useFetch(
    async () => {
      const [stats, pendingList] = await Promise.all([
        dashboardService.getManagerStats(user.departmentId),
        complaintService.list({ departmentId: user.departmentId }),
      ])
      return { stats, list: pendingList }
    },
    [user?.departmentId],
  )

  if (loading) return <LoadingSpinner label="Loading department data…" />
  if (error) return <ErrorMessage message={error} onRetry={reload} />
  if (!data) return null

  const { stats, list } = data
  const recent = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6)

  return (
    <div>
      <PageHeader
        title="Department Manager Dashboard"
        subtitle={`${user.department} · overview of complaints, workload and resolution trends`}
        actions={
          <Button icon={ArrowRight} onClick={() => navigate('/manager/complaints')}>
            Manage complaints
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6">
        <StatCard label="Total" value={stats.total} icon={ClipboardList} tone="primary" />
        <StatCard label="Pending" value={stats.pending} icon={Inbox} tone="sky" />
        <StatCard label="Assigned" value={stats.assigned} icon={UserPlus} tone="violet" />
        <StatCard label="In Progress" value={stats.inProgress} icon={Timer} tone="amber" />
        <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Closed" value={stats.closed} icon={Archive} tone="slate" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ChartCard title="Complaints by Status" subtitle="Current department workload" icon={Layers}>
          <StatusPieChart data={stats.byStatus} centerLabel="Total" />
        </ChartCard>
        <ChartCard title="Complaints by Priority" subtitle="How urgent are the open issues?" icon={Flag}>
          <StatusPieChart data={stats.byPriority} centerLabel="Total" />
        </ChartCard>
        <ChartCard title="Complaints by Category" subtitle="Most affected asset categories" icon={Tag}>
          <BarChartView data={stats.byCategory} horizontal />
        </ChartCard>
        <ChartCard title="Complaints by Building" subtitle="Where issues are concentrated" icon={Building2}>
          <BarChartView data={stats.byBuilding} fill="#6366f1" />
        </ChartCard>
      </div>

      <Card className="mt-5">
        <CardHeader
          title="Recent Department Complaints"
          subtitle="Latest submissions in your department"
          action={
            <Link to="/manager/complaints">
              <Button variant="soft" size="sm" icon={ArrowRight}>
                View all
              </Button>
            </Link>
          }
        />
        <div className="overflow-x-auto scrollbar-thin">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-400">
                <th className="px-3 py-2.5 font-semibold">ID</th>
                <th className="px-3 py-2.5 font-semibold">User</th>
                <th className="px-3 py-2.5 font-semibold">Complaint</th>
                <th className="px-3 py-2.5 font-semibold">Location</th>
                <th className="px-3 py-2.5 font-semibold">Priority</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="px-3 py-2.5 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {recent.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => navigate(`/manager/complaints/${c.id}`)}
                  className="cursor-pointer transition hover:bg-primary-50/40"
                >
                  <td className="px-3 py-3 font-semibold text-primary-600">{c.id}</td>
                  <td className="px-3 py-3 text-slate-700">{c.user?.name}</td>
                  <td className="max-w-[220px] truncate px-3 py-3 text-slate-600">{c.title}</td>
                  <td className="px-3 py-3 text-slate-500">
                    {c.building} · {c.room}
                  </td>
                  <td className="px-3 py-3">
                    <PriorityBadge priority={c.priority} />
                  </td>
                  <td className="px-3 py-3">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-500">
                    {formatShortDate(c.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
