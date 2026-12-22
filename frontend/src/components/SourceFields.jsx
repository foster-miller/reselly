import { useId } from 'react'
import { Input } from './Field'

const SUGGESTIONS = [
  'Facebook Marketplace', 'eBay', 'OfferUp', 'Craigslist', 'Mercari', 'Poshmark',
  'Amazon', 'Garage sale', 'Estate sale', 'Thrift store', 'Flea market',
]

// Where the item is listed or was bought. Only the name is needed; the link and address are optional.
export default function SourceFields({ values, onChange, errors = {} }) {
  const listId = useId()
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-1 text-sm font-semibold">Where is it from?</legend>
      <datalist id={listId}>
        {SUGGESTIONS.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <Input
        label="Website, app or store"
        list={listId}
        maxLength={100}
        placeholder="e.g. Facebook Marketplace"
        value={values.source}
        onChange={onChange('source')}
        error={errors.source}
      />
      <Input
        label="Link (optional)"
        type="url"
        inputMode="url"
        maxLength={500}
        placeholder="https://…"
        value={values.source_url}
        onChange={onChange('source_url')}
        error={errors.source_url}
      />
      <Input
        label="Address (optional)"
        maxLength={255}
        placeholder="Street or area, for pickup"
        value={values.source_address}
        onChange={onChange('source_address')}
        error={errors.source_address}
      />
    </fieldset>
  )
}
