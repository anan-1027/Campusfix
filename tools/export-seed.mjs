// Bundles src/data/* with esbuild and dumps plain JSON for the backend seed.
// Usage: node tools/export-seed.mjs
import { build } from 'esbuild'
import { writeFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')

const entry = `
export { complaints } from '../src/data/complaints'
export { users, demoAccounts } from '../src/data/users'
export { departments } from '../src/data/departments'
export { buildings } from '../src/data/buildings'
export { rooms } from '../src/data/rooms'
export { assets } from '../src/data/assets'
export { technicians } from '../src/data/technicians'
export { notifications } from '../src/data/notifications'
`

const outfile = path.join(root, 'tools', '.seed-bundle.mjs')
mkdirSync(path.dirname(outfile), { recursive: true })

await build({
  stdin: {
    contents: entry,
    resolveDir: path.join(root, 'tools'),
    loader: 'js',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile,
  logLevel: 'error',
})

import { pathToFileURL } from 'node:url'
const mod = await import(`${pathToFileURL(outfile).href}?t=${Date.now()}`)
const data = {
  complaints: mod.complaints,
  users: mod.users,
  demoAccounts: mod.demoAccounts,
  departments: mod.departments,
  buildings: mod.buildings,
  rooms: mod.rooms,
  assets: mod.assets,
  technicians: mod.technicians,
  notifications: mod.notifications,
}

const out = path.join(root, 'backend', 'seed_data.json')
mkdirSync(path.dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify(data, null, 2), 'utf8')

console.log(
  `seed_data.json written: ${data.complaints.length} complaints, ${data.users.length} users, ` +
    `${data.departments.length} departments, ${data.buildings.length} buildings, ${data.rooms.length} rooms, ` +
    `${data.assets.length} assets, ${data.technicians.length} technicians, ${data.notifications.length} notifications`,
)
