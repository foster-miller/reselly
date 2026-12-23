import { useId, useState } from 'react'
import { ExternalLink, Plus } from 'lucide-react'
import { createListing, deleteListing, updateListing } from '../api/listings'
import { apiError, fieldErrors, money } from '../lib/format'
import { SITE_FEES, bestListing, feeForSite, listingProfit } from '../lib/fees'
import { Input, MoneyInput } from './Field'
import { ConfirmDialog, Modal } from './Modal'
import { useToast } from './Toast'
import { Button, ErrorNotice } from './ui'

const tone = (value) => (Number(value) >= 0 ? 'text-profit' : 'text-loss')

// Add or edit one listing. The fee box fills in from the site name until you type your own number.
function ListingForm({ item, listing, onSaved, onCancel }) {
  const siteListId = useId()
  const [values, setValues] = useState({
    site: listing?.site ?? '',
    price: listing?.price ?? '',
    fee_percent: listing?.fee_percent ?? '0',
    shipping: listing?.shipping ?? '0',
    url: listing?.url ?? '',
  })
  const [feeTouched, setFeeTouched] = useState(Boolean(listing))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const onChange = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }))
  const onSite = (e) => {
    const site = e.target.value
    const fee = feeForSite(site)
    setValues((v) => ({ ...v, site, ...(!feeTouched && fee !== null ? { fee_percent: String(fee) } : {}) }))
  }
  const onFee = (e) => {
    setFeeTouched(true)
    onChange('fee_percent')(e)
  }

  const preview = values.price === '' ? null : listingProfit({ price: values.price, feePercent: values.fee_percent, shipping: values.shipping }, item.purchase_price, item.quantity)

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError('')
    const body = { ...values, shipping: values.shipping === '' ? '0' : values.shipping, fee_percent: values.fee_percent === '' ? '0' : values.fee_percent }
    try {
      if (listing) await updateListing(item.id, listing.id, body)
      else await createListing(item.id, body)
      onSaved(Boolean(listing))
    } catch (err) {
      const fields = fieldErrors(err)
      setErrors(fields)
      if (!Object.keys(fields).length) setFormError(apiError(err, 'Could not save the listing'))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <datalist id={siteListId}>
        {SITE_FEES.map(([site]) => (
          <option key={site} value={site} />
        ))}
      </datalist>
      <Input label="Where is it listed?" required autoFocus={!listing} list={siteListId} maxLength={100} placeholder="e.g. Facebook Marketplace" value={values.site} onChange={onSite} error={errors.site} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MoneyInput label="Listed price (each)" required value={values.price} onChange={onChange('price')} error={errors.price} />
        <Input
          label="Site fee (%)"
          type="number"
          inputMode="decimal"
          min="0"
          max="100"
          step="0.01"
          required
          hint="Edit if yours differs"
          value={values.fee_percent}
          onChange={onFee}
          error={errors.fee_percent}
        />
        <MoneyInput label="Shipping (each)" value={values.shipping} onChange={onChange('shipping')} error={errors.shipping} />
      </div>
      <Input label="Link (optional)" type="url" inputMode="url" maxLength={500} placeholder="https://…" value={values.url} onChange={onChange('url')} error={errors.url} />
      {preview && (
        <p className="text-sm text-muted">
          Fee {money(preview.fee)} each · potential profit{' '}
          <strong className={tone(preview.each)}>{money(preview.each)}</strong> each
          {item.quantity > 1 && (
            <>
              , <strong className={tone(preview.lot)}>{money(preview.lot)}</strong> for all {item.quantity}
            </>
          )}
        </p>
      )}
      {formError && <ErrorNotice>{formError}</ErrorNotice>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {listing ? 'Save listing' : 'Add listing'}
        </Button>
      </div>
    </form>
  )
}

// On an inventory card: the best listing as a headline, every listing with its own fee and potential profit,
// and add / edit / remove. `onChanged` reloads the inventory list.
export function ListingsPanel({ item, onChanged }) {
  const toast = useToast()
  const [editing, setEditing] = useState(null) // 'new' | listing
  const [removing, setRemoving] = useState(null)
  const [busy, setBusy] = useState(false)
  const listings = item.listings ?? []
  const best = bestListing(listings)
  const each = item.quantity > 1 ? ' each' : ''

  const confirmRemove = async () => {
    setBusy(true)
    try {
      await deleteListing(item.id, removing.id)
      toast.success('Listing removed')
      setRemoving(null)
      onChanged()
    } catch (err) {
      toast.error(apiError(err, 'Could not remove the listing'))
    }
    setBusy(false)
  }

  return (
    <div className="mt-3 border-t border-line pt-3">
      {best && (
        <p className="rounded-xl bg-primary-soft px-3 py-2 text-sm text-on-primary-soft">
          Best: <strong>{money(best.price)}{each}</strong> on <strong className="break-words">{best.site}</strong>, potential profit{' '}
          <strong>{money(best.potential_profit)}</strong>
          {item.quantity > 1 && ` for all ${item.quantity}`}
        </p>
      )}
      {listings.length > 0 ? (
        <ul className="mt-2 divide-y divide-line">
          {listings.map((l) => (
            <li key={l.id} className="py-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-words font-semibold">{l.site}</p>
                  <p className="text-sm text-muted">
                    {money(l.price)}{each} · fee {Number(l.fee_percent)}%{Number(l.shipping) > 0 && ` · shipping ${money(l.shipping)}`}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={`font-bold ${tone(l.potential_profit)}`}>{money(l.potential_profit)}</p>
                  <p className="text-xs text-muted">potential profit</p>
                </div>
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {l.url && (
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${l.site} listing at ${money(l.price)}`}
                    className="inline-flex min-h-11 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-primary hover:bg-surface-2"
                  >
                    <ExternalLink className="size-4" aria-hidden="true" /> Open
                  </a>
                )}
                <Button variant="ghost" className="text-sm" onClick={() => setEditing(l)} aria-label={`Edit ${l.site} listing at ${money(l.price)}`}>
                  Edit
                </Button>
                <Button variant="ghost" className="text-sm text-loss" onClick={() => setRemoving(l)} aria-label={`Remove ${l.site} listing at ${money(l.price)}`}>
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">Not listed anywhere yet. Add a listing to see the profit after that site's fee.</p>
      )}
      <Button variant="secondary" className="mt-2" onClick={() => setEditing('new')} aria-label={`Add listing for ${item.product_name}`}>
        <Plus className="size-4" aria-hidden="true" /> Add listing
      </Button>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing && editing !== 'new' ? 'Edit listing' : 'Add listing'}>
        {editing && (
          <ListingForm
            item={item}
            listing={editing === 'new' ? null : editing}
            onCancel={() => setEditing(null)}
            onSaved={(wasEdit) => {
              toast.success(wasEdit ? 'Listing updated' : 'Listing added')
              setEditing(null)
              onChanged()
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(removing)}
        title="Remove this listing?"
        message={removing ? `The ${removing.site} listing will be removed. Your item stays in inventory.` : ''}
        confirmLabel="Remove"
        danger
        loading={busy}
        onConfirm={confirmRemove}
        onCancel={() => setRemoving(null)}
      />
    </div>
  )
}
