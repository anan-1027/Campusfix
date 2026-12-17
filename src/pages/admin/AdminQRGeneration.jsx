import { useEffect, useMemo, useState } from 'react'
import { QrCode, Search, School, Printer, ArrowRight, Copy, Check } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card, { CardHeader } from '../../components/common/Card'
import Button from '../../components/common/Button'
import SearchInput from '../../components/common/SearchInput'
import Select from '../../components/common/Select'
import QRCodePanel from '../../components/common/QRCodePanel'
import EmptyState from '../../components/common/EmptyState'
import { useToast } from '../../hooks/useToast'
import { roomService } from '../../services/departmentService'
import { generateRoomComplaintUrl } from '../../utils/qrUtils'
import { classNames } from '../../utils/helpers'

export default function AdminQRGeneration() {
  const toast = useToast()
  const [rooms, setRooms] = useState([])

  const [search, setSearch] = useState('')
  const [floor, setFloor] = useState('')
  const [selected, setSelected] = useState(null)
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    roomService
      .list()
      .then((list) => {
        setRooms(list)
        setSelected((prev) => prev || list[0] || null)
      })
      .catch(() => {})
  }, [])

  const filtered = useMemo(() => {
    const needle = search.trim().toUpperCase()
    return rooms
      .filter((r) => (floor ? String(r.floor) === String(floor) : true))
      .filter((r) => (needle ? r.number.toUpperCase().includes(needle) : true))
      .sort((a, b) => a.number.localeCompare(b.number))
  }, [rooms, search, floor])

  const grouped = [1, 2, 3].map((f) => ({ floor: f, rooms: filtered.filter((r) => String(r.floor) === String(f)) }))

  const copyLink = async () => {
    if (!selected) return
    try {
      await navigator.clipboard.writeText(generateRoomComplaintUrl(selected.number))
      setCopied(true)
      toast.success('Complaint link copied')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Could not access the clipboard')
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Classroom QR Codes"
        subtitle="One QR per classroom (CC Block · 9 classes). Scanning opens the complaint form for that class."
        breadcrumbs={[
          { label: 'Dashboard', to: '/admin/dashboard' },
          { label: 'QR Codes' },
        ]}
        actions={
          <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
            Print page
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader title="All classrooms" subtitle="Pick a class to generate its QR" icon={School} />
          <div className="mb-4 flex gap-2">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search CC-201…"
              className="flex-1"
            />
            <Select
              value={String(floor)}
              onChange={(e) => setFloor(e.target.value)}
              options={[
                { value: '', label: 'All floors' },
                { value: '1', label: 'Floor 1' },
                { value: '2', label: 'Floor 2' },
                { value: '3', label: 'Floor 3' },
              ]}
              aria-label="Filter by floor"
            />
          </div>

          <div className="max-h-[32rem] space-y-4 overflow-y-auto pr-1 scrollbar-thin">
            {grouped.map((g) =>
              g.rooms.length ? (
                <div key={g.floor}>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Floor {g.floor}
                  </p>
                  <div className="space-y-1.5">
                    {g.rooms.map((room) => (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => setSelected(room)}
                        className={classNames(
                          'flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition',
                          selected?.id === room.id
                            ? 'border-primary-300 bg-primary-50'
                            : 'border-slate-200 bg-white hover:border-primary-200 hover:bg-primary-50/40',
                        )}
                      >
                        <span>
                          <span className="block text-sm font-medium text-slate-700">{room.number}</span>
                          <span className="block text-xs text-slate-400">{room.building} · Floor {room.floor}</span>
                        </span>
                        <ArrowRight size={14} className="shrink-0 text-slate-400" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : null,
            )}
            {!filtered.length && (
              <EmptyState icon={Search} title="No classrooms match" message="Try a different search or floor." />
            )}
          </div>
        </Card>

        <div className="space-y-5 lg:col-span-3">
          {selected ? (
            <Card>
              <CardHeader
                title={`QR for ${selected.number}`}
                subtitle={`Floor ${selected.floor} · ${selected.building} · scan opens the complaint form for this class`}
                icon={QrCode}
              />
              <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
                <QRCodePanel roomCode={selected.number} size={220} showActions={false} />
                <div className="flex-1 space-y-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Encoded link
                    </p>
                    <p className="mt-1 break-all font-mono text-xs text-slate-700">
                      {generateRoomComplaintUrl(selected.number)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-primary-200 bg-primary-50 p-4 text-xs leading-5 text-primary-800">
                    When a student scans this sticker they land on the new-complaint form with{' '}
                    <b>{selected.number}</b> already filled, then choose what is wrong: Fan, Projector, Chair
                    or Light.
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button icon={copied ? Check : Copy} variant={copied ? 'success' : 'secondary'} onClick={copyLink}>
                      {copied ? 'Copied' : 'Copy link'}
                    </Button>
                    <Button
                      variant="secondary"
                      icon={Printer}
                      onClick={() => {
                        toast.info(`Send ${selected.number}-qr.png to your printer`)
                        const canvas = document.querySelector('canvas')
                        if (canvas) {
                          const link = document.createElement('a')
                          link.download = `${selected.number}-qr.png`
                          link.href = canvas.toDataURL('image/png')
                          link.click()
                        }
                      }}
                    >
                      Download PNG
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ) : (
            <Card>
              <EmptyState
                icon={QrCode}
                title="No classroom selected"
                message="Pick a class from the list to generate its QR code."
              />
            </Card>
          )}

          <Card>
            <CardHeader title="Printable sheet" subtitle="All 9 classroom QRs on one page" icon={Printer} />
            <div className="grid grid-cols-3 gap-4">
              {rooms
                .slice()
                .sort((a, b) => a.number.localeCompare(b.number))
                .map((room) => (
                  <div key={room.id} className="rounded-xl border border-slate-200 p-3 text-center">
                    <QRCodePanel roomCode={room.number} size={120} showActions={false} compact />
                    <p className="mt-2 text-xs font-semibold text-slate-700">{room.number}</p>
                    <p className="text-[10px] text-slate-400">Floor {room.floor}</p>
                  </div>
                ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
