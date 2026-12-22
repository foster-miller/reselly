import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { apiError } from '../lib/format'
import { Input } from '../components/Field'
import ThemeToggle from '../components/ThemeToggle'
import { Button, ErrorNotice, Logo } from '../components/ui'

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const { isAuthenticated, login, register } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (isAuthenticated) return <Navigate to="/" replace />

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await (isRegister ? register : login)(email, password)
      navigate('/')
    } catch (err) {
      setError(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <Logo />
        <ThemeToggle />
      </div>
      <div className="rounded-3xl border border-line bg-surface p-6 shadow-card md:p-8">
        <h1 className="text-2xl font-bold tracking-tight">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
        <p className="mt-1 text-muted">
          {isRegister ? 'Research prices, track inventory, know your profit.' : 'Log in to see your research and inventory.'}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <Input label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input
            label="Password"
            type="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && <ErrorNotice>{error}</ErrorNotice>}
          <Button type="submit" loading={busy} className="w-full">
            {isRegister ? 'Register' : 'Log in'}
          </Button>
        </form>
        <p className="mt-5 text-center text-muted">
          {isRegister ? 'Already have an account? ' : 'New to Reselly? '}
          <Link className="font-semibold text-primary underline" to={isRegister ? '/login' : '/register'}>
            {isRegister ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      </div>
    </main>
  )
}
