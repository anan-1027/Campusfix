import { useEffect, useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, Building2, Wrench, ClipboardList } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Button from '../../components/common/Button'
import SearchInput from '../../components/common/SearchInput'
import Card from '../../components/common/Card'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ErrorMessage from '../../components/common/ErrorMessage'
import EmptyState from '../../components/common/EmptyState'
import ConfirmationDialog from '../../components/common/ConfirmationDialog'
import { DepartmentModal } from '../../components/modals/DirectoryModals'
import { useToast } from '../../hooks/useToast'
import { useFetch } from '../../hooks/useFetch'
import { useDebounce } from '../../hooks/useDebounce'
import { departmentService } from '../../services/departmentService'
import { formatShortDate } from '../../utils/helpers'

export default function AdminDepartments() {
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const debouncedSearch = useDebounce(search, 300)
  const { data, loading, error, reload } = useFetch(() => departmentService.list(), [])
  const [items, setItems] = useState([])
  useEffect(() => {
    if (data) setItems(data)
  }, [data])

  const filtered = useMemo(() => {
    if (!debouncedSearch) return items
    const needle = debouncedSearch.toLowerCase()
    return items.filter((d) =>
      [d.name, d.code, d.description].some((v) => String(v).toLowerCase().includes(needle)),
    )
  }, [items, debouncedSearch])

  const save = async (payload) => {
    setBusy(true)
    try {
      if (editing) {
        const updated = await departmentService.update(editing.id, payload)
        setItems((prev) => prev.map((d) => (d.id === updated.id ? updated : d)))
        toast.success('Department updated')
      } else {
        const created = await departmentService.create(payload)
        setItems((prev) => [created, ...prev])
        toast.success('Department added')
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
      await departmentService.remove(deleting.id)
      setItems((prev) => prev.filter((d) => d.id !== deleting.id))
      toast.success('Department deleted')
      setDeleting(null)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (loading && !items.length) return <LoadingSpinner label="Loading departments…" />
  if (error) return <ErrorMessage message={error} onRetry={reload} />

  return (
    <div>
      <PageHeader
        title="Department Management"
        subtitle={`${filtered.length} department${filtered.length === 1 ? '' : 's'} registered in the university`}
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setEditing(null)
              setModalOpen(true)
            }}
          >
            Add department
          </Button>
        }
      />

      <div className="mb-4 max-w-md">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search departments…"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No departments found"
          message="Add your first department to organise complaints and technicians."
          action={
            <Button
              icon={Plus}
              onClick={() => {
                setEditing(null)
                setModalOpen(true)
              }}
            >
              Add department
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((dept) => (
            <Card key={dept.id} hover className="flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-base font-semibold text-slate-900">{dept.name}</h3>
                    <span className="rounded-md bg-primary-50 px-1.5 py-0.5 text-[10px] font-bold text-primary-700">
                      {dept.code}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-500">{dept.description}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ring-1 ring-inset ${
                    dept.status === 'ACTIVE'
                      ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/15'
                      : 'bg-slate-100 text-slate-500 ring-slate-500/15'
                  }`}
                >
                  {dept.status}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2">
                  <Wrench size={15} className="text-slate-400" />
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{dept.technicians}</p>
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">Technicians</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2">
                  <ClipboardList size={15} className="text-slate-400" />
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{dept.complaints}</p>
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">Complaints</p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-400">Added {formatShortDate(dept.createdAt)}</span>
                <div className="flex gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Pencil}
                    onClick={() => {
                      setEditing(dept)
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
                    onClick={() => setDeleting(dept)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <DepartmentModal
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
        title="Delete department?"
        message={`${deleting?.name} and its mapping will be removed. Existing complaints keep their department name snapshot.`}
        confirmLabel="Delete"
      />
    </div>
  )
}
