import { money } from '../lib/format'
import { NO_FILTERS, hasFilters } from '../lib/prices'
import { Button } from './ui'
import { Input } from './Field'

// "Must include" / "Exclude" word boxes (comma separated). `filters` is {excluded, must, not}.
const isWebUrl = (url) => typeof url === 'string' && /^https?:\/\//i.test(url)

export function WordFilters({ filters, onChange }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Input label="Must include words" placeholder="e.g. oled, 64gb" hint="Comma separated" value={filters.must} onChange={(e) => onChange({ ...filters, must: e.target.value })} />
      <Input label="Exclude words" placeholder="e.g. parts, broken, lite" hint="Comma separated" value={filters.not} onChange={(e) => onChange({ ...filters, not: e.target.value })} />
    </div>
  )
}

// One section's summary line: how many listings are used out of how many were found
export function UsedCount({ section }) {
  if (!section || !section.total) return null
  const used = section.stats.count
  return (
    <p className="text-sm text-muted">
      Using <span className="font-semibold text-ink">{used}</span> of {section.total} listings
    </p>
  )
}

// Listings with a checkbox each; untick one to leave it out of the numbers.
export function CompList({ title, section, filters, onChange, limit }) {
  const rows = section?.listings ?? []
  if (!rows.length) return null
  const toggle = (index) =>
    onChange({
      ...filters,
      excluded: filters.excluded.includes(index) ? filters.excluded.filter((i) => i !== index) : [...filters.excluded, index],
    })
  return (
    <div>
      <h3 className="mb-1 text-sm font-semibold">{title}</h3>
      <ul className={`divide-y divide-line text-sm ${limit ? '' : 'max-h-72 overflow-y-auto'}`}>
        {(limit ? rows.slice(0, limit) : rows).map((l) => (
          <li key={l.index} className={`flex items-center gap-1 ${l.kept ? '' : 'opacity-60'}`}>
            <label className="flex min-h-11 shrink-0 cursor-pointer items-center px-1">
              <input
                type="checkbox"
                className="size-5 accent-primary"
                checked={!filters.excluded.includes(l.index)}
                onChange={() => toggle(l.index)}
                aria-label={`Use this listing: ${l.title}`}
              />
            </label>
            {isWebUrl(l.url) ? (
              <a href={l.url} target="_blank" rel="noopener noreferrer" className={`min-w-0 flex-1 truncate text-primary hover:underline ${l.kept ? '' : 'line-through'}`}>
                {l.title}
              </a>
            ) : (
              <span className={`min-w-0 flex-1 truncate ${l.kept ? '' : 'line-through'}`}>{l.title}</span>
            )}
            <span className="shrink-0 py-2 font-medium">
              {money(l.price)}
              {l.sold_date ? <span className="text-muted"> · {l.sold_date}</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ResetFilters({ filters, onChange }) {
  if (!hasFilters(filters)) return null
  return (
    <Button variant="ghost" onClick={() => onChange(NO_FILTERS)}>
      Reset filters
    </Button>
  )
}
