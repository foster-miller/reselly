import { ExternalLink, MapPin, Store } from 'lucide-react'

// Read-only display of an item's source: name, a safe external link and the address
export default function SourceLine({ item }) {
  if (!item.source && !item.source_url && !item.source_address) return null
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
      {item.source && (
        <span className="inline-flex min-w-0 items-center gap-1">
          <Store className="size-4 shrink-0" aria-hidden="true" />
          <span className="break-words">{item.source}</span>
        </span>
      )}
      {item.source_url && (
        <a href={item.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
          Open listing <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      )}
      {item.source_address && (
        <span className="inline-flex min-w-0 items-center gap-1">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />
          <span className="break-words">{item.source_address}</span>
        </span>
      )}
    </p>
  )
}
