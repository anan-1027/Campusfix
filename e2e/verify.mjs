import { chromium } from 'playwright-core'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = 'http://localhost:5173'
const API = 'http://localhost:8000/api'
const PROJECT = path.resolve(__dirname, '..')
const SHOTS = path.join(__dirname, 'shots')
const PASSWORDS = { admin: 'admin123', manager: 'manager123', technician: 'tech123', student: 'student123' }

// Fresh database for every run (drops + re-seeds demo data).
try {
  execFileSync(`${PROJECT}\\.venv\\Scripts\\python.exe`, ['-m', 'app.seed', '--reset'], {
    cwd: `${PROJECT}\\backend`,
    stdio: 'inherit',
  })
} catch (err) {
  console.error('Could not reset the backend database:', err.message)
  process.exit(1)
}

const health = await fetch(`${API}/health`).catch(() => null)
if (!health || !health.ok) {
  console.error('Backend API is not reachable at ' + API + ' — start it with start-backend.')
  process.exit(1)
}

const USERS = {
  admin: {
    id: 'USR-00001', name: 'Priya Sharma', email: 'admin@campusfix.local',
    role: 'ADMIN', userType: 'ADMIN', department: 'Administration', departmentId: 'DEP-007', status: 'ACTIVE',
  },
  manager: {
    id: 'USR-00002', name: 'Rahul Verma', email: 'manager@campusfix.local',
    role: 'MANAGER', userType: 'MANAGER', department: 'IT Department', departmentId: 'DEP-001', status: 'ACTIVE',
  },
  technician: {
    id: 'USR-00003', name: 'Amit Patel', email: 'technician@campusfix.local',
    role: 'TECHNICIAN', userType: 'TECHNICIAN', department: 'IT Department', departmentId: 'DEP-001', status: 'ACTIVE',
  },
  student: {
    id: 'USR-00004', name: 'Sneha Iyer', email: 'student@campusfix.local',
    role: 'USER', userType: 'STUDENT', department: 'IT Department', departmentId: 'DEP-001', status: 'ACTIVE',
  },
}

const PUBLIC_ROUTES = ['/login', '/register', '/forgot-password', '/reset-password', '/definitely-not-a-page']

const ROUTES = {
  student: [
    '/user/dashboard', '/user/complaints', '/user/complaints/new',
    '/user/complaints/CMP-00001', '/user/complaints/CMP-00003', '/user/scan-qr', '/profile',
  ],
  manager: ['/manager/dashboard', '/manager/complaints', '/manager/complaints/CMP-00001', '/profile'],
  technician: ['/technician/dashboard', '/technician/complaints', '/technician/complaints/CMP-00002', '/profile'],
  admin: [
    '/admin/dashboard', '/admin/users', '/admin/departments', '/admin/buildings',
    '/admin/rooms', '/admin/assets', '/admin/assets/AST-001', '/admin/qr', '/profile',
  ],
}

const results = []
const consoleErrors = []

function record(ok, route, detail = '') {
  results.push({ ok, route, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${route}${detail ? '  — ' + detail : ''}`)
}

const browser = await chromium.launch({ executablePath: EDGE, headless: true })

const tokenCache = {}
async function apiSession(roleKey) {
  if (tokenCache[roleKey]) return tokenCache[roleKey]
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: USERS[roleKey].email, password: PASSWORDS[roleKey] }),
  })
  if (!res.ok) throw new Error(`API login failed for ${roleKey}: ${res.status} ${await res.text()}`)
  tokenCache[roleKey] = await res.json()
  return tokenCache[roleKey]
}

async function newSession(roleKey, viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport })
  const page = await ctx.newPage()
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text()
      if (!/font|net::|favicon|Failed to load resource/i.test(text)) {
        consoleErrors.push(`${page.url()} :: ${text}`)
      }
    }
  })
  page.on('pageerror', (err) => consoleErrors.push(`${page.url()} :: PAGEERROR ${err.message}`))
  if (roleKey) {
    const session = await apiSession(roleKey)
    await page.addInitScript((s) => {
      localStorage.setItem('campusfix_token', s.token)
      localStorage.setItem('campusfix_user', JSON.stringify(s.user))
    }, session)
  } else {
    await page.addInitScript(() => {
      localStorage.removeItem('campusfix_token')
      localStorage.removeItem('campusfix_user')
    })
  }
  return { ctx, page }
}

// 1. Public routes
{
  const { ctx, page } = await newSession(null)
  for (const route of PUBLIC_ROUTES) {
    await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 30000 })
    await page.waitForTimeout(700)
    const body = await page.locator('body').innerText()
    const notBlank = body.trim().length > 40
    record(notBlank, route, notBlank ? '' : 'empty page body')
  }
  // Unauthenticated protected route must redirect to /login
  await page.goto(BASE + '/admin/dashboard', { waitUntil: 'networkidle' })
  await page.waitForTimeout(600)
  const redirected = page.url().includes('/login')
  record(redirected, '/admin/dashboard (no auth → login)', redirected ? '' : `stayed on ${page.url()}`)
  await ctx.close()
}

// 2. Role routes
for (const [key, routes] of Object.entries(ROUTES)) {
  const { ctx, page } = await newSession(key)
  for (const route of routes) {
    await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 30000 })
    await page.waitForTimeout(900)
    const body = (await page.locator('body').innerText()).trim()
    const onLogin = page.url().includes('/login')
    const crashed = body.includes('Unexpected Application Error') || body.length < 40
    const ok = !onLogin && !crashed
    record(ok, `${key}: ${route}`, ok ? '' : crashed ? 'blank/error body' : 'bounced to login')
    if (route === routes[0] || route.includes('/assets/') || route.includes('CMP-')) {
      const name = route.replace(/\//g, '_')
      await page.screenshot({ path: `${SHOTS}/${key}${name}.png`, fullPage: true })
    }
  }
  await ctx.close()
}

// 3. QR deep-link flow (unauthenticated → login keeps asset param)
{
  const { ctx, page } = await newSession(null)
  await page.goto(`${BASE}/complaints/new?room=CC-101&cat=Fan`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
  const url = page.url()
  record(url.includes('/login'), 'QR deep-link (no auth) → login', url)

  // Logged in: asset should be pre-filled
  await ctx.close()
}
{
  const { ctx, page } = await newSession('student')
await page.goto(`${BASE}/user/complaints/new?room=CC-101&cat=Fan`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1600)
  const body = await page.locator('body').innerText()
  const filled = body.includes('CC-101') && body.includes('CC Block') && body.includes('auto-filled')
  record(filled, 'QR pre-fill: room=CC-101 -> CC Block / CC-101 / Fan', filled ? '' : 'details not pre-filled')
  await page.screenshot({ path: `${SHOTS}/qr_prefill.png`, fullPage: true })

  // Submit a complaint through the UI
  await page.fill('input[name="title"]', 'Lab AC making loud noise')
  await page.fill('textarea[name="description"]', 'The AC in the IT lab makes a loud rattling noise during classes.')
  await page.click('button[type="submit"]')
  await page.waitForTimeout(2500)
  const afterUrl = page.url()
  const created = /\/user\/complaints\/CMP-\d+/.test(afterUrl)
  record(created, 'Create complaint via form', created ? `created ${afterUrl.split('/').pop()}` : `landed on ${afterUrl}`)
  await page.screenshot({ path: `${SHOTS}/complaint_created.png`, fullPage: true })
  await ctx.close()
}

// 4. Login form flow with demo account button
{
  const { ctx, page } = await newSession(null)
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(600)
  await page.getByText('Department Manager', { exact: true }).click()
  await page.waitForTimeout(300)
  await page.click('button[type="submit"]')
  await page.waitForTimeout(2200)
  const ok = page.url().includes('/manager/dashboard')
  record(ok, 'Demo login button → manager dashboard', ok ? '' : page.url())
  await page.screenshot({ path: `${SHOTS}/manager_dashboard.png`, fullPage: true })
  await ctx.close()
}

// 5. Manager assign + technician resolve + user confirm flow
{
  const { ctx, page } = await newSession('manager')
  await page.goto(`${BASE}/manager/complaints`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1200)
  const assignBtn = page.getByRole('button', { name: 'Assign' }).first()
  await assignBtn.click()
  await page.waitForTimeout(500)
  const modalVisible = await page.getByRole('heading', { name: 'Assign Technician' }).waitFor({ timeout: 10000 }).then(() => true).catch(() => false)
  record(modalVisible, 'Manager: assign modal opens', modalVisible ? '' : 'modal not visible')
  await page.screenshot({ path: `${SHOTS}/assign_modal.png`, fullPage: true })
  // choose a technician and confirm
  const modalSelects = page.getByRole('dialog').locator('select')
  if (await modalSelects.count() > 0) {
    await modalSelects.first().selectOption({ index: 1 })
  }
  await page.getByRole('button', { name: 'Assign', exact: true }).last().click()
  await page.waitForTimeout(1600)
  const toastText = await page.locator('body').innerText()
  record(/Assigned to/i.test(toastText), 'Manager: technician assigned', '')
  await ctx.close()
}

{
  const { ctx, page } = await newSession('technician')
  await page.goto(`${BASE}/technician/complaints/CMP-00001`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1400)
  const visible = await page.getByRole('heading', { name: 'Repair update form' }).waitFor({ timeout: 15000 }).then(() => true).catch(() => false)
  record(visible, 'Technician: repair form visible', visible ? '' : 'missing')
  await page.fill('textarea[name="notes"]', 'Replaced HDMI cable and re-seated the input board connector.')
  await page.selectOption('select[name="status"]', 'RESOLVED')
  await page.click('button[type="submit"]')
  await page.waitForTimeout(1800)
  const body = await page.locator('body').innerText()
  record(/Resolved/i.test(body), 'Technician: status update saved', '')
  await page.screenshot({ path: `${SHOTS}/technician_update.png`, fullPage: true })
  await ctx.close()
}

{
  const { ctx, page } = await newSession('student')
  await page.goto(`${BASE}/user/complaints/CMP-00009`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1400)
  const prompt = await page.getByText('Is the problem actually fixed?', { exact: true }).waitFor({ timeout: 15000 }).then(() => true).catch(() => false)
  record(prompt, 'User: resolution confirmation prompt shown (CMP-00009)', prompt ? '' : 'missing')
  await page.screenshot({ path: `${SHOTS}/confirm_prompt.png`, fullPage: true })
  if (prompt) {
    await page.getByRole('button', { name: 'Yes, Confirm' }).click()
    await page.waitForTimeout(1600)
    const body = await page.locator('body').innerText()
    record(/Closed/i.test(body), 'User: confirm resolution → closed', '')
  }
  await ctx.close()
}

// 6. Admin CRUD: add user modal
{
  const { ctx, page } = await newSession('admin')
  await page.goto(`${BASE}/admin/users`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1200)
  await page.getByRole('button', { name: 'Add user' }).click()
  await page.waitForTimeout(500)
  const modal = await page.getByText('Create a new CampusFix account', { exact: true }).isVisible().catch(() => false)
  record(modal, 'Admin: add-user modal opens', modal ? '' : 'missing')
  await page.screenshot({ path: `${SHOTS}/admin_users_modal.png`, fullPage: true })
  await page.keyboard.press('Escape')
  await ctx.close()
}

// 7. Mobile responsive check
{
  const { ctx, page } = await newSession('student', { width: 390, height: 844 })
  await page.goto(`${BASE}/user/dashboard`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1200)
  const hamburger = await page.getByRole('button', { name: 'Open navigation' }).isVisible().catch(() => false)
  record(hamburger, 'Mobile: hamburger menu visible', hamburger ? '' : 'missing')
  await page.screenshot({ path: `${SHOTS}/mobile_dashboard.png`, fullPage: true })
  if (hamburger) {
    await page.getByRole('button', { name: 'Open navigation' }).click()
    await page.waitForTimeout(600)
    const drawer = await page.getByRole('link', { name: 'My Complaints' }).first().isVisible().catch(() => false)
    record(drawer, 'Mobile: sidebar drawer opens', drawer ? '' : 'drawer not visible')
    await page.screenshot({ path: `${SHOTS}/mobile_drawer.png` })
  }
  await ctx.close()
}

await browser.close()

const failed = results.filter((r) => !r.ok)
console.log('\n================ SUMMARY ================')
console.log(`Total: ${results.length}  Passed: ${results.length - failed.length}  Failed: ${failed.length}`)
if (failed.length) {
  console.log('Failures:')
  failed.forEach((f) => console.log(`  - ${f.route} ${f.detail}`))
}
if (consoleErrors.length) {
  console.log(`\nConsole errors (${consoleErrors.length}):`)
  ;[...new Set(consoleErrors)].slice(0, 25).forEach((e) => console.log('  ' + e))
} else {
  console.log('\nNo console/page errors captured.')
}
fs.writeFileSync(
  path.join(__dirname, 'results.json'),
  JSON.stringify({ results, consoleErrors }, null, 2),
)
process.exit(failed.length ? 1 : 0)
