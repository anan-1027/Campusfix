// Small shared helpers used across the UI.

export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

export function formatShortDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function timeAgo(value) {
  if (!value) return ''
  const date = new Date(value)
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return formatShortDate(value)
}

export function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

export function classNames(...values) {
  return values.filter(Boolean).join(' ')
}

export function generateId(prefix = 'ID', list = []) {
  const numbers = list
    .map((item) => parseInt(String(item.id).split('-').pop(), 10))
    .filter((n) => Number.isFinite(n))
  const next = numbers.length ? Math.max(...numbers) + 1 : 1
  return `${prefix}-${String(next).padStart(5, '0')}`
}

export function filterBySearch(items, keys, term) {
  if (!Array.isArray(items)) return []
  if (!term || !String(term).trim()) return items
  const needle = String(term).trim().toLowerCase()
  return items.filter((item) =>
    keys.some((key) =>
      String(item[key] ?? '')
        .toLowerCase()
        .includes(needle),
    ),
  )
}

export function sortByField(items, field, direction = 'asc') {
  if (!Array.isArray(items)) return []
  if (!field) return items
  const sorted = [...items].sort((a, b) => {
    const av = a[field]
    const bv = b[field]
    if (av == null && bv == null) return 0
    if (av == null) return 1
    if (bv == null) return -1
    if (typeof av === 'number' && typeof bv === 'number') return av - bv
    return String(av).localeCompare(String(bv))
  })
  return direction === 'desc' ? sorted.reverse() : sorted
}

export function paginate(items, page = 1, pageSize = 10) {
  const safeItems = Array.isArray(items) ? items : []
  const total = safeItems.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(Math.max(1, page), totalPages)
  const start = (current - 1) * pageSize
  return {
    items: safeItems.slice(start, start + pageSize),
    page: current,
    pageSize,
    total,
    totalPages,
  }
}

export function countBy(items, field) {
  if (!Array.isArray(items)) return {}
  return items.reduce((acc, item) => {
    const key = item[field] ?? 'Unknown'
    acc[key] = (acc[key] || 0) + 1
    return acc
  }, {})
}

export function groupCount(items, field) {
  const counts = countBy(items, field)
  return Object.entries(counts).map(([name, value]) => ({ name, value }))
}
export function sleep(ms = 350) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Builds an inline SVG data URI so mock complaint / repair photos render
 * without any network dependency.
 */
export function mockImage(label = 'CampusFix', from = '#4f46e5', to = '#818cf8') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${from}"/>
      <stop offset="100%" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="640" height="400" fill="url(#g)"/>
  <g fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="2">
    <rect x="40" y="40" width="560" height="320" rx="16"/>
  </g>
  <text x="50%" y="48%" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="700" fill="#ffffff" text-anchor="middle">${label}</text>
  <text x="50%" y="60%" font-family="Inter, Arial, sans-serif" font-size="18" fill="rgba(255,255,255,0.85)" text-anchor="middle">CampusFix · Mock Photo</text>
</svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
