import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PlusCircle, Eye, ListFilter, LayoutGrid, Table2 } from 'lucide-react'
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
import { COMPLAINT_STATUS, STATUS_LABELS, PRIORITY, PRIORITY_LABELS, COMPLAINT_CATEGORIES } from '../../utils/constants'
import { formatShortDate, paginate, sortByField } from '../../utils/helpers'
import { classNames } from '../../utils/helpers'

export default function MyComplaints() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [category, setCategory] = useState('')
  const [sortField, setSortField] = useState('createdAt')
  const [sortDir, setSortDir] = useState('desc')
  const [page, setPage] = useState(1)
  const [view, setView] = useState('table')

  const debouncedSearch = useDebounce(search, 300)

  const { data = [], loading, error, reload } = useFetch(
    () => complaintService.list({ userId: user.id }),
    [user.id],
  )

  const filtered = useMemo(() => {
    let items = data
    if (debouncedSearch) {
      const needle = debouncedSearch.toLowerCase()
      items = items.filter((c) =>
        [c.id, c.title, c.asset, c.assetCode, c.room, c.building, c.category]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(needle)),
      )
    }
    if (status) items = items.filter((c) => c.status === status)
    if (priority) items = items.filter((c) => c.priority === priority)
    if (category) items = items.filter((c) => c.category === category)
    return sortByField(items, sortField, sortDir)
  }, [data, debouncedSearch, status, priority, category, sortField, sortDir])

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
        <span className="text-slate-600">
          {row.building} · {row.room}
        </span>
      ),
    },
    { key: 'category', header: 'Category', sortable: true, sortKey: 'category' },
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
      key: 'createdAt',
      header: 'Date',
      sortable: true,
      sortKey: 'createdAt',
      render: (row) => <span className="whitespace-nowrap">{formatShortDate(row.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (row) => (
        <Button variant="soft" size="sm" icon={Eye} onClick={() => navigate(`/user/complaints/${row.id}`)}>
          View
        </Button>
      ),
    },
  ]

  const filtersActive = Boolean(search || status || priority || category)

  return (
    <div>
      <PageHeader
        title="My Complaints"
        subtitle={`${filtered.length} complaint${filtered.length === 1 ? '' : 's'} submitted by you`}
        actions={
          <>
            <div className="hidden gap-1 sm:flex">
              <button
                type="button"
                onClick={() => setView('table')}
                className={classNames(
                  'rounded-lg border p-2 transition',
                  view === 'table'
                    ? 'border-primary-300 bg-primary-50 text-primary-600'
                    : 'border-slate-300 bg-white text-slate-400 hover:text-slate-600',
                )}
                aria-label="Table view"
              >
                <Table2 size={16} />
              </button>
              <button
                type="button"
                onClick={() => setView('cards')}
                className={classNames(
                  'rounded-lg border p-2 transition',
                  view === 'cards'
                    ? 'border-primary-300 bg-primary-50 text-primary-600'
                    : 'border-slate-300 bg-white text-slate-400 hover:text-slate-600',
                )}
                aria-label="Card view"
              >
                <LayoutGrid size={16} />
              </button>
            </div>
            <Button icon={PlusCircle} onClick={() => navigate('/user/complaints/new')}>
              New Complaint
            </Button>
          </>
        }
      />

      <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v)
              setPage(1)
            }}
            placeholder="Search ID, asset, room…"
            className="lg:col-span-2"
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
          <Select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value)
              setPage(1)
            }}
            placeholder="All categories"
            options={COMPLAINT_CATEGORIES}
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
                setCategory('')
                setPage(1)
              }}
              className="font-semibold text-primary-600 hover:text-primary-700"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading complaints…" />
      ) : error ? (
        <ErrorMessage message={error} onRetry={reload} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={filtersActive ? 'No matching complaints' : 'No complaints yet'}
          message={
            filtersActive
              ? 'Try adjusting your search or filters.'
              : 'When you report an issue it will appear here.'
          }
          action={
            filtersActive ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setStatus('')
                  setPriority('')
                  setCategory('')
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button icon={PlusCircle} onClick={() => navigate('/user/complaints/new')}>
                Report a complaint
              </Button>
            )
          }
        />
      ) : view === 'table' ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto scrollbar-thin">
            <div className="min-w-[900px]">
              <Table
                columns={columns}
                rows={paged.items}
                sortField={sortField}
                sortDirection={sortDir}
                onSort={toggleSort}
                caption="My complaints"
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
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {paged.items.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => navigate(`/user/complaints/${c.id}`)}
              className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-primary-300 hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-primary-600">{c.id}</span>
                <StatusBadge status={c.status} />
              </div>
              <p className="mt-2 line-clamp-2 text-sm font-medium text-slate-800">{c.title}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <PriorityBadge priority={c.priority} />
                <span>
                  {c.asset} · {c.building} {c.room}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-400">{formatShortDate(c.createdAt)}</p>
            </button>
          ))}
        </div>
      )}

      {view === 'cards' && filtered.length > 0 && (
        <div className="mt-4">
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
