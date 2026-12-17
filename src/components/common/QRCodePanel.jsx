import { forwardRef, useRef } from 'react'
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react'
import { Download, Printer, RefreshCw } from 'lucide-react'
import Button from './Button'
import { generateAssetComplaintUrl, generateRoomComplaintUrl } from '../../utils/qrUtils'
import { APP_NAME } from '../../utils/constants'

/**
 * Renders a QR code. Pass assetCode for an asset QR or roomCode for a
 * classroom QR (always encoded through qrUtils - never hard-coded).
 */
const QRCodePanel = forwardRef(function QRCodePanel(
  { assetCode, roomCode, size = 200, showActions = true, regenerating, onRegenerate, compact = false },
  ref,
) {
  const canvasRef = useRef(null)
  const label = roomCode || assetCode || 'QR'
  const url = roomCode ? generateRoomComplaintUrl(roomCode) : generateAssetComplaintUrl(assetCode)

  const download = () => {
    const canvas = canvasRef.current?.querySelector('canvas')
    if (!canvas) return
    const link = document.createElement('a')
    link.download = `${label}-qr.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  const print = () => {
    const printWindow = window.open('', '_blank', 'width=480,height=640')
    if (!printWindow) return
    const svg = canvasRef.current?.querySelector('svg')?.outerHTML || ''
    printWindow.document.write(`
      <html>
        <head>
          <title>${APP_NAME} QR Â· ${label}</title>
          <style>
            body { font-family: Arial, sans-serif; display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:100vh; margin:0; }
            .card { border:1px solid #e2e8f0; border-radius:16px; padding:32px; text-align:center; }
            .code { font-size:20px; font-weight:bold; margin-top:16px; letter-spacing:1px; }
            .hint { color:#64748b; font-size:12px; margin-top:8px; max-width:260px; }
            svg { width:220px; height:220px; }
          </style>
        </head>
        <body>
          <div class="card">
            ${svg}
            <div class="code">${label}</div>
            <div class="hint">Scan to report a complaint for this asset Â· ${APP_NAME}</div>
          </div>
          <script>window.onload = () => { window.print(); }</script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  return (
    <div ref={ref} className={compact ? 'text-center' : 'rounded-xl border border-slate-200 bg-white p-5 text-center'}>
      <div ref={canvasRef} className="inline-flex rounded-lg bg-white p-3 ring-1 ring-slate-200">
        <QRCodeCanvas value={url} size={size} level="M" includeMargin={false} />
      </div>
      <p className="mt-3 font-mono text-sm font-bold text-slate-800">{label}</p>
      <p className="mx-auto mt-1 max-w-xs break-all text-[11px] leading-4 text-slate-400">{url}</p>

      {showActions && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            icon={RefreshCw}
            loading={regenerating}
            onClick={onRegenerate}
          >
            Generate QR
          </Button>
          <Button size="sm" variant="secondary" icon={Download} onClick={download}>
            Download
          </Button>
          <Button size="sm" variant="secondary" icon={Printer} onClick={print}>
            Print
          </Button>
        </div>
      )}
    </div>
  )
})

export function QRCodeSVGPreview({ assetCode, size = 160 }) {
  return <QRCodeSVG value={generateAssetComplaintUrl(assetCode)} size={size} level="M" />
}

export default QRCodePanel
