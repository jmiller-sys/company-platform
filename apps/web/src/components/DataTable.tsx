import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'

export type Column<T> = {
  key: string
  header: string
  value: (row: T) => string | number
  render?: (row: T) => ReactNode
}

type Props<T> = {
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T) => string | number
  pageSize?: number
  searchPlaceholder?: string
}

export default function DataTable<T>({
  rows,
  columns,
  rowKey,
  pageSize = 10,
  searchPlaceholder = 'Search...',
}: Props<T>) {
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [asc, setAsc] = useState(true)
  const [page, setPage] = useState(0)

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return rows.filter((r) =>
      columns.some((c) => String(c.value(r)).toLowerCase().includes(q)),
    )
  }, [rows, columns, search])

  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === sortKey)
    if (!col) return filtered
    return [...filtered].sort((a, b) => {
      const x = col.value(a)
      const y = col.value(b)
      const result =
        typeof x === 'number' && typeof y === 'number'
          ? x - y
          : String(x).localeCompare(String(y))
      return asc ? result : -result
    })
  }, [filtered, columns, sortKey, asc])

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const current = Math.min(page, pages - 1)
  const visible = sorted.slice(current * pageSize, (current + 1) * pageSize)

  function toggleSort(key: string) {
    if (sortKey === key) {
      setAsc(!asc)
    } else {
      setSortKey(key)
      setAsc(true)
    }
  }

  return (
    <div>
      <input
        className="w-full rounded border border-slate-300 bg-white px-3 py-2"
        placeholder={searchPlaceholder}
        value={search}
        onChange={(e) => {
          setSearch(e.target.value)
          setPage(0)
        }}
      />

      <div className="mt-4 overflow-x-auto rounded-xl bg-white shadow">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50">
            <tr>
              {columns.map((c) => (
                <th key={c.key} className="px-4 py-3 font-medium">
                  <button onClick={() => toggleSort(c.key)} className="hover:underline">
                    {c.header}
                    {sortKey === c.key ? (asc ? ' ▲' : ' ▼') : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {visible.map((r) => (
              <tr key={rowKey(r)}>
                {columns.map((c) => (
                  <td key={c.key} className="px-4 py-3">
                    {c.render ? c.render(r) : c.value(r)}
                  </td>
                ))}
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td className="px-4 py-3 text-slate-500" colSpan={columns.length}>
                  Nothing found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
        <span>{sorted.length} items</span>
        <div className="flex items-center gap-2">
          <button
            disabled={current === 0}
            onClick={() => setPage(current - 1)}
            className="rounded border bg-white px-3 py-1 disabled:opacity-40"
          >
            Previous
          </button>
          <span>
            Page {current + 1} of {pages}
          </span>
          <button
            disabled={current >= pages - 1}
            onClick={() => setPage(current + 1)}
            className="rounded border bg-white px-3 py-1 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  )
}