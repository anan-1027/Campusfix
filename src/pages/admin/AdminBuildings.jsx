import { useEffect, useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, DoorOpen, ClipboardList } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Button from '../../components/common/Button'
import SearchInput from '../../components/common/SearchInput'
import Table from '../../components/common/Table'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ErrorMessage from '../../components/common/ErrorMessage'
import EmptyState from '../../components/common/EmptyState'
import ConfirmationDialog from '../../components/common/ConfirmationDialog'
import { BuildingModal } from '../../components/modals/DirectoryModals'
import { useToast } from '../../hooks/useToast'
import { useFetch } from '../../hooks/useFetch'
import { useDebounce } from '../../hooks/useDebounce'
import { buildingService } from '../../services/buildingService'

export default function AdminBuildings() {
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const debouncedSearch = useDebounce(search, 300)
  const { data, loading, error, reload } = useFetch(() => buildingService.list(), [])
  const [items, setItems] = useState([])
  useEffect(() => {
    if (data) setItems(data)
  }, [data])

  const filtered = useMemo(() => {
    if (!debouncedSearch) return items
    const needle = debouncedSearch.toLowerCase()
    return items.filter((b) =>
      [b.name, b.code, b.description].some((v) => String(v).toLowerCase().includes(needle)),
    )
  }, [items, debouncedSearch])

  const save = async (payload) => {
    setBusy(true)
    try {
      if (editing) {
        const updated = await buildingService.update(editing.id, payload)
        setItems((prev) => prev.map((b) => (b.id === updated.id ? updated : b)))
        toast.success('Building updated')
      } else {
        const created = await buildingService.create(payload)
        setItems((prev) => [created, ...prev])
        toast.success('Building added')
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
      await buildingService.remove(deleting.id)
      setItems((prev) => prev.filter((b) => b.id !== deleting.id))
      toast.success('Building deleted')
      setDeleting(null)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'Building Name',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-800">{row.name}</p>
          <p className="text-xs text-slate-400">{row.id}</p>
        </div>
      ),
    },
    {
      key: 'code',
      header: 'Code',
      render: (row) => (
        <span className="rounded-md bg-primary-50 px-2 py-0.5 font-mono text-xs font-semibold text-primary-700">
          {row.code}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      render: (row) => <span className="block max-w-md text-slate-600">{row.description}</span>,
    },
    {
      key: 'rooms',
      header: 'Rooms',
      align: 'right',
      render: (row) => (
        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
          <DoorOpen size={14} className="text-slate-400" /> {row.rooms}
        </span>
      ),
    },
    {
      key: 'complaints',
      header: 'Complaints',
      align: 'right',
      render: (row) => (
        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
          <ClipboardList size={14} className="text-slate-400" /> {row.complaints}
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

  if (loading && !items.length) return <LoadingSpinner label="Loading buildings…" />
  if (error) return <ErrorMessage message={error} onRetry={reload} />

  return (
    <div>
      <PageHeader
        title="Building Management"
        subtitle={`${filtered.length} campus building${filtered.length === 1 ? '' : 's'} registered`}
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setEditing(null)
              setModalOpen(true)
            }}
          >
            Add building
          </Button>
        }
      />

      <div className="mb-4 max-w-md">
        <SearchInput value={search} onChange={setSearch} placeholder="Search buildings…" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={DoorOpen}
          title="No buildings found"
          message="Add buildings so complaints can be located precisely."
          action={
            <Button
              icon={Plus}
              onClick={() => {
                setEditing(null)
                setModalOpen(true)
              }}
            >
              Add building
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto scrollbar-thin">
            <div className="min-w-[860px]">
              <Table columns={columns} rows={filtered} caption="Buildings" bare />
            </div>
          </div>
        </div>
      )}

      <BuildingModal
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
        title="Delete building?"
        message={`${deleting?.name} will be removed from the campus directory.`}
        confirmLabel="Delete"
      />
    </div>
  )
}
