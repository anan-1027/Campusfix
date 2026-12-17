import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react'
import { classNames } from '../../utils/helpers'

/**
 * Responsive data table.
 * - Desktop: real table with optional sortable headers
 * - Mobile: horizontally scrollable container
 */
export default function Table({
  columns = [],
  rows = [],
  rowKey = (row) => row.id,
  onRowClick,
  sortField,
  sortDirection,
  onSort,
  emptyMessage = 'No records found.',
  dense = false,
  caption,
  bare = false,
}) {
  if (!rows.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 px-6 py-12 text-center">
        <p className="text-sm text-slate-500">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div
      className={
        bare
          ? 'w-full'
          : 'overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.03]'
      }
    >
      <div className="overflow-x-auto scrollbar-thin">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="bg-slate-50">
            <tr>
              {columns.map((col) => {
                const sortable = col.sortable && onSort
                const active = sortField === col.sortKey
                return (
                  <th
                    key={col.key}
                    scope="col"
                    style={col.width ? { width: col.width } : undefined}
                    className={classNames(
                      'whitespace-nowrap px-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500',
                      dense ? 'py-2.5' : 'py-3',
                      col.align === 'right' && 'text-right',
                      col.align === 'center' && 'text-center',
                      col.className,
                    )}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => onSort(col.sortKey)}
                        className="inline-flex items-center gap-1 transition hover:text-slate-700"
                      >
                        {col.header}
                        {active ? (
                          sortDirection === 'asc' ? (
                            <ChevronUp size={13} />
                          ) : (
                            <ChevronDown size={13} />
                          )
                        ) : (
                          <ChevronsUpDown size={13} className="opacity-50" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={classNames(
                  'transition-colors',
                  onRowClick && 'cursor-pointer hover:bg-primary-50/40',
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={classNames(
                      'px-4 text-slate-600',
                      dense ? 'py-2.5' : 'py-3.5',
                      col.align === 'right' && 'text-right',
                      col.align === 'center' && 'text-center',
                      col.cellClassName,
                    )}
                  >
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
