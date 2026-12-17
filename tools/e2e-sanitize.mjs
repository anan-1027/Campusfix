// Fixes mojibake in e2e/verify.mjs (double-encoded arrows/em-dashes) and the PROJECT path.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = path.dirname(fileURLToPath(import.meta.url))
const p = path.join(dir, '..', 'e2e', 'verify.mjs')
let c = fs.readFileSync(p, 'utf8')

c = c.split('â€”').join('\u2014') // mojibake of em dash
c = c.split('â†’').join('\u2192') // mojibake of arrow
c = c.replace("const PROJECT = 'C:\\\\Users\\\\yashd\\\\campusfix'", "const PROJECT = path.resolve(__dirname, '..')")

fs.writeFileSync(p, c)
const left = c.match(/[^\x00-\x7F]+/g) || []
const hasHardcoded = c.includes("const PROJECT = 'C:")
console.log(`non-ascii left: ${left.length} ${JSON.stringify(left)} | hardcoded PROJECT: ${hasHardcoded}`)
