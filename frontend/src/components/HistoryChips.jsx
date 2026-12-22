import { ScanBarcode, Search, X } from 'lucide-react'
import { Button } from './ui'

const label = (entry) => (entry.kind === 'upc' ? entry.title || entry.query : entry.query)

// Recent searches and scans: tap to run again, X to remove one, "Clear all" to remove everything
export default function HistoryChips({ entries, onPick, onRemove, onClear }) {
  if (!entries.length) return null
  return (
    <section aria-labelledby="recent-heading">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 id="recent-heading" className="text-sm font-semibold text-muted">
          Recent
        </h2>
        <Button variant="ghost" className="min-h-11 text-sm" onClick={onClear}>
          Clear all
        </Button>
      </div>
      <ul className="flex flex-wrap gap-2">
        {entries.map((entry) => {
          const Icon = entry.kind === 'upc' ? ScanBarcode : Search
          return (
            <li key={entry.id} className="flex items-center rounded-full border border-line bg-surface">
              <button
                type="button"
                onClick={() => onPick(entry)}
                className="flex min-h-11 max-w-60 items-center gap-1.5 rounded-l-full pl-3 pr-2 text-sm hover:bg-surface-2"
                aria-label={`Search again: ${label(entry)}`}
              >
                <Icon className="size-4 shrink-0 text-muted" aria-hidden="true" />
                <span className="truncate">{label(entry)}</span>
              </button>
              <button
                type="button"
                onClick={() => onRemove(entry)}
                aria-label={`Remove ${label(entry)} from recent`}
                className="flex size-11 items-center justify-center rounded-r-full text-muted hover:bg-surface-2"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
