import { useCallback, useEffect, useMemo, useState } from 'react'
import { ClipboardPlus, Calculator, ScanBarcode, Search } from 'lucide-react'
import { calculateProfit, clearHistory, deleteHistoryEntry, listHistory, lookupUpc, marketStatus, searchMarket } from '../api/market'
import { createResearch } from '../api/research'
import BarcodeScanner from '../components/BarcodeScanner'
import { CompList, ResetFilters, UsedCount, WordFilters } from '../components/CompFilters'
import { Input, MoneyInput, Select } from '../components/Field'
import HistoryChips from '../components/HistoryChips'
import { Modal } from '../components/Modal'
import SourceFields from '../components/SourceFields'
import { useToast } from '../components/Toast'
import { Badge, Button, Card, EmptyState, ErrorNotice, PageHeader, Skeleton } from '../components/ui'
import { cleanBarcode } from '../lib/barcode'
import { apiError, fieldErrors, money } from '../lib/format'
import { NO_FILTERS, applyFilters, suggestedRange } from '../lib/prices'

const CONDITIONS = [
  ['new', 'New'],
  ['like_new', 'Like new'],
  ['used', 'Used'],
  ['for_parts', 'For parts'],
]
const SOURCE_EMPTY = { source: '', source_url: '', source_address: '' }

function useFormState(initial) {
  const [values, setValues] = useState(initial)
  const onChange = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }))
  return [values, onChange]
}

function StatLine({ title, section }) {
  if (!section) return <p className="text-sm text-muted">{title}: unavailable right now</p>
  const { stats } = section
  if (!stats.count) return <p className="text-sm text-muted">{title}: no listings used</p>
  return (
    <p className="text-sm text-muted">
      <span className="font-semibold text-ink">{title}</span> · median {money(stats.median)} · average {money(stats.average)} · {money(stats.min)} to {money(stats.max)}
    </p>
  )
}

// One profit result card: profit each, ROI and the whole lot
function ProfitOutcome({ title, hint, outcome, quantity, showFees = false }) {
  const each = Number(outcome.estimated_profit)
  const tone = each >= 0 ? 'text-profit' : 'text-loss'
  return (
    <div className="rounded-2xl bg-surface-2 p-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="text-xs text-muted">{hint}</p>
      {showFees && <p className="mt-1 text-sm text-muted">Fees: {money(outcome.fees)} each</p>}
      <p className="mt-1 text-lg font-bold">
        Profit each: <span className={tone}>{money(each)}</span>
        {outcome.roi_percent && <span className="text-sm font-normal text-muted"> · ROI {outcome.roi_percent}%</span>}
      </p>
      {quantity > 1 && (
        <p className="mt-1 text-sm">
          All {quantity}: <span className={`font-semibold ${tone}`}>{money(each * quantity)}</span>
        </p>
      )}
    </div>
  )
}

// Profit drawer: per-unit economics for the suggested resale price, then the whole lot
function ProfitSheet({ open, onClose, resale, setResale, purchase, setPurchase, shipping, setShipping, quantity, setQuantity, onSave }) {
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const calculate = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const base = { purchase_price: purchase, expected_resale_price: resale, shipping: shipping || 0 }
      // Same numbers twice: with the usual marketplace fee, and with no fee (local pickup, e.g. Facebook Marketplace)
      const [withFees, noFees] = await Promise.all([calculateProfit(base), calculateProfit({ ...base, fee_rate: 0 })])
      setResult({ withFees, noFees })
    } catch (err) {
      setResult(null)
      setError(apiError(err, 'Could not calculate profit'))
    } finally {
      setLoading(false)
    }
  }

  const qty = Number(quantity) || 1
  return (
    <Modal open={open} onClose={onClose} title="Estimate profit">
      <form onSubmit={calculate} className="grid gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <MoneyInput label="Resale price (each)" required value={resale} onChange={(e) => setResale(e.target.value)} />
          <MoneyInput label="Purchase price (each)" required value={purchase} onChange={(e) => setPurchase(e.target.value)} />
          <MoneyInput label="Shipping (each)" value={shipping} onChange={(e) => setShipping(e.target.value)} />
          <Input label="Quantity" type="number" inputMode="numeric" min="1" max="10000" step="1" required value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </div>
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <Button type="submit" loading={loading}>
          Calculate
        </Button>
      </form>
      {result && (
        <div className="mt-4 grid gap-3" aria-live="polite">
          <ProfitOutcome
            title="Without marketplace fees"
            hint="Local pickup, cash or no-fee sites such as Facebook Marketplace"
            outcome={result.noFees}
            quantity={qty}
          />
          <ProfitOutcome
            title="With marketplace fees"
            hint={`Fees about ${(Number(result.withFees.fee_rate) * 100).toFixed(2)}% of the sale price, like eBay`}
            outcome={result.withFees}
            quantity={qty}
            showFees
          />
        </div>
      )}
      <Button variant="secondary" className="mt-4 w-full" onClick={onSave}>
        Save to research
      </Button>
    </Modal>
  )
}

// Save the searched product to Research with everything the Research page asks for
function SaveSheet({ open, onClose, initial, onSaved }) {
  const [values, onChange] = useFormState(initial)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError('')
    try {
      await createResearch({ ...values, quantity: Number(values.quantity) })
      onSaved()
    } catch (err) {
      const fields = fieldErrors(err)
      setErrors(fields)
      if (!Object.keys(fields).length) setFormError(apiError(err, 'Could not save'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Save to research">
      <form onSubmit={submit} className="grid gap-4">
        <Input label="Product name" required maxLength={200} value={values.product_name} onChange={onChange('product_name')} error={errors.product_name} />
        <Input label="Details (optional)" maxLength={200} placeholder="Edition, model, color, size" value={values.details} onChange={onChange('details')} error={errors.details} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Category" required maxLength={100} value={values.category} onChange={onChange('category')} error={errors.category} />
          <Select label="Condition" value={values.condition} onChange={onChange('condition')} error={errors.condition}>
            {CONDITIONS.map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </Select>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input label="Quantity" type="number" inputMode="numeric" min="1" max="10000" step="1" required value={values.quantity} onChange={onChange('quantity')} error={errors.quantity} />
          <MoneyInput label="Buy price (each)" required value={values.target_purchase_price} onChange={onChange('target_purchase_price')} error={errors.target_purchase_price} />
          <MoneyInput label="Resale price (each)" required value={values.expected_resale_price} onChange={onChange('expected_resale_price')} error={errors.expected_resale_price} />
        </div>
        <SourceFields values={values} onChange={onChange} errors={errors} />
        {formError && <ErrorNotice>{formError}</ErrorNotice>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Save research
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default function Market({ onSaved }) {
  const toast = useToast()
  const [name, setName] = useState('')
  const [details, setDetails] = useState('')
  const [barcode, setBarcode] = useState('')
  const [searched, setSearched] = useState({ name: '', details: '' })
  const [raw, setRaw] = useState(null)
  const [filters, setFilters] = useState(NO_FILTERS)
  const [tab, setTab] = useState('sold')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sample, setSample] = useState(false)
  const [history, setHistory] = useState([])
  const [scanning, setScanning] = useState(false)
  const [profitOpen, setProfitOpen] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)
  const [saveKey, setSaveKey] = useState(0) // remounts the sheet so each open starts from fresh values
  const [purchase, setPurchase] = useState('')
  const [shipping, setShipping] = useState('0')
  const [quantity, setQuantity] = useState(1)
  const [resale, setResale] = useState('')

  const refreshHistory = useCallback(() => listHistory().then(setHistory).catch(() => {}), [])

  useEffect(() => {
    refreshHistory()
    marketStatus().then((s) => setSample(Boolean(s?.mock))).catch(() => {})
  }, [refreshHistory])

  const result = useMemo(() => applyFilters(raw, filters), [raw, filters])
  const range = suggestedRange(result)

  const runSearch = async (productName, productDetails = '') => {
    const query = [productName, productDetails].filter(Boolean).join(' ')
    if (!query) return
    setError('')
    setLoading(true)
    try {
      const data = await searchMarket(query)
      setRaw(data)
      setFilters(NO_FILTERS)
      setSearched({ name: productName, details: productDetails })
      setResale('')
      refreshHistory()
    } catch (err) {
      setRaw(null)
      setError(apiError(err, 'Search failed. Try again.'))
    } finally {
      setLoading(false)
    }
  }

  const runBarcode = async (code) => {
    setError('')
    setLoading(true)
    try {
      const product = await lookupUpc(code)
      setName(product.title)
      setDetails('')
      setBarcode(code)
      await runSearch(product.title)
    } catch (err) {
      setLoading(false)
      setError(apiError(err, 'Barcode lookup failed. Try again.'))
    }
  }

  const onSearch = (e) => {
    e.preventDefault()
    runSearch(name.trim(), details.trim())
  }

  const onLookup = (e) => {
    e.preventDefault()
    const code = cleanBarcode(barcode)
    if (!code) return setError('Enter an 8 to 14 digit barcode.')
    runBarcode(code)
  }

  const onDetected = useCallback((code) => {
    setScanning(false)
    runBarcode(code)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pickHistory = (entry) => {
    if (entry.kind === 'upc') {
      setBarcode(entry.query)
      runBarcode(entry.query)
    } else {
      setName(entry.query)
      setDetails('')
      runSearch(entry.query)
    }
  }

  const removeHistory = async (entry) => {
    await deleteHistoryEntry(entry.id).catch(() => {})
    refreshHistory()
  }

  const clearAll = async () => {
    await clearHistory().catch(() => {})
    setHistory([])
  }

  const suggestedResale = range ? String(range.median) : ''
  const openProfit = () => {
    if (!resale && suggestedResale) setResale(suggestedResale)
    setProfitOpen(true)
  }
  const openSave = () => {
    setProfitOpen(false)
    setSaveKey((k) => k + 1)
    setSaveOpen(true)
  }

  const saveInitial = useMemo(
    () => ({
      product_name: searched.name,
      details: searched.details,
      category: '',
      condition: 'used',
      quantity,
      target_purchase_price: purchase,
      expected_resale_price: resale || suggestedResale,
      ...SOURCE_EMPTY,
    }),
    [searched, quantity, purchase, resale, suggestedResale]
  )

  const section = tab === 'sold' ? result?.sold : result?.active

  return (
    <>
      <PageHeader title="Market" subtitle="Compare what an item sold for with what is listed now." actions={sample ? <Badge tone="warning">Sample data, not live prices</Badge> : <Badge tone="success">Live prices</Badge>} />

      <Card className="mb-4">
        <form onSubmit={onSearch} className="grid gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Search a product" required maxLength={150} placeholder="e.g. Nintendo Switch" value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="Details (optional)" maxLength={100} placeholder="Edition, model, color, size" value={details} onChange={(e) => setDetails(e.target.value)} />
          </div>
          <Button type="submit" loading={loading} className="sm:w-fit">
            <Search className="size-4" aria-hidden="true" />
            Search
          </Button>
        </form>
        <form onSubmit={onLookup} className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-[1fr_auto_auto] sm:items-end">
          <Input label="Barcode (UPC)" inputMode="numeric" autoComplete="off" placeholder="8 to 14 digits" value={barcode} onChange={(e) => setBarcode(e.target.value)} />
          <Button type="submit" variant="secondary" disabled={loading}>
            Look up
          </Button>
          <Button variant="secondary" onClick={() => setScanning(true)} disabled={loading}>
            <ScanBarcode className="size-4" aria-hidden="true" />
            Scan with camera
          </Button>
        </form>
      </Card>

      <div className="mb-4">
        <HistoryChips entries={history} onPick={pickHistory} onRemove={removeHistory} onClear={clearAll} />
      </div>

      {error && (
        <div className="mb-4">
          <ErrorNotice>{error}</ErrorNotice>
        </div>
      )}

      {loading && (
        <div role="status" aria-label="Loading prices" className="space-y-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-40" />
        </div>
      )}

      {!loading && !raw && !error && (
        <EmptyState icon={Search} title="Search to see prices">
          Type a product, or scan its barcode, to see recent sold prices and current listings.
        </EmptyState>
      )}

      {!loading && result && (
        <div className="space-y-4">
          <Card aria-labelledby="range-heading" className="bg-primary-soft text-on-primary-soft">
            <h2 id="range-heading" className="text-sm font-semibold">Suggested listing range (each)</h2>
            {range ? (
              <>
                <p className="mt-1 text-2xl font-bold">{range.low === range.high ? money(range.low) : `${money(range.low)} – ${money(range.high)}`}</p>
                <p className="mt-1 text-sm">
                  {range.basedOn === 'sold'
                    ? `Middle half of ${range.count} recent sales, median ${money(range.median)}`
                    : `No recent sales. Middle half of ${range.count} current listings (asking prices run higher), median ${money(range.median)}`}
                </p>
              </>
            ) : (
              <p className="mt-1">No price data for these filters. Loosen them or try a simpler name.</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={openProfit}>
                <Calculator className="size-4" aria-hidden="true" />
                Estimate profit
              </Button>
              <Button variant="secondary" onClick={openSave}>
                <ClipboardPlus className="size-4" aria-hidden="true" />
                Save to research
              </Button>
            </div>
          </Card>

          <Card>
            <div role="group" aria-label="Listings to show" className="mb-3 flex gap-2">
              {[
                ['sold', 'Sold', result.sold],
                ['active', 'Active', result.active],
              ].map(([key, label, sec]) => (
                <Button key={key} variant={tab === key ? 'primary' : 'secondary'} aria-pressed={tab === key} onClick={() => setTab(key)}>
                  {label}
                  {sec ? ` (${sec.total})` : ''}
                </Button>
              ))}
            </div>
            <StatLine title={tab === 'sold' ? 'Sold' : 'Active'} section={section} />
            <UsedCount section={section} />
            <div className="mt-3">
              {section ? <CompList title={tab === 'sold' ? 'Sold listings' : 'Active listings'} section={section} filters={filters} onChange={setFilters} /> : <p className="text-sm text-muted">This source is unavailable right now.</p>}
            </div>
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold">Fine-tune the comparables</h2>
            <div className="space-y-3">
              <WordFilters filters={filters} onChange={setFilters} />
              <ResetFilters filters={filters} onChange={setFilters} />
            </div>
          </Card>
        </div>
      )}

      <BarcodeScanner open={scanning} onClose={() => setScanning(false)} onDetected={onDetected} />
      <ProfitSheet
        open={profitOpen}
        onClose={() => setProfitOpen(false)}
        resale={resale}
        setResale={setResale}
        purchase={purchase}
        setPurchase={setPurchase}
        shipping={shipping}
        setShipping={setShipping}
        quantity={quantity}
        setQuantity={setQuantity}
        onSave={openSave}
      />
      <SaveSheet
        key={saveKey}
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        initial={saveInitial}
        onSaved={() => {
          setSaveOpen(false)
          toast.success('Saved to Research')
          onSaved?.()
        }}
      />
    </>
  )
}
