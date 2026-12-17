import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Pencil, Trash2, QrCode, Eye, Boxes, ListFilter } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Button from '../../components/common/Button'
import SearchInput from '../../components/common/SearchInput'
import Select from '../../components/common/Select'
import Table from '../../components/common/Table'
import Pagination from '../../components/common/Pagination'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ErrorMessage from '../../components/common/ErrorMessage'
import EmptyState from '../../components/common/EmptyState'
import ConfirmationDialog from '../../components/common/ConfirmationDialog'
import AssetModal from '../../components/modals/AssetModal'
import { useToast } from '../../hooks/useToast'
import { useFetch } from '../../hooks/useFetch'
import { useDebounce } from '../../hooks/useDebounce'
import { assetService } from '../../services/assetService'
import { departmentService } from '../../services/departmentService'
import { buildingService } from '../../services/buildingService'
import { COMPLAINT_CATEGORIES, ASSET_STATUS } from '../../utils/constants'
import { paginate, sortByField } from '../../utils/helpers'

const STATUS_STYLES = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  MAINTENANCE: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  RETIRED: 'bg-slate-100 text-slate-500 ring-slate-500/15',
}

export default function AdminAssets() {
  const [departments, setDepartments] = useState([])
  useEffect(() => {
    departmentService.list().then(setDepartments).catch(() => {})
  }, [])
  const [buildings, setBuildings] = useState([])
  useEffect(() => {
    buildingService.list().then(setBuildings).catch(() => {})
  }, [])
  const navigate = useNavigate()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [department, setDepartment] = useState('')
  const [buildingFilter, setBuildingFilter] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [sortField, setSortField] = useState('name')
  const [sortDir, setSortDir] = useState('asc')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const debouncedSearch = useDebounce(search, 300)
  const { data, loading, error, reload } = useFetch(() => assetService.list(), [])
  const [items, setItems] = useState([])
  useEffect(() => {
    if (data) setItems(data)
  }, [data])

  const filtered = useMemo(() => {
    let list = items
    if (debouncedSearch) {
      const needle = debouncedSearch.toLowerCase()
      list = list.filter((a) =>
        [a.name, a.code, a.room, a.building, a.department].some((v) =>
          String(v).toLowerCase().includes(needle),
        ),
      )
    }
    if (category) list = list.filter((a) => a.category === category)
    if (department) list = list.filter((a) => a.department === department)
    if (buildingFilter) list = list.filter((a) => a.building === buildingFilter)
    if (status) list = list.filter((a) => a.status === status)
    return sortByField(list, sortField, sortDir)
  }, [items, debouncedSearch, category, department, buildingFilter, status, sortField, sortDir])

  const paged = paginate(filtered, page, 8)

  const save = async (payload) => {
    setBusy(true)
    try {
      if (editing) {
        const updated = await assetService.update(editing.id, payload)
        setItems((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
        toast.success('Asset updated')
      } else {
        const created = await assetService.create(payload)
        setItems((prev) => [created, ...prev])
        toast.success('Asset added')
      }
      setModalOpen(false)
      setEditing(null)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    setBusy(true)
    try {
      await assetService.remove(deleting.id)
      setItems((prev) => prev.filter((a) => a.id !== deleting.id))
      toast.success('Asset deleted')
      setDeleting(null)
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
      key: 'name',
      header: 'Asset Name',
      sortable: true,
      sortKey: 'name',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-800">{row.name}</p>
          <p className="text-xs text-slate-400">{row.id}</p>
        </div>
      ),
    },
    {
      key: 'code',
      header: 'Asset Code',
      render: (row) => (
        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-600">
          {row.code}
        </span>
      ),
    },
    { key: 'category', header: 'Category', sortable: true, sortKey: 'category' },
    {
      key: 'department',
      header: 'Department',
      render: (row) => <span className="whitespace-nowrap text-slate-600">{row.department}</span>,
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
      key: 'status',
      header: 'Status',
      render: (row) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase ring-1 ring-inset ${STATUS_STYLES[row.status] || STATUS_STYLES.ACTIVE}`}
        >
          {row.status}
        </span>
      ),
    },
    {
      key: 'complaints',
      header: 'Complaints',
      align: 'right',
      sortable: true,
      sortKey: 'complaintCount',
      render: (row) => <span className="font-semibold text-slate-700">{row.complaintCount}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button variant="soft" size="sm" icon={Eye} onClick={() => navigate(`/admin/assets/${row.id}`)}>
            View
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={Pencil}
            onClick={() => {
              setEditing(row)
              setModalOpen(true)
            }}
          >
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={Trash2}
            className="!text-rose-600 hover:!bg-rose-50"
            onClick={() => setDeleting(row)}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ]

  const filtersActive = Boolean(search || category || department || buildingFilter || status)

  if (loading && !items.length) return <LoadingSpinner label="Loading assets…" />
  if (error) return <ErrorMessage message={error} onRetry={reload} />

  return (
    <div>
      <PageHeader
        title="Asset Management"
        subtitle={`${filtered.length} asset${filtered.length === 1 ? '' : 's'} registered with QR codes`}
        actions={
          <>
            <Button variant="secondary" icon={QrCode} onClick={() => navigate('/admin/qr')}>
              QR Generation
            </Button>
            <Button
              icon={Plus}
              onClick={() => {
                setEditing(null)
                setModalOpen(true)
              }}
            >
              Add asset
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
            placeholder="Search name, code, room…"
            className="lg:col-span-2"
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
            value={department}
            onChange={(e) => {
              setDepartment(e.target.value)
              setPage(1)
            }}
            placeholder="All departments"
            options={departments.map((d) => ({ value: d.name, label: d.name }))}
          />
          <Select
            value={buildingFilter}
            onChange={(e) => {
              setBuildingFilter(e.target.value)
              setPage(1)
            }}
            placeholder="All buildings"
            options={buildings.map((b) => ({ value: b.name, label: b.name }))}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            placeholder="All statuses"
            options={Object.values(ASSET_STATUS)}
            className="!h-9 !text-xs sm:w-48"
          />
          {filtersActive && (
            <span className="flex items-center gap-2 text-xs text-slate-500">
              <ListFilter size={13} />
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setCategory('')
                  setDepartment('')
                  setBuildingFilter('')
                  setStatus('')
                  setPage(1)
                }}
                className="font-semibold text-primary-600 hover:text-primary-700"
              >
                Clear all filters
              </button>
            </span>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Boxes}
          title={filtersActive ? 'No matching assets' : 'No assets registered'}
          message={
            filtersActive
              ? 'Try adjusting your filters.'
              : 'Register assets (projectors, ACs, computers…) so users can report issues against them.'
          }
          action={
            filtersActive ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setCategory('')
                  setDepartment('')
                  setBuildingFilter('')
                  setStatus('')
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button
                icon={Plus}
                onClick={() => {
                  setEditing(null)
                  setModalOpen(true)
                }}
              >
                Add asset
              </Button>
            )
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
                caption="Assets"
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

      <AssetModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        item={editing}
        onSave={save}
        loading={busy}
      />

      <ConfirmationDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={busy}
        title="Delete asset?"
        message={`Asset ${deleting?.code} will be removed and its QR code will stop resolving.`}
        confirmLabel="Delete"
      />
    </div>
  )
}
