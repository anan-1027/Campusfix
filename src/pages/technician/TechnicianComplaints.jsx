import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, Wrench, ListFilter } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Button from '../../components/common/Button'
import SearchInput from '../../components/common/SearchInput'
import Select from '../../components/common/Select'
import Table from '../../components/common/Table'
import Pagination from '../../components/common/Pagination'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ErrorMessage from '../../components/common/ErrorMessage'
import EmptyState from '../../components/common/EmptyState'
import { StatusBadge, PriorityBadge } from '../../components/common/Badge'
import { useAuth } from '../../hooks/useAuth'
import { useFetch } from '../../hooks/useFetch'
import { useDebounce } from '../../hooks/useDebounce'
import { complaintService } from '../../services/complaintService'
import { COMPLAINT_STATUS, STATUS_LABELS, PRIORITY, PRIORITY_LABELS } from '../../utils/constants'
import { formatShortDate, paginate, sortByField } from '../../utils/helpers'

const TECHNICIAN_STATUSES = [
  COMPLAINT_STATUS.ASSIGNED,
  COMPLAINT_STATUS.IN_PROGRESS,
  COMPLAINT_STATUS.RESOLVED,
  COMPLAINT_STATUS.REOPENED,
  COMPLAINT_STATUS.CLOSED,
]

export default function TechnicianComplaints() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [sortField, setSortField] = useState('updatedAt')
  const [sortDir, setSortDir] = useState('desc')
  const [page, setPage] = useState(1)

  const debouncedSearch = useDebounce(search, 300)

  const { data = [], loading, error, reload } = useFetch(
    () => complaintService.list({ technicianId: user.id }),
    [user.id],
  )

  const filtered = useMemo(() => {
    let list = data.filter((c) => TECHNICIAN_STATUSES.includes(c.status) || c.assignedTechnician?.id === user.id)
    if (debouncedSearch) {
      const needle = debouncedSearch.toLowerCase()
      list = list.filter((c) =>
        [c.id, c.title, c.asset, c.room, c.building, c.user?.name]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(needle)),
      )
    }
    if (status) list = list.filter((c) => c.status === status)
    if (priority) list = list.filter((c) => c.priority === priority)
    return sortByField(list, sortField, sortDir)
  }, [data, user.id, debouncedSearch, status, priority, sortField, sortDir])

  const paged = paginate(filtered, page, 8)

  const toggleSort = (field) => {
    if (sortField === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else {
      setSortField(field)
      setSortDir('asc')
    }
    setPage(1)
  }

  const columns = [
    {
      key: 'id',
      header: 'Complaint ID',
      sortable: true,
      sortKey: 'id',
      render: (row) => <span className="font-semibold text-primary-600">{row.id}</span>,
    },
    {
      key: 'asset',
      header: 'Asset',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-700">{row.asset}</p>
          <p className="text-xs text-slate-400">{row.assetCode}</p>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      render: (row) => (
        <span className="whitespace-nowrap text-slate-600">
          {row.building} · {row.room}
        </span>
      ),
    },
    { key: 'category', header: 'Category' },
    {
      key: 'priority',
      header: 'Priority',
      sortable: true,
      sortKey: 'priority',
      render: (row) => <PriorityBadge priority={row.priority} />,
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortKey: 'status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'assignedOn',
      header: 'Assigned Date',
      sortable: true,
      sortKey: 'createdAt',
      render: (row) => <span className="whitespace-nowrap">{formatShortDate(row.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-1.5">
          <Button variant="soft" size="sm" icon={Eye} onClick={() => navigate(`/technician/complaints/${row.id}`)}>
            View
          </Button>
          <Button
            size="sm"
            icon={Wrench}
            onClick={() => navigate(`/technician/complaints/${row.id}`)}
          >
            Update
          </Button>
        </div>
      ),
    },
  ]

  const filtersActive = Boolean(search || status || priority)

  if (loading) return <LoadingSpinner label="Loading assignments…" />
  if (error) return <ErrorMessage message={error} onRetry={reload} />

  return (
    <div>
      <PageHeader
        title="My Assignments"
        subtitle={`${filtered.length} complaint${filtered.length === 1 ? '' : 's'} assigned to you`}
      />

      <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-3">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v)
              setPage(1)
            }}
            placeholder="Search complaints…"
            className="sm:col-span-1"
          />
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            placeholder="All statuses"
            options={Object.values(COMPLAINT_STATUS).map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
          />
          <Select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value)
              setPage(1)
            }}
            placeholder="All priorities"
            options={Object.values(PRIORITY).map((p) => ({ value: p, label: PRIORITY_LABELS[p] }))}
          />
        </div>
        {filtersActive && (
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
            <ListFilter size={13} />
            Filters active
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setStatus('')
                setPriority('')
                setPage(1)
              }}
              className="font-semibold text-primary-600 hover:text-primary-700"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title={filtersActive ? 'No matching assignments' : 'No assignments yet'}
          message={filtersActive ? 'Try adjusting your filters.' : 'Assigned complaints will appear here.'}
          action={
            filtersActive ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setStatus('')
                  setPriority('')
                }}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto scrollbar-thin">
            <div className="min-w-[1000px]">
              <Table
                columns={columns}
                rows={paged.items}
                sortField={sortField}
                sortDirection={sortDir}
                onSort={toggleSort}
                caption="Technician assignments"
                bare
              />
            </div>
          </div>
          <Pagination
            page={paged.page}
            totalPages={paged.totalPages}
            total={paged.total}
            pageSize={paged.pageSize}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  )
}
