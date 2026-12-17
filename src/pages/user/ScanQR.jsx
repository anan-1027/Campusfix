import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ScanLine, Camera, Search, QrCode, ArrowRight, School, X, Fan, Projector, Armchair, Lightbulb } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import Card, { CardHeader } from '../../components/common/Card'
import Input from '../../components/common/Input'
import Button from '../../components/common/Button'
import { useToast } from '../../hooks/useToast'
import { roomService } from '../../services/departmentService'
import { parseRoomCode, generateRoomComplaintUrl } from '../../utils/qrUtils'
import { classNames } from '../../utils/helpers'

const ITEM_ICONS = { Fan, Projector, Chair: Armchair, Light: Lightbulb }
const ITEM_HINTS = {
  Fan: 'Not rotating / noisy / regulator issue',
  Projector: 'Dim lamp / no display / HDMI issue',
  Chair: 'Broken / wobbly / missing chairs',
  Light: 'Flickering / tube not working / dark room',
}

export default function ScanQR() {
  const [rooms, setRooms] = useState([])
  useEffect(() => {
    roomService.list().then(setRooms).catch(() => {})
  }, [])
  const navigate = useNavigate()
  const toast = useToast()
  const [code, setCode] = useState('')
  const [scanning, setScanning] = useState(false)
  const [picked, setPicked] = useState(null)

  const openFor = (room, category) => {
    navigate(
      `/user/complaints/new?room=${encodeURIComponent(room.number)}&cat=${encodeURIComponent(category)}`,
    )
  }

  const simulateScan = () => {
    setScanning(true)
    setPicked(null)
    // Simulated camera scan of a random classroom QR sticker.
    setTimeout(() => {
      const room = rooms[Math.floor(Math.random() * rooms.length)]
      setScanning(false)
      setPicked(room)
      setCode(room?.number || '')
      if (room) toast.success(`Classroom QR captured — ${room.number}`)
    }, 1400)
  }

  const manualLookup = () => {
    const normalized = parseRoomCode(code).toUpperCase()
    if (!normalized) {
      toast.warning('Enter a class number such as CC-101')
      return
    }
    const room = rooms.find((r) => r.number.toUpperCase() === normalized)
    if (!room) {
      toast.error(`No classroom found for "${normalized}". Try one of the classes below.`)
      return
    }
    setPicked(room)
    setCode(room.number)
    toast.success(`Classroom found — ${room.number} (Floor ${room.floor})`)
  }

  const floorGroups = [1, 2, 3].map((f) => ({
    floor: f,
    rooms: rooms.filter((r) => String(r.floor) === String(f)),
  }))

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Scan Classroom QR Code"
        subtitle="Scan the QR sticker on your classroom door, then choose the item that needs fixing."
        breadcrumbs={[{ label: 'Dashboard', to: '/user/dashboard' }, { label: 'Scan QR Code' }]}
      />

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader title="Camera scanner" subtitle="Mock camera preview" icon={Camera} />
          <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl bg-slate-900">
            {!scanning && !picked && (
              <>
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.18),transparent_70%)]" />
                <div className="relative text-center">
                  <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-primary-300 ring-1 ring-white/20">
                    <QrCode size={30} />
                  </span>
                  <p className="mt-4 text-sm text-slate-300">Camera idle</p>
                  <p className="mt-1 text-xs text-slate-500">Tap "Start scan" to simulate a QR read</p>
                </div>
              </>
            )}

            {scanning && (
              <div className="relative flex h-full w-full items-center justify-center">
                <div className="absolute h-52 w-52 rounded-lg border-2 border-primary-400/70">
                  <span className="absolute -left-0.5 -top-0.5 h-6 w-6 border-l-4 border-t-4 border-primary-400" />
                  <span className="absolute -right-0.5 -top-0.5 h-6 w-6 border-r-4 border-t-4 border-primary-400" />
                  <span className="absolute -bottom-0.5 -left-0.5 h-6 w-6 border-b-4 border-l-4 border-primary-400" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-6 w-6 border-b-4 border-r-4 border-primary-400" />
                  <span className="absolute inset-x-2 top-1/2 h-0.5 animate-pulse bg-primary-400" />
                </div>
                <p className="absolute bottom-6 text-xs text-slate-400">Scanning…</p>
              </div>
            )}

            {picked && !scanning && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-emerald-950/80 p-6 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white">
                  <School size={26} />
                </span>
                <p className="mt-4 text-sm font-semibold text-white">Classroom detected</p>
                <p className="mt-1 text-xs text-emerald-200">
                  {picked.number} · Floor {picked.floor}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPicked(null)
                    setCode('')
                  }}
                  className="mt-4 inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs text-white transition hover:bg-white/20"
                >
                  <X size={13} /> Clear
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 flex gap-2">
            <Button fullWidth icon={ScanLine} onClick={simulateScan} loading={scanning}>
              {scanning ? 'Scanning…' : 'Start scan'}
            </Button>
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Manual entry" subtitle="Type the class number printed on the sticker" icon={Search} />
            <div className="flex gap-2">
              <Input
                placeholder="e.g. CC-101"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && manualLookup()}
                className="uppercase"
              />
              <Button onClick={manualLookup}>Lookup</Button>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Registered classrooms"
              subtitle="CC Block · 3 floors · 3 classes each"
              icon={School}
            />
            <div className="max-h-80 space-y-3 overflow-y-auto pr-1 scrollbar-thin">
              {floorGroups.map((g) => (
                <div key={g.floor}>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Floor {g.floor}
                  </p>
                  <div className="space-y-1.5">
                    {g.rooms.map((room) => (
                      <button
                        key={room.id}
                        type="button"
                        onClick={() => {
                          setPicked(room)
                          setCode(room.number)
                        }}
                        className={classNames(
                          'flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition',
                          picked?.id === room.id
                            ? 'border-primary-300 bg-primary-50'
                            : 'border-slate-200 bg-white hover:border-primary-200 hover:bg-primary-50/40',
                        )}
                      >
                        <span className="text-sm font-medium text-slate-700">{room.number}</span>
                        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 font-mono text-[11px] font-semibold text-slate-600">
                          Floor {room.floor}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 break-all rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-4 text-slate-500">
              Each class QR encodes <span className="font-mono font-semibold text-primary-600">/complaints/new?room=…</span>
              {' — '}{generateRoomComplaintUrl('CC-101')}
            </p>
          </Card>
        </div>
      </div>

      {picked && (
        <Card className="mt-5">
          <CardHeader
            title={`What needs fixing in ${picked.number}?`}
            subtitle="Choose the item — the complaint form opens pre-filled for this class."
            icon={QrCode}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {['Fan', 'Projector', 'Chair', 'Light'].map((item) => {
              const Icon = ITEM_ICONS[item]
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => openFor(picked, item)}
                  className="group rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-primary-300 hover:bg-primary-50/50"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 text-primary-700 transition group-hover:bg-primary-600 group-hover:text-white">
                    <Icon size={20} />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-slate-800">{item}</p>
                  <p className="mt-0.5 text-[11px] leading-4 text-slate-500">{ITEM_HINTS[item]}</p>
                  <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-primary-600">
                    Report issue <ArrowRight size={12} />
                  </span>
                </button>
              )
            })}
          </div>
        </Card>
      )}
    </div>
  )
}
