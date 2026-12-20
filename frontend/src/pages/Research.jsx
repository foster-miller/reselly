import { useEffect, useState } from 'react'
import { createResearch, deleteResearch, listResearch, updateResearch } from '../api/research'

const CONDITIONS = [
  ['new', 'New'],
  ['like_new', 'Like New'],
  ['used', 'Used'],
  ['for_parts', 'For Parts'],
]

const EMPTY = {
  product_name: '',
  category: '',
  condition: 'used',
  target_purchase_price: '',
  expected_resale_price: '',
}

const input = 'w-full rounded border border-slate-300 px-3 py-2'

export default function Research() {
  const [items, setItems] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState('')

  const load = () => listResearch().then(setItems).catch(() => setError('Could not load research'))

  useEffect(() => {
    load()
  }, [])

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      if (editingId) await updateResearch(editingId, form)
      else await createResearch(form)
      setForm(EMPTY)
      setEditingId(null)
      load()
    } catch (err) {
      setError(Object.values(err.response?.data || {}).flat().join(' ') || 'Save failed')
    }
  }

  const edit = (item) => {
    setEditingId(item.id)
    setForm({
      product_name: item.product_name,
      category: item.category,
      condition: item.condition,
      target_purchase_price: item.target_purchase_price,
      expected_resale_price: item.expected_resale_price,
    })
  }

  const remove = async (id) => {
    await deleteResearch(id)
    load()
  }

  return (
    <section>
      <h2 className="mb-4 text-xl font-semibold">Saved Research</h2>
      <form onSubmit={submit} className="mb-8 grid gap-3 rounded-xl bg-white p-4 shadow sm:grid-cols-2">
        <input required placeholder="Product name" value={form.product_name} onChange={set('product_name')} className={input} />
        <input required placeholder="Category" value={form.category} onChange={set('category')} className={input} />
        <select value={form.condition} onChange={set('condition')} className={input}>
          {CONDITIONS.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <div />
        <input required type="number" step="0.01" min="0" placeholder="Target purchase price" value={form.target_purchase_price} onChange={set('target_purchase_price')} className={input} />
        <input required type="number" step="0.01" min="0" placeholder="Expected resale price" value={form.expected_resale_price} onChange={set('expected_resale_price')} className={input} />
        {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}
        <div className="flex gap-2 sm:col-span-2">
          <button className="rounded bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700">
            {editingId ? 'Save changes' : 'Save research'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => { setEditingId(null); setForm(EMPTY) }}
              className="rounded border border-slate-300 px-4 py-2 hover:bg-slate-100"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {items.length === 0 ? (
        <p className="text-slate-500">No saved research yet.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between rounded-xl bg-white p-4 shadow">
              <div>
                <p className="font-semibold">{item.product_name}</p>
                <p className="text-sm text-slate-500">
                  {item.category} · {item.condition.replace('_', ' ')} · buy ${item.target_purchase_price} → sell ${item.expected_resale_price}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`font-bold ${Number(item.estimated_profit) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  ${item.estimated_profit}
                </span>
                <button onClick={() => edit(item)} className="text-sm text-slate-600 underline">Edit</button>
                <button onClick={() => remove(item.id)} className="text-sm text-red-600 underline">Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
