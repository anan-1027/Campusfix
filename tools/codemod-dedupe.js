// v2: collapses duplicated inject sequences (multi-key) + QR custom effect.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const dep = `  const [departments, setDepartments] = useState([])
  useEffect(() => {
    departmentService.list().then(setDepartments).catch(() => {})
  }, [])`
const bld = `  const [buildings, setBuildings] = useState([])
  useEffect(() => {
    buildingService.list().then(setBuildings).catch(() => {})
  }, [])`
const rm = `  const [rooms, setRooms] = useState([])
  useEffect(() => {
    roomService.list().then(setRooms).catch(() => {})
  }, [])`
const ast = `  const [assets, setAssets] = useState([])`
const qrEffect = `  useEffect(() => {
    assetService
      .list()
      .then((list) => {
        setAssets(list)
        setSelected((prev) => prev || list[0] || null)
      })
      .catch(() => {})
  }, [])`

const JOBS = [
  { file: 'src/components/modals/AssetModal.jsx', blocks: [dep, bld, rm] },
  { file: 'src/pages/admin/AdminAssets.jsx', blocks: [dep, bld] },
  { file: 'src/pages/admin/AdminQRGeneration.jsx', blocks: [ast, dep, bld], extra: [qrEffect] },
]

let failed = false
for (const job of JOBS) {
  const abs = path.join(root, job.file)
  let src = fs.readFileSync(abs, 'utf8')
  const original = src

  const inject = job.blocks.join('\n')
  let guard = 0
  while (src.includes(inject + '\n' + inject) && guard++ < 10) {
    src = src.replace(inject + '\n' + inject, inject)
  }
  if (src.includes(inject + '\n' + inject)) {
    console.log(`STILL DUP sequence in ${job.file}`)
    failed = true
  }

  for (const block of job.extra || []) {
    let g = 0
    while (src.includes(block + '\n' + block) && g++ < 10) {
      src = src.replace(block + '\n' + block, block)
    }
    const n = src.split(block).length - 1
    if (n > 1) {
      console.log(`STILL DUP extra (${n}) in ${job.file}`)
      failed = true
    }
  }

  for (const block of job.blocks) {
    const n = src.split(block).length - 1
    if (n > 1) {
      console.log(`STILL DUP block (${n}) in ${job.file}`)
      failed = true
    }
  }

  if (src !== original) {
    fs.writeFileSync(abs, src, 'utf8')
    console.log(`DEDUPED ${job.file}`)
  } else {
    console.log(`clean    ${job.file}`)
  }
}
process.exit(failed ? 1 : 0)
