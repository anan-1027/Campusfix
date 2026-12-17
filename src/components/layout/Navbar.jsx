import { useEffect, useState } from 'react'
import { Menu, Search } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import NotificationDropdown from './NotificationDropdown'
import ProfileMenu from './ProfileMenu'
import { NAV_ITEMS } from '../../utils/navigation'
import { useAuth } from '../../hooks/useAuth'
import SearchInput from '../common/SearchInput'

function resolveTitle(pathname, role) {
  const items = NAV_ITEMS[role] || []
  const match = [...items]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
  if (match) return match.label
  if (pathname.includes('/new')) return 'New Complaint'
  if (/\/complaints\/[^/]+$/.test(pathname)) return 'Complaint Details'
  if (pathname.includes('/scan-qr')) return 'Scan QR Code'
  if (pathname.includes('/qr')) return 'QR Generation'
  if (pathname.includes('/assets/')) return 'Asset Details'
  if (pathname === '/profile') return 'My Profile'
  return 'Dashboard'
}

export default function Navbar({ onMenuClick }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    setSearchOpen(false)
    setQuery('')
  }, [pathname])

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        onClick={onMenuClick}
        className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 lg:hidden"
        aria-label="Open navigation"
      >
        <Menu size={20} />
      </button>

      <div className="min-w-0 flex-1">
        <h2 className="truncate text-base font-semibold text-slate-900 sm:text-lg">
          {resolveTitle(pathname, user?.role)}
        </h2>
        <p className="hidden text-xs text-slate-400 sm:block">CampusFix · University Maintenance Portal</p>
      </div>

      <div className="hidden md:block">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search complaints, assets…"
          className="w-64"
        />
      </div>

      <button
        type="button"
        onClick={() => setSearchOpen((v) => !v)}
        className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 md:hidden"
        aria-label="Toggle search"
      >
        <Search size={18} />
      </button>

      <NotificationDropdown role={user?.role} />
      <ProfileMenu user={user} />

      {searchOpen && (
        <div className="absolute inset-x-0 top-16 border-b border-slate-200 bg-white px-4 py-3 shadow-md md:hidden">
          <SearchInput
            autoFocus
            value={query}
            onChange={setQuery}
            placeholder="Search complaints, assets…"
          />
        </div>
      )}
    </header>
  )
}
