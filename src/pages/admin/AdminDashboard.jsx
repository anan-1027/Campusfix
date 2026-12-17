import {
  Users,
  Building2,
  Boxes,
  ClipboardList,
  Clock,
  CheckCircle2,
  Tag,
  Layers,
} from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import StatCard from '../../components/common/StatCard'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ErrorMessage from '../../components/common/ErrorMessage'
import ChartCard from '../../components/dashboard/ChartCard'
import StatusPieChart from '../../components/dashboard/StatusPieChart'
import BarChartView from '../../components/dashboard/BarChartView'
import AreaChartView from '../../components/dashboard/AreaChartView'
import { useFetch } from '../../hooks/useFetch'
import { dashboardService } from '../../services/dashboardService'

export default function AdminDashboard() {
  const { data, loading, error, reload } = useFetch(() => dashboardService.getAdminStats(), [])

  if (loading) return <LoadingSpinner label="Loading platform statistics…" />
  if (error) return <ErrorMessage message={error} onRetry={reload} />
  if (!data) return null

  return (
    <div>
      <PageHeader
        title="Administrator Dashboard"
        subtitle="Campus-wide overview of users, infrastructure and maintenance activity."
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6">
        <StatCard label="Total Users" value={data.totalUsers} icon={Users} tone="primary" />
        <StatCard label="Departments" value={data.totalDepartments} icon={Building2} tone="violet" />
        <StatCard label="Assets" value={data.totalAssets} icon={Boxes} tone="sky" />
        <StatCard label="Total Complaints" value={data.totalComplaints} icon={ClipboardList} tone="slate" />
        <StatCard label="Pending" value={data.pendingComplaints} icon={Clock} tone="amber" />
        <StatCard label="Resolved" value={data.resolvedComplaints} icon={CheckCircle2} tone="emerald" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ChartCard
          title="Monthly Complaints"
          subtitle="Trend over the last 8 months"
          icon={Layers}
        >
          <AreaChartView data={data.monthly} color="#4f46e5" />
        </ChartCard>

        <ChartCard title="Complaints by Status" subtitle="Platform-wide status split" icon={Layers}>
          <StatusPieChart data={data.byStatus} centerLabel="Total" />
        </ChartCard>

        <ChartCard
          title="Complaints by Department"
          subtitle="Which departments raise the most issues"
          icon={Building2}
        >
          <BarChartView data={data.byDepartment} horizontal fill="#6366f1" />
        </ChartCard>

        <ChartCard title="Complaints by Building" subtitle="Infrastructure hotspots" icon={Building2}>
          <BarChartView data={data.byBuilding} fill="#0ea5e9" />
        </ChartCard>

        <ChartCard
          title="Complaints by Category"
          subtitle="Asset categories most affected"
          icon={Tag}
          className="lg:col-span-2"
        >
          <BarChartView data={data.byCategory} fill="#8b5cf6" />
        </ChartCard>
      </div>
    </div>
  )
}
