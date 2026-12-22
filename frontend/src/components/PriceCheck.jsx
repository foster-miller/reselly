import { useEffect, useMemo, useState } from 'react'
import { marketStatus, searchMarket } from '../api/market'
import { apiError, money } from '../lib/format'
import { NO_FILTERS, applyFilters, lotProfit, suggestedRange } from '../lib/prices'
import { Badge, ErrorNotice, Skeleton } from './ui'
import { Modal } from './Modal'
import { CompList, ResetFilters, UsedCount, WordFilters } from './CompFilters'

function Range({ title, section }) {
  if (!section) return <p className="text-sm text-muted">{title}: unavailable right now</p>
  const { stats } = section
  if (!stats.count) return <p className="text-sm text-muted">{title}: no matches found</p>
  return (
    <div className="rounded-xl bg-surface-2 p-3">
      <p className="text-sm font-semibold">
        {title} <span className="font-normal text-muted">({stats.count})</span>
      </p>
      <p className="mt-1 text-sm text-muted">
        {money(stats.min)} – {money(stats.max)} overall · median <span className="font-semibold text-ink">{money(stats.median)}</span>
      </p>
    </div>
  )
}

// "What should I list this for?": recent sold prices and current listings for the same product.
// Opens from Inventory and Research; one market search per open (cached server-side).
export default function PriceCheck({ open, onClose, name, details = '', unitCost, quantity = 1 }) {
  const query = [name, details].filter(Boolean).join(' ')
  const [filters, setFilters] = useState(NO_FILTERS)
  const [state, setState] = useState({ loading: false, result: null, error: '', sample: false })

  useEffect(() => {
    if (!open || !query) return undefined
    let cancelled = false
    setFilters(NO_FILTERS)
    setState({ loading: true, result: null, error: '', sample: false })
    Promise.all([searchMarket(query), marketStatus().catch(() => null)])
      .then(([result, status]) => !cancelled && setState({ loading: false, result, error: '', sample: Boolean(status?.mock) }))
      .catch((err) => !cancelled && setState({ loading: false, result: null, error: apiError(err, 'Price check failed'), sample: false }))
    return () => {
      cancelled = true
    }
  }, [open, query])

  const filtered = useMemo(() => applyFilters(state.result, filters), [state.result, filters])
  const range = suggestedRange(filtered)
  const cost = Number(unitCost)
  const showProfit = unitCost !== undefined && unitCost !== null && unitCost !== '' && !Number.isNaN(cost)

  return (
    <Modal open={open} onClose={onClose} title="Price check">
      <p className="mb-4 text-muted">
        What <strong className="text-ink">{query}</strong> sold for recently and what it is listed for now.
      </p>
      {state.loading && (
        <div role="status" aria-label="Loading prices" className="space-y-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      )}
      {state.error && <ErrorNotice>{state.error}</ErrorNotice>}
      {state.result && (
        <div className="space-y-4">
          {state.sample && <Badge tone="warning">Sample data, not live prices</Badge>}
          {range ? (
            <div className="rounded-2xl bg-primary-soft p-4 text-on-primary-soft">
              <p className="text-sm font-semibold">Suggested listing range (each)</p>
              <p className="mt-1 text-2xl font-bold">
                {range.low === range.high ? money(range.low) : `${money(range.low)} – ${money(range.high)}`}
              </p>
              <p className="mt-1 text-sm">
                {range.basedOn === 'sold'
                  ? `Middle half of ${range.count} recent sales, median ${money(range.median)}`
                  : `No recent sales found. Middle half of ${range.count} current listings (asking prices run higher), median ${money(range.median)}`}
              </p>
              {showProfit && (
                <p className="mt-2 text-sm">
                  Profit before fees on {quantity > 1 ? `all ${quantity}` : 'this item'}: {money(lotProfit(range.low, cost, quantity))}
                  {range.low !== range.high && ` to ${money(lotProfit(range.high, cost, quantity))}`}
                </p>
              )}
            </div>
          ) : (
            <p className="text-muted">No price data found. Try a simpler name, or loosen the filters below.</p>
          )}
          <Range title="Sold recently" section={filtered.sold} />
          <Range title="Listed now" section={filtered.active} />
          <div className="space-y-3 rounded-xl border border-line p-3">
            <h3 className="text-sm font-semibold">Fine-tune the comparables</h3>
            <WordFilters filters={filters} onChange={setFilters} />
            <UsedCount section={filtered.sold} />
            <UsedCount section={filtered.active} />
            <ResetFilters filters={filters} onChange={setFilters} />
          </div>
          <CompList title="Recent sales" section={filtered.sold} filters={filters} onChange={setFilters} />
          <CompList title="Current listings" section={filtered.active} filters={filters} onChange={setFilters} />
        </div>
      )}
    </Modal>
  )
}
