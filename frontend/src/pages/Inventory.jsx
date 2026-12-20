import { useEffect, useState } from 'react'
import {
  createInventoryItem,
  deleteInventoryItem,
  listInventory,
  updateInventoryItem,
} from '../api/inventory'

const EMPTY = {
  product_name: '',
  category: '',
  purchase_price: '',
  date_purchased: '',
  status: 'available',
  sale_price: '',
}

const input = 'w-full rounded border border-slate-300 px-3 py-2'

export default function Inventory() {
  const [items, setItems] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState(null)
  const [filter, setFilter] = useState('')
  const [error, setError] = useState('')

  const load = () => listInventory(filter).then(setItems).catch(() => setError('Could not load inventory'))

  useEffect(() => {
    load()
  }, [filter])

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const body = { ...form, sale_price: form.status === 'sold' ? form.sale_price : null }
    try {
      if (editingId) await updateInventoryItem(editingId, body)
      else await createInventoryItem(body)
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
      purchase_price: item.purchase_price,
      date_purchased: item.date_purchased,
      status: item.status,
      sale_price: item.sale_price ?? '',
    })
  }

  const remove = async (id) => {
    await deleteInventoryItem(id)
    load()
  }

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Inventory</h2>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded border border-slate-300 px-2 py-1 text-sm">
          <option value="">All</option>
          <option value="available">Available</option>
          <option value="sold">Sold</option>
        </select>
      </div>

      <form onSubmit={submit} className="mb-8 grid gap-3 rounded-xl bg-white p-4 shadow sm:grid-cols-2">
        <input required placeholder="Product name" value={form.product_name} onChange={set('product_name')} className={input} />
        <input required placeholder="Category" value={form.category} onChange={set('category')} className={input} />
        <input required type="number" step="0.01" min="0" placeholder="Purchase price" value={form.purchase_price} onChange={set('purchase_price')} className={input} />
        <input required type="date" value={form.date_purchased} onChange={set('date_purchased')} className={input} />
        <select value={form.status} onChange={set('status')} className={input}>
          <option value="available">Available</option>
          <option value="sold">Sold</option>
        </select>
        {form.status === 'sold' ? (
          <input required type="number" step="0.01" min="0" placeholder="Sale price" value={form.sale_price} onChange={set('sale_price')} className={input} />
        ) : (
          <div />
        )}
        {error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}
        <div className="flex gap-2 sm:col-span-2">
          <button className="rounded bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700">
            {editingId ? 'Save changes' : 'Add item'}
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
        <p className="text-slate-500">No inventory items yet.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between rounded-xl bg-white p-4 shadow">
              <div>
                <p className="font-semibold">{item.product_name}</p>
                <p className="text-sm text-slate-500">
                  {item.category} · bought {item.date_purchased} for ${item.purchase_price}
                  {item.status === 'sold' && ` · sold for $${item.sale_price}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${item.status === 'sold' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                  {item.status}
                </span>
                {item.actual_profit !== null && (
                  <span className={`font-bold ${Number(item.actual_profit) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    ${item.actual_profit}
                  </span>
                )}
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
