import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

export const PALETTE = [
  '#4f46e5',
  '#0ea5e9',
  '#f59e0b',
  '#10b981',
  '#f43f5e',
  '#8b5cf6',
  '#14b8a6',
  '#64748b',
  '#ec4899',
  '#84cc16',
]

const DEFAULT_COLORS = {
  SUBMITTED: '#0ea5e9',
  ASSIGNED: '#8b5cf6',
  IN_PROGRESS: '#f59e0b',
  RESOLVED: '#10b981',
  CLOSED: '#64748b',
  REOPENED: '#f43f5e',
  LOW: '#94a3b8',
  MEDIUM: '#0ea5e9',
  HIGH: '#f59e0b',
  CRITICAL: '#f43f5e',
}

export function colorFor(name, index = 0) {
  return DEFAULT_COLORS[name] || PALETTE[index % PALETTE.length]
}

export default function StatusPieChart({ data = [], dataKey = 'value', centerLabel }) {
  const total = data.reduce((sum, d) => sum + (d.value || 0), 0)
  const hasData = total > 0

  if (!hasData) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-slate-400">
        No data to display yet.
      </div>
    )
  }

  return (
    <div className="relative h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey={dataKey}
            nameKey="name"
            innerRadius="58%"
            outerRadius="82%"
            paddingAngle={3}
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={colorFor(entry.name, index)} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value, name) => [value, name]}
            contentStyle={{
              borderRadius: 10,
              border: '1px solid #e2e8f0',
              fontSize: 12,
              boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
            }}
          />
          <Legend
            verticalAlign="bottom"
            height={34}
            iconType="circle"
            iconSize={8}
            formatter={(value) => (
              <span style={{ color: '#64748b', fontSize: 11 }}>{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
      {centerLabel && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-8">
          <span className="text-2xl font-bold text-slate-900">{total}</span>
          <span className="text-[11px] uppercase tracking-wide text-slate-400">{centerLabel}</span>
        </div>
      )}
    </div>
  )
}
