import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ClipboardList, Plus, Search, ShoppingCart, Tag } from 'lucide-react'
import { buyResearch, createResearch, deleteResearch, listResearch, updateResearch } from '../api/research'
import { ConfirmDialog, Modal } from '../components/Modal'
import { Input, MoneyInput, Select } from '../components/Field'
import PriceCheck from '../components/PriceCheck'
import SourceFields from '../components/SourceFields'
import SourceLine from '../components/SourceLine'
import { useToast } from '../components/Toast'
import { Badge, Button, Card, EmptyState, ErrorNotice, PageHeader, Skeleton } from '../components/ui'
import { apiError, fieldErrors, money } from '../lib/format'
import { lotProfit, todayISO } from '../lib/prices'

const CONDITIONS = [
  ['new', 'New'],
  ['like_new', 'Like New'],
  ['used', 'Used'],
  ['for_parts', 'For Parts'],
]
const CONDITION_LABEL = Object.fromEntries(CONDITIONS)

const SORTS = [
  ['-id', 'Newest first'],
  ['-estimated_profit', 'Highest profit'],
  ['product_name', 'Name A to Z'],
  ['target_purchase_price', 'Lowest buy price'],
]

const SOURCE_EMPTY = { source: '', source_url: '', source_address: '' }
const pickSource = (item) => ({ source: item.source, source_url: item.source_url, source_address: item.source_address })

function useFormState(initial) {
  const [values, setValues] = useState(initial)
  const onChange = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }))
  return [values, onChange]
}

function ResearchForm({ item, onSaved, onCancel }) {
  const [values, onChange] = useFormState({
    product_name: item?.product_name ?? '',
    details: item?.details ?? '',
    category: item?.category ?? '',
    condition: item?.condition ?? 'used',
    quantity: item?.quantity ?? 1,
    target_purchase_price: item?.target_purchase_price ?? '',
    expected_resale_price: item?.expected_resale_price ?? '',
    ...(item ? pickSource(item) : SOURCE_EMPTY),
  })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const preview =
    values.target_purchase_price !== '' && values.expected_resale_price !== ''
      ? lotProfit(values.expected_resale_price, values.target_purchase_price, values.quantity || 1)
      : null

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError('')
    const body = { ...values, quantity: Number(values.quantity) }
    try {
      const saved = item ? await updateResearch(item.id, body) : await createResearch(body)
      onSaved(saved, Boolean(item))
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
        <Select label="Condition" value={values.condition} onChange={onChange('condition')} error={errors.condition}>
          {CONDITIONS.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </Select>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input label="Quantity" type="number" inputMode="numeric" min="1" max="10000" step="1" required value={values.quantity} onChange={onChange('quantity')} error={errors.quantity} />
        <MoneyInput label="Buy price (each)" required value={values.target_purchase_price} onChange={onChange('target_purchase_price')} error={errors.target_purchase_price} />
        <MoneyInput label="Resale price (each)" required value={values.expected_resale_price} onChange={onChange('expected_resale_price')} error={errors.expected_resale_price} />
      </div>
      {preview !== null && (
        <p className="text-sm text-muted">
          Estimated profit:{' '}
          <strong className={preview >= 0 ? 'text-profit' : 'text-loss'}>{money(preview)}</strong> before fees
          {Number(values.quantity) > 1 ? ` for all ${values.quantity}` : ''}
        </p>
      )}
      <SourceFields values={values} onChange={onChange} errors={errors} />
      {formError && <ErrorNotice>{formError}</ErrorNotice>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" loading={saving}>{item ? 'Save changes' : 'Save research'}</Button>
      </div>
    </form>
  )
}

function BuyForm({ item, onBought, onCancel }) {
  const [values, onChange] = useFormState({
    quantity: item.quantity,
    purchase_price: item.target_purchase_price,
    date_purchased: todayISO(),
    ...pickSource(item),
  })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError('')
    try {
      await buyResearch(item.id, { ...values, quantity: Number(values.quantity) })
      onBought()
    } catch (err) {
      const fields = fieldErrors(err)
      setErrors(fields)
      if (!Object.keys(fields).length) setFormError(apiError(err, 'Could not move to inventory'))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <p className="text-muted">
        Enter what you actually paid. <strong className="text-ink">{item.product_name}</strong> moves from Research to Inventory.
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input label="Quantity" type="number" inputMode="numeric" min="1" max="10000" step="1" required value={values.quantity} onChange={onChange('quantity')} error={errors.quantity} />
        <MoneyInput label="Paid (each)" required value={values.purchase_price} onChange={onChange('purchase_price')} error={errors.purchase_price} />
      </div>
      <Input label="Date purchased" type="date" required value={values.date_purchased} onChange={onChange('date_purchased')} error={errors.date_purchased} />
      <SourceFields values={values} onChange={onChange} errors={errors} />
      {formError && <ErrorNotice>{formError}</ErrorNotice>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" loading={saving}>Move to inventory</Button>
      </div>
    </form>
  )
}

function ResearchCard({ item, onBuy, onCheck, onEdit, onDelete }) {
  const profit = Number(item.estimated_profit)
  return (
    <Card as="li" className="list-none">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words text-lg font-semibold">{item.product_name}</h2>
          {item.details && <p className="break-words text-sm text-muted">{item.details}</p>}
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-muted">
            <span>{item.category}</span>
            <Badge>{CONDITION_LABEL[item.condition] ?? item.condition}</Badge>
            {item.quantity > 1 && <Badge tone="success">×{item.quantity}</Badge>}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className={`text-xl font-bold ${profit >= 0 ? 'text-profit' : 'text-loss'}`}>{money(item.estimated_profit)}</p>
          <p className="text-xs text-muted">est. profit</p>
        </div>
      </div>
      <p className="mt-2 text-sm text-muted">
        Buy {money(item.target_purchase_price)} → sell {money(item.expected_resale_price)}
        {item.quantity > 1 && ' each'}
      </p>
      <SourceLine item={item} />
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={onBuy} aria-label={`I bought this: ${item.product_name}`}>
          <ShoppingCart className="size-4" aria-hidden="true" /> I bought this
        </Button>
        <Button variant="secondary" onClick={onCheck} aria-label={`Price check ${item.product_name}`}>
          <Tag className="size-4" aria-hidden="true" /> Price check
        </Button>
        <Button variant="ghost" onClick={onEdit} aria-label={`Edit ${item.product_name}`}>Edit</Button>
        <Button variant="ghost" className="text-loss" onClick={onDelete} aria-label={`Delete ${item.product_name}`}>Delete</Button>
      </div>
    </Card>
  )
}

export default function Research() {
  const toast = useToast()
  const [items, setItems] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [ordering, setOrdering] = useState('-id')
  const [params, setParams] = useSearchParams()
  // The dashboard's quick action links here with ?new=1 to open the add form straight away
  const [editing, setEditing] = useState(params.get('new') ? 'new' : null) // 'new' | item
  const [buying, setBuying] = useState(null)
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
      listResearch({ ordering, ...(query ? { search: query } : {}) })
        .then((rows) => {
          setItems(rows)
          setLoadError('')
        })
        .catch((err) => setLoadError(apiError(err, 'Could not load research'))),
    [ordering, query]
  )

  useEffect(() => {
    load()
  }, [load])

  const confirmDelete = async () => {
    setDeleteBusy(true)
    try {
      await deleteResearch(deleting.id)
      toast.success('Research deleted')
      setDeleting(null)
      load()
    } catch (err) {
      toast.error(apiError(err, 'Could not delete'))
    }
    setDeleteBusy(false)
  }

  const filtered = Boolean(query)

  return (
    <div>
      <PageHeader
        title="Research"
        subtitle="Items you are thinking about buying."
        actions={
          <Button onClick={() => setEditing('new')}>
            <Plus className="size-5" aria-hidden="true" /> Add research
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_14rem]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search research"
            placeholder="Search by name or source"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-11 w-full min-w-0 rounded-xl border border-line bg-surface py-2.5 pl-11 pr-3.5 text-base text-ink placeholder:text-muted"
          />
        </div>
        <select aria-label="Sort research" value={ordering} onChange={(e) => setOrdering(e.target.value)} className="min-h-11 w-full min-w-0 rounded-xl border border-line bg-surface px-3.5 text-base text-ink">
          {SORTS.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>

      {loadError && <ErrorNotice>{loadError}</ErrorNotice>}
      {items === null && !loadError && (
        <div role="status" aria-label="Loading research" className="space-y-3">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      )}
      {items?.length === 0 && (
        <EmptyState
          icon={ClipboardList}
          title={filtered ? 'No matches' : 'No saved research yet'}
        >
          {filtered ? 'Try a different search.' : 'Save products you are considering, with where you found them and what you expect to sell them for.'}
        </EmptyState>
      )}
      {items?.length > 0 && (
        <ul className="space-y-3">
          {items.map((item) => (
            <ResearchCard
              key={item.id}
              item={item}
              onBuy={() => setBuying(item)}
              onCheck={() => setChecking(item)}
              onEdit={() => setEditing(item)}
              onDelete={() => setDeleting(item)}
            />
          ))}
        </ul>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing && editing !== 'new' ? 'Edit research' : 'Add research'}>
        {editing && (
          <ResearchForm
            item={editing === 'new' ? null : editing}
            onCancel={() => setEditing(null)}
            onSaved={(_, wasEdit) => {
              toast.success(wasEdit ? 'Research updated' : 'Research saved')
              setEditing(null)
              load()
            }}
          />
        )}
      </Modal>

      <Modal open={Boolean(buying)} onClose={() => setBuying(null)} title="I bought this">
        {buying && (
          <BuyForm
            item={buying}
            onCancel={() => setBuying(null)}
            onBought={() => {
              toast.success(`${buying.product_name} moved to Inventory`)
              setBuying(null)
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
        unitCost={checking?.target_purchase_price}
        quantity={checking?.quantity}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this research?"
        message={deleting ? `"${deleting.product_name}" will be removed.` : ''}
        confirmLabel="Delete"
        danger
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
