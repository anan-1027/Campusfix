import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, UserPlus, Flag, RefreshCw, MoreHorizontal, ListFilter } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Button from '../../components/common/Button'
import SearchInput from '../../components/common/SearchInput'
import Select from '../../components/common/Select'
import Table from '../../components/common/Table'
import Pagination from '../../components/common/Pagination'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ErrorMessage from '../../components/common/ErrorMessage'
import EmptyState from '../../components/common/EmptyState'
import DropdownMenu, { DropdownItem } from '../../components/common/DropdownMenu'
import { StatusBadge, PriorityBadge } from '../../components/common/Badge'
import { AssignTechnicianModal, ChangePriorityModal, UpdateStatusModal } from '../../components/modals/ComplaintModals'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { useFetch } from '../../hooks/useFetch'
import { useDebounce } from '../../hooks/useDebounce'
import { complaintService } from '../../services/complaintService'
import {
  COMPLAINT_STATUS,
  STATUS_LABELS,
  PRIORITY,
  PRIORITY_LABELS,
  COMPLAINT_CATEGORIES,
} from '../../utils/constants'
import { formatShortDate, paginate, sortByField } from '../../utils/helpers'
import { buildingService } from '../../services/buildingService'

export default function ManagerComplaints() {
  const [buildings, setBuildings] = useState([])
  useEffect(() => {
    buildingService.list().then(setBuildings).catch(() => {})
  }, [])
  const { user } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [category, setCategory] = useState('')
  const [building, setBuilding] = useState('')
  const [sortField, setSortField] = useState('createdAt')
  const [sortDir, setSortDir] = useState('desc')
  const [page, setPage] = useState(1)

  const [assignFor, setAssignFor] = useState(null)
  const [priorityFor, setPriorityFor] = useState(null)
  const [statusFor, setStatusFor] = useState(null)
  const [busy, setBusy] = useState(false)

  const debouncedSearch = useDebounce(search, 300)

  const { data, loading, error, reload } = useFetch(
    () => complaintService.list({ departmentId: user.departmentId }),
    [user.departmentId],
  )

  const [items, setItems] = useState([])
  useEffect(() => {
    if (data) setItems(data)
  }, [data])

  const filtered = useMemo(() => {
    let list = items
    if (debouncedSearch) {
      const needle = debouncedSearch.toLowerCase()
      list = list.filter((c) =>
        [c.id, c.title, c.asset, c.room, c.building, c.user?.name, c.assignedTechnician?.name]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(needle)),
      )
    }
    if (status) list = list.filter((c) => c.status === status)
    if (priority) list = list.filter((c) => c.priority === priority)
    if (category) list = list.filter((c) => c.category === category)
    if (building) list = list.filter((c) => c.building === building)
    return sortByField(list, sortField, sortDir)
  }, [items, debouncedSearch, status, priority, category, building, sortField, sortDir])

  const paged = paginate(filtered, page, 8)

  const replaceItem = (updated) => {
    setItems((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
  }

  const handleAssign = async (payload) => {
    setBusy(true)
    try {
      const updated = await complaintService.assign(assignFor.id, payload)
      replaceItem(updated)
      setAssignFor(null)
      toast.success(`Assigned to ${payload.technicianName}`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handlePriority = async (nextPriority) => {
    setBusy(true)
    try {
      const updated = await complaintService.updateStatus(priorityFor.id, {
        status: priorityFor.status,
        notes: `Priority changed to ${nextPriority}.`,
      })
      replaceItem({ ...updated, priority: nextPriority })
      setPriorityFor(null)
      toast.success('Priority updated')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleStatus = async (nextStatus) => {
    setBusy(true)
    try {
      const updated = await complaintService.updateStatus(statusFor.id, { status: nextStatus })
      replaceItem(updated)
      setStatusFor(null)
      toast.success(`Status changed to ${STATUS_LABELS[nextStatus]}`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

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
      key: 'user',
      header: 'User',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-700">{row.user?.name}</p>
          <p className="text-xs text-slate-400">{row.user?.userType}</p>
        </div>
      ),
    },
    {
      key: 'asset',
      header: 'Asset',
      render: (row) => (
        <div>
          <p className="text-slate-700">{row.asset}</p>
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
      key: 'technician',
      header: 'Assigned Technician',
      render: (row) =>
        row.assignedTechnician ? (
          <span className="whitespace-nowrap text-slate-600">{row.assignedTechnician.name}</span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Unassigned
          </span>
        ),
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
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            variant="soft"
            size="sm"
            icon={Eye}
            onClick={() => navigate(`/manager/complaints/${row.id}`)}
          >
            View
          </Button>
          <Button variant="secondary" size="sm" icon={UserPlus} onClick={() => setAssignFor(row)}>
            Assign
          </Button>
          <DropdownMenu
            width="w-48"
            trigger={
              <button
                type="button"
                className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-500 transition hover:bg-slate-50"
                aria-label="More actions"
              >
                <MoreHorizontal size={15} />
              </button>
            }
          >
            <DropdownItem icon={Flag} onClick={() => setPriorityFor(row)}>
              Change priority
            </DropdownItem>
            <DropdownItem icon={RefreshCw} onClick={() => setStatusFor(row)}>
              Update status
            </DropdownItem>
            <DropdownItem icon={Eye} onClick={() => navigate(`/manager/complaints/${row.id}`)}>
              View details
            </DropdownItem>
          </DropdownMenu>
        </div>
      ),
    },
  ]

  const filtersActive = Boolean(search || status || priority || category || building)

  if (loading && !items.length) return <LoadingSpinner label="Loading complaints…" />
  if (error) return <ErrorMessage message={error} onRetry={reload} />

  return (
    <div>
      <PageHeader
        title="Department Complaints"
        subtitle={`${user.department} · assign technicians, adjust priorities and track progress`}
      />

      <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v)
              setPage(1)
            }}
            placeholder="Search ID, user, asset…"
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
          <Select
            value={building}
            onChange={(e) => {
              setBuilding(e.target.value)
              setPage(1)
            }}
            placeholder="All buildings"
            options={buildings.map((b) => ({ value: b.name, label: b.name }))}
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
                setBuilding('')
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
          title={filtersActive ? 'No matching complaints' : 'No complaints in this department'}
          message={filtersActive ? 'Try adjusting your filters.' : 'New complaints will appear here.'}
          action={
            filtersActive ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setStatus('')
                  setPriority('')
                  setCategory('')
                  setBuilding('')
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
            <div className="min-w-[1100px]">
              <Table
                columns={columns}
                rows={paged.items}
                sortField={sortField}
                sortDirection={sortDir}
                onSort={toggleSort}
                caption="Department complaints"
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

      <AssignTechnicianModal
        open={Boolean(assignFor)}
        onClose={() => setAssignFor(null)}
        complaint={assignFor}
        onConfirm={handleAssign}
        loading={busy}
      />
      <ChangePriorityModal
        open={Boolean(priorityFor)}
        onClose={() => setPriorityFor(null)}
        complaint={priorityFor}
        onConfirm={handlePriority}
        loading={busy}
      />
      <UpdateStatusModal
        open={Boolean(statusFor)}
        onClose={() => setStatusFor(null)}
        complaint={statusFor}
        onConfirm={handleStatus}
        loading={busy}
      />
    </div>
  )
}
