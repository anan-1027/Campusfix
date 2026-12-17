import { useEffect, useMemo, useState } from 'react'
import { Users, UserPlus, Pencil, Power, ListFilter } from 'lucide-react'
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
import UserModal from '../../components/modals/UserModal'
import Tooltip from '../../components/common/Tooltip'
import { useToast } from '../../hooks/useToast'
import { useFetch } from '../../hooks/useFetch'
import { useDebounce } from '../../hooks/useDebounce'
import { userService } from '../../services/userService'
import { departmentService } from '../../services/departmentService'
import { ROLES, USER_STATUS } from '../../utils/constants'
import { getInitials, formatShortDate, paginate, sortByField } from '../../utils/helpers'

const ROLE_BADGES = {
  ADMIN: 'bg-violet-50 text-violet-700 ring-violet-600/15',
  MANAGER: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  TECHNICIAN: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  USER: 'bg-slate-100 text-slate-600 ring-slate-500/15',
}

export default function AdminUsers() {
  const [departments, setDepartments] = useState([])
  useEffect(() => {
    departmentService.list().then(setDepartments).catch(() => {})
  }, [])
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [department, setDepartment] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [sortField, setSortField] = useState('name')
  const [sortDir, setSortDir] = useState('asc')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [toggling, setToggling] = useState(null)
  const [busy, setBusy] = useState(false)

  const debouncedSearch = useDebounce(search, 300)

  const { data, loading, error, reload } = useFetch(() => userService.list(), [])
  const [items, setItems] = useState([])
  useEffect(() => {
    if (data) setItems(data)
  }, [data])

  const filtered = useMemo(() => {
    let list = items
    if (debouncedSearch) {
      const needle = debouncedSearch.toLowerCase()
      list = list.filter((u) =>
        [u.name, u.email, u.department, u.id].some((v) => String(v).toLowerCase().includes(needle)),
      )
    }
    if (role) list = list.filter((u) => u.role === role)
    if (department) list = list.filter((u) => u.department === department)
    if (status) list = list.filter((u) => u.status === status)
    return sortByField(list, sortField, sortDir)
  }, [items, debouncedSearch, role, department, status, sortField, sortDir])

  const paged = paginate(filtered, page, 8)

  const saveUser = async (payload) => {
    setBusy(true)
    try {
      if (editing) {
        const updated = await userService.update(editing.id, payload)
        setItems((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
        toast.success('User updated')
      } else {
        const created = await userService.create(payload)
        setItems((prev) => [created, ...prev])
        toast.success(`User ${created.name} created`)
      }
      setModalOpen(false)
      setEditing(null)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const confirmToggle = async () => {
    if (!toggling) return
    setBusy(true)
    try {
      const updated = await userService.toggleStatus(toggling.id)
      setItems((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      toast.success(`${updated.name} is now ${updated.status.toLowerCase()}`)
      setToggling(null)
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
      header: 'Name',
      sortable: true,
      sortKey: 'name',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700">
            {getInitials(row.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-800">{row.name}</p>
            <p className="truncate text-xs text-slate-400">{row.id}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (row) => <span className="text-slate-600">{row.email}</span>,
    },
    {
      key: 'role',
      header: 'Role',
      sortable: true,
      sortKey: 'role',
      render: (row) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset ${ROLE_BADGES[row.role] || ROLE_BADGES.USER}`}
        >
          {row.role}
        </span>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      sortable: true,
      sortKey: 'department',
      render: (row) => <span className="text-slate-600">{row.department}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase ring-1 ring-inset ${
            row.status === 'ACTIVE'
              ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/15'
              : 'bg-slate-100 text-slate-500 ring-slate-500/15'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${row.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-slate-400'}`}
          />
          {row.status}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Joined',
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
          <Tooltip label="Edit user">
            <button
              type="button"
              onClick={() => {
                setEditing(row)
                setModalOpen(true)
              }}
              className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-500 transition hover:border-primary-300 hover:text-primary-600"
            >
              <Pencil size={14} />
            </button>
          </Tooltip>
          <Tooltip label={row.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}>
            <button
              type="button"
              onClick={() => setToggling(row)}
              className={`rounded-lg border p-1.5 transition ${
                row.status === 'ACTIVE'
                  ? 'border-rose-200 bg-rose-50 text-rose-500 hover:bg-rose-100'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
              }`}
            >
              <Power size={14} />
            </button>
          </Tooltip>
        </div>
      ),
    },
  ]

  const filtersActive = Boolean(search || role || department || status)

  if (loading && !items.length) return <LoadingSpinner label="Loading users…" />
  if (error) return <ErrorMessage message={error} onRetry={reload} />

  return (
    <div>
      <PageHeader
        title="User Management"
        subtitle={`${filtered.length} registered user${filtered.length === 1 ? '' : 's'} across CampusFix`}
        actions={
          <Button
            icon={UserPlus}
            onClick={() => {
              setEditing(null)
              setModalOpen(true)
            }}
          >
            Add user
          </Button>
        }
      />

      <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v)
              setPage(1)
            }}
            placeholder="Search name, email, ID…"
          />
          <Select
            value={role}
            onChange={(e) => {
              setRole(e.target.value)
              setPage(1)
            }}
            placeholder="All roles"
            options={Object.values(ROLES).map((r) => ({ value: r, label: r }))}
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
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            placeholder="All statuses"
            options={Object.values(USER_STATUS)}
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
                setRole('')
                setDepartment('')
                setStatus('')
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
          icon={Users}
          title={filtersActive ? 'No matching users' : 'No users'}
          message={filtersActive ? 'Try adjusting your filters.' : 'Add your first user to get started.'}
          action={
            filtersActive ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setRole('')
                  setDepartment('')
                  setStatus('')
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button
                icon={UserPlus}
                onClick={() => {
                  setEditing(null)
                  setModalOpen(true)
                }}
              >
                Add user
              </Button>
            )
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
                caption="Users"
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

      <UserModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
        }}
        user={editing}
        onSave={saveUser}
        loading={busy}
      />

      <ConfirmationDialog
        open={Boolean(toggling)}
        onClose={() => setToggling(null)}
        onConfirm={confirmToggle}
        loading={busy}
        title={toggling?.status === 'ACTIVE' ? 'Deactivate user?' : 'Activate user?'}
        message={
          toggling?.status === 'ACTIVE'
            ? `${toggling?.name} will no longer be able to sign in to CampusFix.`
            : `${toggling?.name} will be able to sign in again.`
        }
        confirmLabel={toggling?.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
        variant={toggling?.status === 'ACTIVE' ? 'danger' : 'success'}
      />
    </div>
  )
}
