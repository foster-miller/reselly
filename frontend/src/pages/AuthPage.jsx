import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const { isAuthenticated, login, register } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  if (isAuthenticated) return <Navigate to="/" replace />

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await (isRegister ? register : login)(email, password)
      navigate('/')
    } catch (err) {
      const data = err.response?.data
      setError(data?.detail || Object.values(data || {}).flat().join(' ') || 'Something went wrong')
    }
  }

  return (
    <div className="mx-auto mt-24 max-w-sm rounded-xl bg-white p-8 shadow">
      <h1 className="mb-6 text-2xl font-bold">{isRegister ? 'Create account' : 'Log in'}</h1>
      <form onSubmit={submit} className="space-y-4">
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded border border-slate-300 px-3 py-2"
        />
        <input
          type="password"
          required
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded border border-slate-300 px-3 py-2"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="w-full rounded bg-emerald-600 py-2 font-semibold text-white hover:bg-emerald-700">
          {isRegister ? 'Register' : 'Log in'}
        </button>
      </form>
      <p className="mt-4 text-sm text-slate-600">
        {isRegister ? (
          <a className="text-emerald-700 underline" href="/login">Already have an account?</a>
        ) : (
          <a className="text-emerald-700 underline" href="/register">Need an account?</a>
        )}
      </p>
    </div>
  )
}
