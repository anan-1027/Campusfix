import { useEffect, useState } from 'react'

/** Shows a tooltip on hover/focus using pure CSS positioning. */
export default function Tooltip({ label, children, side = 'top' }) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (!show) return undefined
    const t = setTimeout(() => setShow(false), 2500)
    return () => clearTimeout(t)
  }, [show])

  const position =
    side === 'bottom'
      ? 'top-full mt-1.5'
      : side === 'left'
        ? 'right-full mr-1.5'
        : side === 'right'
          ? 'left-full ml-1.5'
          : 'bottom-full mb-1.5'

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
      onFocus={() => setShow(true)}
      onBlur={() => setShow(false)}
    >
      {children}
      {show && (
        <span
          role="tooltip"
          className={`pointer-events-none absolute ${position} z-50 whitespace-nowrap rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white shadow-lg`}
        >
          {label}
        </span>
      )}
    </span>
  )
}
