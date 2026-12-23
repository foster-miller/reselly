import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BadgeDollarSign, Package, Plus, Search, Tag } from 'lucide-react'
import { createInventoryItem, deleteInventoryItem, listInventory, markSold, updateInventoryItem } from '../api/inventory'
import { ConfirmDialog, Modal } from '../components/Modal'
import { Input, MoneyInput, Select } from '../components/Field'
import { ListingsPanel } from '../components/Listings'
import PriceCheck from '../components/PriceCheck'
import SourceFields from '../components/SourceFields'
import SourceLine from '../components/SourceLine'
import { useToast } from '../components/Toast'
import { Badge, Button, Card, EmptyState, ErrorNotice, PageHeader, Skeleton } from '../components/ui'
import { apiError, dateShort, fieldErrors, money } from '../lib/format'
import { listingProfit } from '../lib/fees'
import { lotProfit, todayISO } from '../lib/prices'

const FILTERS = [
  ['', 'All'],
  ['available', 'Available'],
  ['sold', 'Sold'],
]

const SORTS = [
  ['-date_purchased', 'Newest purchase'],
  ['date_purchased', 'Oldest purchase'],
  ['product_name', 'Name A to Z'],
  ['-purchase_price', 'Highest cost'],
]

function useFormState(initial) {
  const [values, setValues] = useState(initial)
  const onChange = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }))
  return [values, onChange]
}

function ItemForm({ item, onSaved, onCancel }) {
  const [values, onChange] = useFormState({
    product_name: item?.product_name ?? '',
    details: item?.details ?? '',
    category: item?.category ?? '',
    quantity: item?.quantity ?? 1,
    purchase_price: item?.purchase_price ?? '',
    date_purchased: item?.date_purchased ?? todayISO(),
    status: item?.status ?? 'available',
    sale_price: item?.sale_price ?? '',
    source: item?.source ?? '',
    source_url: item?.source_url ?? '',
    source_address: item?.source_address ?? '',
  })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError('')
    const body = { ...values, quantity: Number(values.quantity), sale_price: values.status === 'sold' ? values.sale_price : null }
    try {
      if (item) await updateInventoryItem(item.id, body)
      else await createInventoryItem(body)
      onSaved(Boolean(item))
    } catch (err) {
      const fields = fieldErrors(err)
      setErrors(fields)
      if (!Object.keys(fields).length) setFormError(apiError(err, 'Could not save'))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <Input label="Product name" required maxLength={200} value={values.product_name} onChange={onChange('product_name')} error={errors.product_name} />
      <Input label="Details (optional)" maxLength={200} placeholder="Edition, model, color, size" value={values.details} onChange={onChange('details')} error={errors.details} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input label="Category" required maxLength={100} value={values.category} onChange={onChange('category')} error={errors.category} />
        <Input label="Date purchased" type="date" required value={values.date_purchased} onChange={onChange('date_purchased')} error={errors.date_purchased} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input label="Quantity" type="number" inputMode="numeric" min="1" max="10000" step="1" required value={values.quantity} onChange={onChange('quantity')} error={errors.quantity} />
        <MoneyInput label="Purchase price (each)" required value={values.purchase_price} onChange={onChange('purchase_price')} error={errors.purchase_price} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select label="Status" value={values.status} onChange={onChange('status')} error={errors.status}>
          <option value="available">Available</option>
          <option value="sold">Sold</option>
        </Select>
        {values.status === 'sold' && (
          <MoneyInput label="Sale price (each)" required value={values.sale_price} onChange={onChange('sale_price')} error={errors.sale_price} />
        )}
      </div>
      <SourceFields values={values} onChange={onChange} errors={errors} />
      {formError && <ErrorNotice>{formError}</ErrorNotice>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" loading={saving}>{item ? 'Save changes' : 'Add item'}</Button>
      </div>
    </form>
  )
}

function SoldForm({ item, onSold, onCancel }) {
  const [price, setPrice] = useState('')
  const [soldOn, setSoldOn] = useState('')
  const [chosen, setChosen] = useState(null) // the listing the sale price came from
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const listings = item.listings ?? []
  const profit = price === '' ? null : lotProfit(price, item.purchase_price, item.quantity)
  const afterFees = chosen && price !== '' ? listingProfit({ price, feePercent: chosen.fee_percent, shipping: chosen.shipping }, item.purchase_price, item.quantity).lot : null

  // Picking a listing fills in its price and site; you can still type any price afterwards
  const useListing = (e) => {
    const listing = listings.find((l) => String(l.id) === e.target.value) ?? null
    setChosen(listing)
    if (listing) {
      setPrice(listing.price)
      setSoldOn(listing.site)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await markSold(item.id, price, soldOn)
      onSold()
    } catch (err) {
      setError(fieldErrors(err).sale_price || apiError(err, 'Could not mark as sold'))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <p className="text-muted">
        You paid {money(item.purchase_price)}{item.quantity > 1 ? ` each for ${item.quantity}` : ''}.
        {item.quantity > 1 && ' This marks all of them as sold at the same price.'}
      </p>
      {listings.length > 0 && (
        <Select label="Sold on one of your listings?" value={chosen ? String(chosen.id) : ''} onChange={useListing}>
          <option value="">Other / not listed</option>
          {listings.map((l) => (
            <option key={l.id} value={l.id}>{l.site} at {money(l.price)}</option>
          ))}
        </Select>
      )}
      <MoneyInput label="Sold for (each)" required autoFocus value={price} onChange={(e) => setPrice(e.target.value)} />
      <Input label="Sold on (optional)" maxLength={100} placeholder="e.g. Facebook Marketplace" value={soldOn} onChange={(e) => setSoldOn(e.target.value)} />
      {profit !== null && (
        <p className="text-sm text-muted">
          Profit before fees: <strong className={profit >= 0 ? 'text-profit' : 'text-loss'}>{money(profit)}</strong>
          {afterFees !== null && (
            <>
              {' '}· after {chosen.site}'s {Number(chosen.fee_percent)}% fee: <strong className={afterFees >= 0 ? 'text-profit' : 'text-loss'}>{money(afterFees)}</strong>
            </>
          )}
        </p>
      )}
      {error && <ErrorNotice>{error}</ErrorNotice>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" loading={saving}>Mark sold</Button>
      </div>
    </form>
  )
}

function ItemCard({ item, onSell, onCheck, onEdit, onDelete, onChanged }) {
  const sold = item.status === 'sold'
  const profit = item.actual_profit === null ? null : Number(item.actual_profit)
  return (
    <Card as="li" className="list-none">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words text-lg font-semibold">{item.product_name}</h2>
          {item.details && <p className="break-words text-sm text-muted">{item.details}</p>}
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-muted">
            <span>{item.category}</span>
            <Badge tone={sold ? 'success' : 'warning'}>{sold ? 'Sold' : 'Available'}</Badge>
            {item.quantity > 1 && <Badge>×{item.quantity}</Badge>}
          </p>
        </div>
        {profit !== null && (
          <div className="shrink-0 text-right">
            <p className={`text-xl font-bold ${profit >= 0 ? 'text-profit' : 'text-loss'}`}>{money(profit)}</p>
            <p className="text-xs text-muted">profit</p>
          </div>
        )}
      </div>
      <p className="mt-2 text-sm text-muted">
        Bought {dateShort(item.date_purchased)} for {money(item.purchase_price)}{item.quantity > 1 && ' each'}
        {sold && ` · sold for ${money(item.sale_price)}${item.quantity > 1 ? ' each' : ''}${item.sold_on ? ` on ${item.sold_on}` : ''}`}
      </p>
      <SourceLine item={item} />
      {!sold && <ListingsPanel item={item} onChanged={onChanged} />}
      <div className="mt-4 flex flex-wrap gap-2">
        {!sold && (
          <Button onClick={onSell} aria-label={`Mark sold: ${item.product_name}`}>
            <BadgeDollarSign className="size-4" aria-hidden="true" /> Mark sold
          </Button>
        )}
        <Button variant="secondary" onClick={onCheck} aria-label={`Price check ${item.product_name}`}>
          <Tag className="size-4" aria-hidden="true" /> Price check
        </Button>
        <Button variant="ghost" onClick={onEdit} aria-label={`Edit ${item.product_name}`}>Edit</Button>
        <Button variant="ghost" className="text-loss" onClick={onDelete} aria-label={`Delete ${item.product_name}`}>Delete</Button>
      </div>
    </Card>
  )
}

export default function Inventory() {
  const toast = useToast()
  const [items, setItems] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [ordering, setOrdering] = useState('-date_purchased')
  const [params, setParams] = useSearchParams()
  // The dashboard's quick action links here with ?new=1 to open the add form straight away
  const [editing, setEditing] = useState(params.get('new') ? 'new' : null) // 'new' | item
  const [selling, setSelling] = useState(null)
  const [checking, setChecking] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  useEffect(() => {
    if (params.has('new')) setParams({}, { replace: true })
  }, [params, setParams])

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 250)
    return () => clearTimeout(t)
  }, [search])

  const load = useCallback(
    () =>
      listInventory({ ordering, ...(status ? { status } : {}), ...(query ? { search: query } : {}) })
        .then((rows) => {
          setItems(rows)
          setLoadError('')
        })
        .catch((err) => setLoadError(apiError(err, 'Could not load inventory'))),
    [ordering, status, query]
  )

  useEffect(() => {
    load()
  }, [load])

  const confirmDelete = async () => {
    setDeleteBusy(true)
    try {
      await deleteInventoryItem(deleting.id)
      toast.success('Item deleted')
      setDeleting(null)
      load()
    } catch (err) {
      toast.error(apiError(err, 'Could not delete'))
    }
    setDeleteBusy(false)
  }

  const filtered = Boolean(query || status)

  return (
    <div>
      <PageHeader
        title="Inventory"
        subtitle="Everything you have bought to resell."
        actions={
          <Button onClick={() => setEditing('new')}>
            <Plus className="size-5" aria-hidden="true" /> Add item
          </Button>
        }
      />

      <div role="group" aria-label="Filter by status" className="mb-3 flex gap-2">
        {FILTERS.map(([value, label]) => (
          <button
            key={label}
            type="button"
            aria-pressed={status === value}
            onClick={() => setStatus(value)}
            className={`min-h-11 rounded-full px-4 text-sm font-semibold transition-colors ${
              status === value ? 'bg-primary text-on-primary' : 'border border-line bg-surface text-ink hover:bg-surface-2'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_14rem]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search inventory"
            placeholder="Search by name or source"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-11 w-full min-w-0 rounded-xl border border-line bg-surface py-2.5 pl-11 pr-3.5 text-base text-ink placeholder:text-muted"
          />
        </div>
        <select aria-label="Sort inventory" value={ordering} onChange={(e) => setOrdering(e.target.value)} className="min-h-11 w-full min-w-0 rounded-xl border border-line bg-surface px-3.5 text-base text-ink">
          {SORTS.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>

      {loadError && <ErrorNotice>{loadError}</ErrorNotice>}
      {items === null && !loadError && (
        <div role="status" aria-label="Loading inventory" className="space-y-3">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      )}
      {items?.length === 0 && (
        <EmptyState
          icon={Package}
          title={filtered ? 'No matches' : 'No inventory yet'}
        >
          {filtered ? 'Try a different filter or search.' : 'Add what you have bought, or move an item here from Research with "I bought this".'}
        </EmptyState>
      )}
      {items?.length > 0 && (
        <ul className="space-y-3">
          {items.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              onSell={() => setSelling(item)}
              onCheck={() => setChecking(item)}
              onEdit={() => setEditing(item)}
              onDelete={() => setDeleting(item)}
              onChanged={load}
            />
          ))}
        </ul>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing && editing !== 'new' ? 'Edit item' : 'Add item'}>
        {editing && (
          <ItemForm
            item={editing === 'new' ? null : editing}
            onCancel={() => setEditing(null)}
            onSaved={(wasEdit) => {
              toast.success(wasEdit ? 'Item updated' : 'Item added')
              setEditing(null)
              load()
            }}
          />
        )}
      </Modal>

      <Modal open={Boolean(selling)} onClose={() => setSelling(null)} title="Mark sold">
        {selling && (
          <SoldForm
            item={selling}
            onCancel={() => setSelling(null)}
            onSold={() => {
              toast.success(`${selling.product_name} marked as sold`)
              setSelling(null)
              load()
            }}
          />
        )}
      </Modal>

      <PriceCheck
        open={Boolean(checking)}
        onClose={() => setChecking(null)}
        name={checking?.product_name}
        details={checking?.details}
        unitCost={checking?.purchase_price}
        quantity={checking?.quantity}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this item?"
        message={deleting ? `"${deleting.product_name}" will be removed from your inventory.` : ''}
        confirmLabel="Delete"
        danger
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
