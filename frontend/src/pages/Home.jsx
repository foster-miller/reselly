import { useState } from 'react'
import { useAuth } from '../AuthContext'

export default function Home() {
  const { email, logout, updateEmail } = useAuth()
  const [newEmail, setNewEmail] = useState(email || '')
  const [msg, setMsg] = useState('')

  const save = async (e) => {
    e.preventDefault()
    try {
      await updateEmail(newEmail)
      setMsg('Account updated')
    } catch (err) {
      setMsg(Object.values(err.response?.data || {}).flat().join(' ') || 'Update failed')
    }
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <header className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-emerald-700">Reselly</h1>
        <button onClick={logout} className="rounded border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100">
          Log out
        </button>
      </header>
      <p className="mb-6 text-slate-600">Signed in as {email}. Research, Inventory, and Market pages are coming next.</p>
      <form onSubmit={save} className="flex gap-2">
        <input
          type="email"
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          className="flex-1 rounded border border-slate-300 px-3 py-2"
        />
        <button className="rounded bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700">
          Update email
        </button>
      </form>
      {msg && <p className="mt-2 text-sm text-slate-600">{msg}</p>}
    </div>
  )
}
