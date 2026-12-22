import { useState } from 'react'
import { useAuth } from '../AuthContext'
import Inventory from './Inventory'
import Market from './Market'
import Research from './Research'

export default function Home() {
  const { email, logout, updateEmail } = useAuth()
  const [newEmail, setNewEmail] = useState(email || '')
  const [msg, setMsg] = useState('')
  const [researchKey, setResearchKey] = useState(0) // bump to reload Research after saving from Market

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
      <p className="mb-6 text-slate-600">Signed in as {email}.</p>
      <form onSubmit={save} className="mb-10 flex gap-2">
        <input
          type="email"
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          className="min-w-0 flex-1 rounded border border-slate-300 px-3 py-2"
        />
        <button className="rounded bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700">
          Update email
        </button>
      </form>
      {msg && <p className="-mt-8 mb-10 text-sm text-slate-600">{msg}</p>}
      <Market onSaved={() => setResearchKey((k) => k + 1)} />
      <div className="mt-12">
        <Research key={researchKey} />
      </div>
      <div className="mt-12">
        <Inventory />
      </div>
    </div>
  )
}
