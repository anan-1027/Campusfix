// One-shot codemod: static data imports -> live service fetches.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const SERVICES = {
  departments: `import { departmentService } from '../../services/departmentService'`,
  buildings: `import { buildingService } from '../../services/buildingService'`,
  rooms: `import { roomService } from '../../services/departmentService'`,
  assets: `import { assetService } from '../../services/assetService'`,
}

const FETCH = {
  departments: {
    state: `  const [departments, setDepartments] = useState([])`,
    effect: `  useEffect(() => {
    departmentService.list().then(setDepartments).catch(() => {})
  }, [])`,
  },
  buildings: {
    state: `  const [buildings, setBuildings] = useState([])`,
    effect: `  useEffect(() => {
    buildingService.list().then(setBuildings).catch(() => {})
  }, [])`,
  },
  rooms: {
    state: `  const [rooms, setRooms] = useState([])`,
    effect: `  useEffect(() => {
    roomService.list().then(setRooms).catch(() => {})
  }, [])`,
  },
  assets: {
    state: `  const [assets, setAssets] = useState([])`,
    effect: `  useEffect(() => {
    assetService.list().then(setAssets).catch(() => {})
  }, [])`,
  },
}

const JOBS = [
  { file: 'src/components/modals/UserModal.jsx', needs: ['departments'] },
  { file: 'src/components/modals/AssetModal.jsx', needs: ['departments', 'buildings', 'rooms'] },
  { file: 'src/pages/admin/AdminAssets.jsx', needs: ['departments', 'buildings'] },
  {
    file: 'src/pages/admin/AdminQRGeneration.jsx',
    needs: ['assets', 'departments', 'buildings'],
    skipEffect: ['assets'],
    extra: [
      { from: `  const [selected, setSelected] = useState(assets[0])`, to: `  const [selected, setSelected] = useState(null)` },
      {
        from: `  const [copied, setCopied] = useState(false)`,
        to: `  const [copied, setCopied] = useState(false)
  useEffect(() => {
    assetService
      .list()
      .then((list) => {
        setAssets(list)
        setSelected((prev) => prev || list[0] || null)
      })
      .catch(() => {})
  }, [])`,
      },
    ],
  },
  { file: 'src/pages/admin/AdminUsers.jsx', needs: ['departments'] },
  { file: 'src/pages/auth/Register.jsx', needs: ['departments'] },
  { file: 'src/pages/manager/ManagerComplaints.jsx', needs: ['buildings'] },
  { file: 'src/pages/shared/Profile.jsx', needs: ['departments'] },
  { file: 'src/pages/user/ComplaintForm.jsx', needs: ['departments'] },
  { file: 'src/pages/user/ScanQR.jsx', needs: ['assets'] },
]

let failed = false

for (const job of JOBS) {
  const abs = path.join(root, job.file)
  let src = fs.readFileSync(abs, 'utf8')
  const original = src

  for (const key of job.needs) {
    const importRe = new RegExp(`^import \\{ ${key} \\} from '\\.\\./\\.\\./data/${key}'\\r?\\n`, 'm')
    if (!importRe.test(src)) {
      console.log(`MISS import ${key} in ${job.file}`)
      failed = true
      continue
    }
    src = src.replace(importRe, SERVICES[key] + '\n')
  }

  const hasUseEffect = /^import \{[^}]*\buseEffect\b[^}]*\} from 'react'$/m.test(src)
  if (!hasUseEffect) {
    if (/^import \{ useState \} from 'react'$/m.test(src)) {
      src = src.replace(/^import \{ useState \} from 'react'$/m, "import { useEffect, useState } from 'react'")
    } else {
      console.log(`MISS react import pattern in ${job.file}`)
      failed = true
    }
  }

  const fnRe = /(export default function [^\n]*\{\r?\n)/
  if (!fnRe.test(src)) {
    console.log(`MISS component fn in ${job.file}`)
    failed = true
    continue
  }

  const inject = job.needs
    .map((k) => {
      const skipEffect = (job.skipEffect || []).includes(k)
      return skipEffect ? FETCH[k].state : `${FETCH[k].state}\n${FETCH[k].effect}`
    })
    .join('\n')
  src = src.replace(fnRe, `$1${inject}\n`)

  for (const ex of job.extra || []) {
    if (!src.includes(ex.from)) {
      console.log(`MISS extra anchor in ${job.file}: ${ex.from.slice(0, 50)}`)
      failed = true
      continue
    }
    src = src.replace(ex.from, ex.to)
  }

  if (src !== original) {
    fs.writeFileSync(abs, src, 'utf8')
    console.log(`OK   ${job.file}`)
  } else {
    console.log(`UNCHANGED ${job.file}`)
  }
}

process.exit(failed ? 1 : 0)
