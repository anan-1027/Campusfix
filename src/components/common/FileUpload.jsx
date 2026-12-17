import { useRef, useState } from 'react'
import { ImagePlus, X, UploadCloud } from 'lucide-react'
import { classNames } from '../../utils/helpers'

/**
 * Mock photo picker. Reads the chosen file as a data URL so the UI can
 * preview it exactly like a future uploaded server URL would render.
 */
export default function FileUpload({
  label = 'Photo',
  hint,
  value,
  onChange,
  accept = 'image/*',
  id,
  compact = false,
}) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  const readFile = (file) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => onChange?.(reader.result, file)
    reader.readAsDataURL(file)
  }

  if (value) {
    return (
      <div>
        {label && <p className="mb-1.5 block text-sm font-medium text-slate-700">{label}</p>}
        <div className="relative overflow-hidden rounded-xl border border-slate-200">
          <img src={value} alt="Preview" className="h-44 w-full object-cover" />
          <button
            type="button"
            onClick={() => onChange?.(null)}
            className="absolute right-2 top-2 rounded-lg bg-white/95 p-1.5 text-slate-600 shadow-sm transition hover:bg-white hover:text-rose-600"
            aria-label="Remove image"
          >
            <X size={15} />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      {label && <p className="mb-1.5 block text-sm font-medium text-slate-700">{label}</p>}
      <button
        type="button"
        id={id}
        ref={inputRef}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          readFile(e.dataTransfer.files?.[0])
        }}
        className={classNames(
          'flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed bg-slate-50/70 text-center transition-colors',
          compact ? 'px-4 py-5' : 'px-4 py-8',
          dragging ? 'border-primary-400 bg-primary-50' : 'border-slate-300 hover:border-primary-300 hover:bg-primary-50/40',
        )}
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary-500 ring-1 ring-slate-200">
          {compact ? <ImagePlus size={18} /> : <UploadCloud size={20} />}
        </span>
        <p className="text-sm font-medium text-slate-600">
          Click to upload or drag a photo here
        </p>
        <p className="text-xs text-slate-400">PNG, JPG up to 5 MB (mock upload)</p>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => readFile(e.target.files?.[0])}
      />
      {hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}
