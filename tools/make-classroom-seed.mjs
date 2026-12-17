// Regenerates backend/seed_data.json for the classroom-only CampusFix project.
// CC Block: 3 floors x 3 classrooms, items = Fan / Projector / Chair / Light.
// Keeps the demo users and the complaint IDs the E2E suite depends on.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const old = JSON.parse(fs.readFileSync(path.join(root, 'backend', 'seed_data.json'), 'utf8'))

const now = '2026-10-01T09:00:00.000Z'
const day = (n, h = 9) => `2026-09-${String(n).padStart(2, '0')}T${String(h).padStart(2, '0')}:00:00.000Z`

// ---------- users ----------
const users = old.users.filter((u) => !['USR-00017', 'USR-00018', 'USR-00019'].includes(u.id))
users.push(
  { id: 'USR-00017', name: 'Floor 1 In-Charge', email: 'incharge1@campusfix.local', role: 'MANAGER', userType: 'STAFF', department: 'Facilities', departmentId: 'DEP-009', status: 'ACTIVE', createdAt: now, lastActive: now },
  { id: 'USR-00018', name: 'Floor 2 In-Charge', email: 'incharge2@campusfix.local', role: 'MANAGER', userType: 'STAFF', department: 'Facilities', departmentId: 'DEP-009', status: 'ACTIVE', createdAt: now, lastActive: now },
  { id: 'USR-00019', name: 'Floor 3 In-Charge', email: 'incharge3@campusfix.local', role: 'MANAGER', userType: 'STAFF', department: 'Facilities', departmentId: 'DEP-009', status: 'ACTIVE', createdAt: now, lastActive: now },
)
// The demo Department Manager (manager@campusfix.local) manages the CC Block classrooms.
for (const u of users) {
  if (u.id === 'USR-00002') {
    u.department = 'Facilities'
    u.departmentId = 'DEP-009'
  }
}

// ---------- departments ----------
const departments = old.departments.filter((d) => d.name !== 'Facilities')
departments.push({ id: 'DEP-009', name: 'Facilities', code: 'FAC', description: 'Classroom facilities, furniture and electrical maintenance', status: 'ACTIVE', createdAt: now })

// ---------- building + 9 classrooms ----------
const buildings = [{ id: 'BLD-001', name: 'CC Block', code: 'CC', description: 'Classroom Complex - floors 1, 2 and 3', status: 'ACTIVE', createdAt: now }]

const rooms = []
const floors = [1, 2, 3]
for (const f of floors) {
  for (let i = 1; i <= 3; i++) {
    const number = `CC-${f}0${i}`
    rooms.push({ id: `RM-00${(f - 1) * 3 + i}`, number, floor: String(f), type: 'CLASSROOM', buildingId: 'BLD-001', building: 'CC Block', status: 'ACTIVE' })
  }
}

// ---------- assets: 6 per classroom ----------
const ITEM_PLAN = [
  { key: 'Fan', count: 2, name: 'Ceiling Fan', code: (n, i) => `FAN-${n.replace('-', '')}-${String(i).padStart(2, '0')}` },
  { key: 'Light', count: 2, name: 'LED Light', code: (n, i) => `LIGHT-${n.replace('-', '')}-${String(i).padStart(2, '0')}` },
  { key: 'Projector', count: 1, name: 'Projector', code: (n) => `PROJ-${n.replace('-', '')}` },
  { key: 'Chair', count: 1, name: 'Classroom Chairs', code: (n) => `CHAIR-${n.replace('-', '')}` },
]
const assets = []
let a = 0
for (const r of rooms) {
  for (const item of ITEM_PLAN) {
    for (let i = 1; i <= item.count; i++) {
      a += 1
      assets.push({
        id: `AST-${String(a).padStart(3, '0')}`,
        code: item.code(r.number, i),
        name: `${item.name} (${r.number})`,
        category: item.key,
        departmentId: 'DEP-009',
        department: 'Facilities',
        buildingId: 'BLD-001',
        building: 'CC Block',
        room: r.number,
        roomId: r.id,
        description: `${item.name} installed in classroom ${r.number} (Floor ${r.floor})`,
        status: 'ACTIVE',
        createdAt: now,
      })
    }
  }
}
const assetFor = (roomNo, cat) => assets.find((x) => x.room === roomNo && x.category === cat)

// ---------- complaints ----------
const byId = Object.fromEntries(old.complaints.map((c) => [c.id, c]))
const student = { id: 'USR-00004', name: 'Sneha Iyer', email: 'student@campusfix.local', userType: 'STUDENT' }
const pickUser = (id) => {
  const u = old.users.find((x) => x.id === id)
  return u ? { id: u.id, name: u.name, email: u.email, userType: u.userType } : student
}
const base = (id, roomNo, cat, extra = {}) => {
  const asset = assetFor(roomNo, cat)
  const room = rooms.find((r) => r.number === roomNo)
  return {
    id,
    assetId: asset?.id || null,
    asset: asset?.name || cat,
    assetCode: asset?.code || 'N/A',
    building: 'CC Block',
    buildingId: 'BLD-001',
    room: roomNo,
    department: 'Facilities',
    departmentId: 'DEP-009',
    category: cat,
    title: `${cat} issue in ${roomNo}`,
    description: `${cat} problem reported in classroom ${roomNo} (Floor ${room?.floor}).`,
    priority: 'MEDIUM',
    status: 'SUBMITTED',
    user: student,
    assignedTechnician: null,
    image: null,
    repairImage: null,
    repairNotes: null,
    createdAt: day(1),
    updatedAt: day(1),
    comments: [],
    history: [{ status: 'SUBMITTED', at: day(1), by: student.name, note: 'Complaint submitted.' }],
    ...extra,
    _room: roomNo,
    _cat: cat,
  }
}

const techs = [
  { id: 'USR-00003', name: 'Amit Patel' },
  { id: 'USR-00005', name: 'Vikram Singh' },
  { id: 'USR-00006', name: 'Neha Gupta' },
]

const complaints = []
// --- E2E-critical complaints (IDs, owners, technician and statuses preserved) ---
const c1 = base('CMP-00001', 'CC-101', 'Fan', {
  priority: 'HIGH',
  status: 'ASSIGNED',
  user: student,
  assignedTechnician: techs[0],
  title: 'Ceiling fan in CC-101 is not rotating',
  description: 'The ceiling fan in CC-101 switches on but the blades do not rotate. The regulator also feels loose.',
  createdAt: day(3, 10),
  updatedAt: day(4, 11),
  comments: byId['CMP-00001'].comments || [],
  history: [
    { status: 'SUBMITTED', at: day(3, 10), by: student.name, note: 'Complaint submitted.' },
    { status: 'ASSIGNED', at: day(4, 11), by: 'Rahul Verma', note: 'Assigned to Amit Patel.' },
  ],
})
const c2 = base('CMP-00002', 'CC-202', 'Light', {
  status: 'SUBMITTED',
  user: pickUser('USR-00008'),
  title: 'Flickering LED light in CC-202',
  description: 'The tube light near the window in CC-202 flickers continuously during class.',
  createdAt: day(5, 9),
})
const c3 = base('CMP-00003', 'CC-303', 'Chair', {
  status: 'IN_PROGRESS',
  user: pickUser('USR-00008'),
  assignedTechnician: techs[1],
  title: 'Broken chair in CC-303',
  description: 'Two student chairs in CC-303 have broken legs and are unsafe to use.',
  createdAt: day(6, 12),
  priority: 'HIGH',
})
const c9 = base('CMP-00009', 'CC-202', 'Projector', {
  status: 'RESOLVED',
  user: student,
  assignedTechnician: techs[2],
  priority: 'HIGH',
  title: 'Projector lamp in CC-202 is very dim',
  description: 'The projector image in CC-202 is extremely dim even after the lamp warm-up, making slides unreadable.',
  repairNotes: 'Lamp replaced and brightness recalibrated. Output verified from both HDMI inputs.',
  createdAt: day(7, 9),
  updatedAt: day(10, 15),
  history: [
    { status: 'SUBMITTED', at: day(7, 9), by: student.name, note: 'Complaint submitted.' },
    { status: 'ASSIGNED', at: day(7, 14), by: 'Rahul Verma', note: 'Assigned to Neha Gupta.' },
    { status: 'IN_PROGRESS', at: day(9, 10), by: 'Neha Gupta', note: 'Visiting classroom.' },
    { status: 'RESOLVED', at: day(10, 15), by: 'Neha Gupta', note: 'Lamp replaced and tested.' },
  ],
})
complaints.push(c1, c2, c3, c9)

// --- remaining demo complaints across the 9 classrooms ---
const plan = [
  ['CMP-00004', 'CC-102', 'Fan', 'SUBMITTED', 'USR-00008', 'MEDIUM'],
  ['CMP-00005', 'CC-103', 'Light', 'ASSIGNED', 'USR-00010', 'MEDIUM', 1],
  ['CMP-00006', 'CC-201', 'Projector', 'IN_PROGRESS', 'USR-00011', 'HIGH', 2],
  ['CMP-00007', 'CC-203', 'Chair', 'RESOLVED', 'USR-00004', 'LOW', 0],
  ['CMP-00008', 'CC-301', 'Fan', 'CLOSED', 'USR-00010', 'MEDIUM', 1],
  ['CMP-00010', 'CC-302', 'Light', 'SUBMITTED', 'USR-00011', 'HIGH'],
  ['CMP-00011', 'CC-101', 'Chair', 'ASSIGNED', 'USR-00004', 'LOW', 2],
  ['CMP-00012', 'CC-102', 'Projector', 'SUBMITTED', 'USR-00008', 'HIGH'],
  ['CMP-00013', 'CC-103', 'Fan', 'IN_PROGRESS', 'USR-00010', 'MEDIUM', 0],
  ['CMP-00014', 'CC-201', 'Light', 'RESOLVED', 'USR-00011', 'MEDIUM', 1],
  ['CMP-00015', 'CC-202', 'Chair', 'ASSIGNED', 'USR-00004', 'LOW', 2],
  ['CMP-00016', 'CC-203', 'Fan', 'CLOSED', 'USR-00008', 'MEDIUM', 0],
  ['CMP-00017', 'CC-301', 'Projector', 'SUBMITTED', 'USR-00010', 'CRITICAL'],
  ['CMP-00018', 'CC-302', 'Chair', 'IN_PROGRESS', 'USR-00011', 'MEDIUM', 1],
  ['CMP-00019', 'CC-303', 'Fan', 'RESOLVED', 'USR-00004', 'HIGH', 2],
  ['CMP-00020', 'CC-101', 'Light', 'SUBMITTED', 'USR-00008', 'LOW'],
  ['CMP-00021', 'CC-102', 'Chair', 'CLOSED', 'USR-00010', 'MEDIUM', 0],
  ['CMP-00022', 'CC-103', 'Projector', 'ASSIGNED', 'USR-00011', 'HIGH', 1],
  ['CMP-00023', 'CC-201', 'Fan', 'SUBMITTED', 'USR-00004', 'MEDIUM'],
  ['CMP-00024', 'CC-202', 'Light', 'IN_PROGRESS', 'USR-00008', 'HIGH', 2],
  ['CMP-00025', 'CC-203', 'Projector', 'RESOLVED', 'USR-00010', 'MEDIUM', 0],
  ['CMP-00026', 'CC-301', 'Chair', 'ASSIGNED', 'USR-00004', 'LOW', 1],
  ['CMP-00027', 'CC-302', 'Fan', 'SUBMITTED', 'USR-00011', 'MEDIUM'],
  ['CMP-00028', 'CC-303', 'Light', 'CLOSED', 'USR-00008', 'MEDIUM', 2],
]
for (const [id, roomNo, cat, status, ownerId, priority, techIdx] of plan) {
  const tech = techIdx === undefined ? null : techs[techIdx]
  const owner = pickUser(ownerId)
  const hist = [{ status: 'SUBMITTED', at: day(8, 9), by: owner.name, note: 'Complaint submitted.' }]
  if (tech) hist.push({ status: 'ASSIGNED', at: day(8, 15), by: 'Rahul Verma', note: `Assigned to ${tech.name}.` })
  if (['IN_PROGRESS', 'RESOLVED', 'CLOSED'].includes(status)) hist.push({ status: 'IN_PROGRESS', at: day(9, 10), by: tech?.name, note: 'Work started.' })
  if (['RESOLVED', 'CLOSED'].includes(status)) hist.push({ status: 'RESOLVED', at: day(10, 16), by: tech?.name, note: 'Issue fixed and tested.' })
  if (status === 'CLOSED') hist.push({ status: 'CLOSED', at: day(11, 11), by: owner.name, note: 'Confirmed by reporter.' })
  complaints.push(
    base(id, roomNo, cat, {
      status,
      priority,
      user: owner,
      assignedTechnician: tech,
      repairNotes: ['RESOLVED', 'CLOSED'].includes(status) ? 'Repaired and verified in classroom.' : null,
      createdAt: day(8, 9),
      updatedAt: day(10, 16),
      history: hist,
    }),
  )
}
complaints.sort((x, y) => x.id.localeCompare(y.id))

// ---------- notifications ----------
const notifications = [
  { id: 'NTF-001', type: 'complaint', title: 'New complaint in CC-101', message: 'Fan issue reported by Sneha Iyer', time: '2m ago', read: false, link: '/manager/complaints/CMP-00001', roles: ['MANAGER', 'ADMIN'] },
  { id: 'NTF-002', type: 'assignment', title: 'CMP-00001 assigned to you', message: 'Ceiling fan issue in CC-101 (Floor 1)', time: '1h ago', read: false, link: '/technician/complaints/CMP-00001', roles: ['TECHNICIAN'] },
  { id: 'NTF-003', type: 'status', title: 'CMP-00009 marked resolved', message: 'Projector lamp replaced in CC-202', time: '3h ago', read: false, link: '/user/complaints/CMP-00009', roles: ['USER'] },
  { id: 'NTF-004', type: 'complaint', title: 'New complaint in CC-301', message: 'Projector problem reported (CRITICAL)', time: '5h ago', read: false, link: '/manager/complaints/CMP-00017', roles: ['MANAGER', 'ADMIN'] },
  { id: 'NTF-005', type: 'system', title: 'Monthly maintenance due', message: 'CC Block floor 2 inspection scheduled', time: '1d ago', read: true, link: '/manager/complaints', roles: ['MANAGER', 'ADMIN'] },
  { id: 'NTF-006', type: 'complaint', title: 'Chair repaired in CC-103', message: 'Damaged chair replaced', time: '1d ago', read: true, link: '/technician/complaints', roles: ['TECHNICIAN'] },
  { id: 'NTF-007', type: 'status', title: 'CMP-00019 resolved', message: 'Fan repaired in CC-303', time: '2d ago', read: true, link: '/user/complaints/CMP-00019', roles: ['USER'] },
  { id: 'NTF-008', type: 'system', title: 'QR codes regenerated', message: 'All 9 classroom QR codes are current', time: '2d ago', read: true, link: '/admin/qr', roles: ['ADMIN'] },
]

const out = {
  exportedAt: now,
  demoAccounts: old.demoAccounts,
  users,
  departments,
  buildings,
  rooms,
  assets,
  complaints: complaints.map(({ _room, _cat, ...c }) => c),
  notifications,
}
fs.writeFileSync(path.join(root, 'backend', 'seed_data.json'), JSON.stringify(out, null, 2))
console.log(`users=${users.length} depts=${departments.length} buildings=${buildings.length} rooms=${rooms.length} assets=${assets.length} complaints=${complaints.length} notifications=${notifications.length}`)
