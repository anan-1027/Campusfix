import { useEffect, useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, Building2 } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Button from '../../components/common/Button'
import SearchInput from '../../components/common/SearchInput'
import Select from '../../components/common/Select'
import Table from '../../components/common/Table'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ErrorMessage from '../../components/common/ErrorMessage'
import EmptyState from '../../components/common/EmptyState'
import ConfirmationDialog from '../../components/common/ConfirmationDialog'
import { RoomModal } from '../../components/modals/DirectoryModals'
import { useToast } from '../../hooks/useToast'
import { useFetch } from '../../hooks/useFetch'
import { useDebounce } from '../../hooks/useDebounce'
import { roomService } from '../../services/departmentService'
import { buildingService } from '../../services/buildingService'

export default function AdminRooms() {
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [buildingFilter, setBuildingFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const debouncedSearch = useDebounce(search, 300)

  const { data: buildingData } = useFetch(() => buildingService.list(), [])
  const buildings = buildingData || []

  const { data, loading, error, reload } = useFetch(
    () => roomService.list({ buildingId: buildingFilter || undefined }),
    [buildingFilter],
  )
  const [items, setItems] = useState([])
  useEffect(() => {
    if (data) setItems(data)
  }, [data])

  const filtered = useMemo(() => {
    if (!debouncedSearch) return items
    const needle = debouncedSearch.toLowerCase()
    return items.filter((r) =>
      [r.number, r.building, r.type, r.floor].some((v) => String(v).toLowerCase().includes(needle)),
    )
  }, [items, debouncedSearch])

  const save = async (payload) => {
    setBusy(true)
    try {
      if (editing) {
        const updated = await roomService.update(editing.id, payload)
        setItems((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
        toast.success('Room updated')
      } else {
        const created = await roomService.create(payload)
        setItems((prev) => [created, ...prev])
        toast.success('Room added')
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
      await roomService.remove(deleting.id)
      setItems((prev) => prev.filter((r) => r.id !== deleting.id))
      toast.success('Room deleted')
      setDeleting(null)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    {
      key: 'number',
      header: 'Room Number',
      render: (row) => (
        <span className="font-semibold text-slate-800">{row.number}</span>
      ),
    },
    {
      key: 'building',
      header: 'Building',
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 text-slate-600">
          <Building2 size={14} className="text-slate-400" /> {row.building}
        </span>
      ),
    },
    { key: 'floor', header: 'Floor' },
    {
      key: 'type',
      header: 'Type',
      render: (row) => (
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
          {row.type}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase ring-1 ring-inset ${
            row.status === 'ACTIVE'
              ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/15'
              : 'bg-slate-100 text-slate-500 ring-slate-500/15'
          }`}
        >
          {row.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-1.5">
          <Button
            variant="soft"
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

  if (loading && !items.length) return <LoadingSpinner label="Loading rooms…" />
  if (error) return <ErrorMessage message={error} onRetry={reload} />

  return (
    <div>
      <PageHeader
        title="Room Management"
        subtitle={`${filtered.length} room${filtered.length === 1 ? '' : 's'} across campus buildings`}
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setEditing(null)
              setModalOpen(true)
            }}
          >
            Add room
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="w-full sm:max-w-xs">
          <SearchInput value={search} onChange={setSearch} placeholder="Search rooms…" />
        </div>
        <Select
          value={buildingFilter}
          onChange={(e) => setBuildingFilter(e.target.value)}
          placeholder="All buildings"
          options={buildings.map((b) => ({ value: b.id, label: b.name }))}
          className="sm:w-56"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No rooms found"
          message="Add rooms so complaints can reference an exact location."
          action={
            <Button
              icon={Plus}
              onClick={() => {
                setEditing(null)
                setModalOpen(true)
              }}
            >
              Add room
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto scrollbar-thin">
            <div className="min-w-[800px]">
              <Table columns={columns} rows={filtered} caption="Rooms" bare />
            </div>
          </div>
        </div>
      )}

      <RoomModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        item={editing}
        buildings={buildings}
        onSave={save}
        loading={busy}
      />

      <ConfirmationDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={busy}
        title="Delete room?"
        message={`Room ${deleting?.number} will be removed from the directory.`}
        confirmLabel="Delete"
      />
    </div>
  )
}
