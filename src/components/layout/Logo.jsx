import { Wrench } from 'lucide-react'
import { classNames } from '../../utils/helpers'
import { APP_NAME } from '../../utils/constants'

export default function Logo({ size = 'md', showText = true, light = false }) {
  const box = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9'
  const icon = size === 'sm' ? 16 : size === 'lg' ? 24 : 18
  const text = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg'

  return (
    <div className="flex items-center gap-2.5">
      <span
        className={classNames(
          'flex items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-sm shadow-primary-600/30',
          box,
        )}
      >
        <Wrench size={icon} />
      </span>
      {showText && (
        <span className="flex flex-col leading-tight">
          <span className={classNames('font-bold tracking-tight', text, light ? 'text-white' : 'text-slate-900')}>
            {APP_NAME}
          </span>
          <span className={classNames('text-[10px] font-medium uppercase tracking-wider', light ? 'text-white/60' : 'text-slate-400')}>
            Campus Maintenance
          </span>
        </span>
      )}
    </div>
  )
}
