// QR code helpers. The URL format is defined in exactly one place so that
// moving to a production domain later only requires changing the base.

const configured = (import.meta.env.VITE_APP_URL || '').trim()
const APP_URL = configured.startsWith('http')
  ? configured.replace(/\/$/, '')
  : window.location.origin

/**
 * Builds the complaint URL encoded inside an asset QR code.
 * e.g. http://localhost:5173/complaints/new?asset=PROJ-C204-001
 */
export function generateAssetComplaintUrl(assetCode) {
  return `${APP_URL}/complaints/new?asset=${encodeURIComponent(assetCode)}`
}

/**
 * Builds the complaint URL encoded inside a classroom (room) QR code.
 * e.g. http://localhost:5173/complaints/new?room=CC-101
 */
export function generateRoomComplaintUrl(roomNumber) {
  return `${APP_URL}/complaints/new?room=${encodeURIComponent(roomNumber)}`
}

/**
 * Extracts a classroom number from a scanned string. Accepts a full CampusFix
 * room URL (?room=CC-101) or a bare class number such as CC-101.
 */
export function parseRoomCode(input) {
  if (!input) return ''
  const raw = String(input).trim()
  try {
    const url = new URL(raw)
    const fromQuery = url.searchParams.get('room')
    if (fromQuery) return fromQuery
  } catch {
    // not a URL – treat as a plain class number
  }
  return raw
}

/**
 * Extracts an asset code from a scanned string. Accepts either a bare code
 * or a full CampusFix complaint URL.
 */
export function parseAssetCode(input) {
  if (!input) return ''
  const raw = String(input).trim()
  try {
    const url = new URL(raw)
    const fromQuery = url.searchParams.get('asset')
    if (fromQuery) return fromQuery
  } catch {
    // not a URL – treat as a plain asset code
  }
  return raw
}
