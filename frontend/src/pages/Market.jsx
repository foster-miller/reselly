import { useState } from 'react'
import { calculateProfit, lookupUpc, searchMarket } from '../api/market'
import { createResearch } from '../api/research'

const input = 'rounded-xl border border-line bg-surface text-ink min-h-11 px-3 py-2'
const money = (n) => (n == null ? '—' : `$${Number(n).toFixed(2)}`)

function Stats({ title, section }) {
  if (!section) return <p className="text-sm text-muted">{title}: unavailable</p>
  const { stats } = section
  return (
    <div>
      <h3 className="font-semibold">{title} ({stats.count})</h3>
      <p className="text-sm text-muted">
        avg {money(stats.average)} · median {money(stats.median)} · low {money(stats.min)} · high {money(stats.max)}
      </p>
    </div>
  )
}

function Listings({ items }) {
  return (
    <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto text-sm">
      {items.map((l, i) => (
        <li key={i} className="flex justify-between gap-2 border-b border-line py-1">
          <a href={l.url} target="_blank" rel="noreferrer" className="truncate text-primary hover:underline">{l.title}</a>
          <span className="shrink-0 font-medium">{money(l.price)}{l.sold_date ? ` · ${l.sold_date}` : ''}</span>
        </li>
      ))}
    </ul>
  )
}

export default function Market({ onSaved }) {
  const [query, setQuery] = useState('')
  const [upc, setUpc] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [purchase, setPurchase] = useState('')
  const [shipping, setShipping] = useState('0')
  const [profit, setProfit] = useState(null)
  const [msg, setMsg] = useState('')

  const fail = (err, fallback) =>
    setError(err.response?.data?.detail
      ? JSON.stringify(err.response.data.detail)
      : Object.values(err.response?.data || {}).flat().join(' ') || fallback)

  const search = async (e) => {
    e.preventDefault()
    setError(''); setMsg(''); setProfit(null)
    try {
      setResult(await searchMarket(query))
    } catch (err) {
      setResult(null)
      fail(err, 'Search failed')
    }
  }

  const scan = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const product = await lookupUpc(upc)
      setQuery(product.title)
    } catch (err) {
      fail(err, 'Barcode lookup failed')
    }
  }

  // Expected resale price = the average sold price (what items really sell for)
  const expected = result?.sold?.stats?.average ?? null

  const estimate = async () => {
    setError('')
    try {
      setProfit(await calculateProfit({ purchase_price: purchase, expected_resale_price: expected, shipping }))
    } catch (err) {
      fail(err, 'Could not calculate profit')
    }
  }

  const save = async () => {
    setError('')
    try {
      await createResearch({
        product_name: result.query,
        category: 'Uncategorized',
        condition: 'used',
        target_purchase_price: purchase,
        expected_resale_price: expected,
      })
      setMsg('Saved to your research')
      onSaved?.()
    } catch (err) {
      fail(err, 'Could not save research')
    }
  }

  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">Market Research</h2>
      <div className="mb-4 grid grid-cols-1 gap-3 rounded-2xl bg-surface p-4 shadow-card sm:grid-cols-2">
        <form onSubmit={search} className="flex gap-2">
          <input required placeholder="Search a product" aria-label="Search a product" value={query} onChange={(e) => setQuery(e.target.value)} className={`${input} min-w-0 flex-1`} />
          <button className="rounded-xl bg-primary min-h-11 px-4 py-2 font-semibold text-on-primary hover:bg-primary-hover">Search</button>
        </form>
        <form onSubmit={scan} className="flex gap-2">
          <input required placeholder="Or enter a barcode (UPC)" aria-label="Or enter a barcode (UPC)" value={upc} onChange={(e) => setUpc(e.target.value)} className={`${input} min-w-0 flex-1`} />
          <button className="rounded-xl border border-line bg-surface text-ink min-h-11 px-4 py-2 hover:bg-surface-2">Look up</button>
        </form>
      </div>
      {error && <p className="mb-3 text-sm text-loss">{error}</p>}

      {result && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-surface p-4 shadow-card">
              <Stats title="Sold (completed)" section={result.sold} />
              {result.sold && <Listings items={result.sold.listings} />}
            </div>
            <div className="rounded-2xl bg-surface p-4 shadow-card">
              <Stats title="Active listings" section={result.active} />
              {result.active && <Listings items={result.active.listings} />}
            </div>
          </div>

          {expected != null && (
            <div className="rounded-2xl bg-surface p-4 shadow-card">
              <h3 className="mb-2 font-semibold">Worth buying? (expected resale {money(expected)}, average sold price)</h3>
              <div className="flex flex-wrap items-center gap-2">
                <input type="number" step="0.01" min="0" placeholder="Purchase price" aria-label="Purchase price" value={purchase} onChange={(e) => setPurchase(e.target.value)} className={input} />
                <input type="number" step="0.01" min="0" placeholder="Shipping" aria-label="Shipping" value={shipping} onChange={(e) => setShipping(e.target.value)} className={input} />
                <button onClick={estimate} disabled={!purchase} className="rounded-xl bg-primary min-h-11 px-4 py-2 font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50">Estimate profit</button>
                <button onClick={save} disabled={!purchase} className="rounded-xl border border-line bg-surface text-ink min-h-11 px-4 py-2 hover:bg-surface-2 disabled:opacity-50">Save research</button>
              </div>
              {profit && (
                <p className="mt-3 text-sm">
                  Fees {money(profit.fees)} · Profit{' '}
                  <strong className={Number(profit.estimated_profit) >= 0 ? 'text-profit' : 'text-loss'}>{money(profit.estimated_profit)}</strong>
                  {profit.roi_percent && ` · ROI ${profit.roi_percent}%`}
                </p>
              )}
              {msg && <p className="mt-2 text-sm text-primary">{msg}</p>}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
