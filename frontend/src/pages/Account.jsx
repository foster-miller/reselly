import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { useAuth } from '../AuthContext'
import { apiError } from '../lib/format'
import { ConfirmDialog } from '../components/Modal'
import { Input } from '../components/Field'
import { useToast } from '../components/Toast'
import { Button, Card, ErrorNotice, PageHeader } from '../components/ui'

function EmailCard() {
  const { email, updateEmail } = useAuth()
  const toast = useToast()
  const [value, setValue] = useState(email || '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await updateEmail(value)
      toast.success('Email updated')
    } catch (err) {
      setError(apiError(err, 'Could not update email'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card aria-labelledby="email-heading">
      <h2 id="email-heading" className="mb-4 text-lg font-bold">Email</h2>
      <form onSubmit={submit} className="space-y-4">
        <Input label="Email address" type="email" autoComplete="email" required value={value} onChange={(e) => setValue(e.target.value)} />
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <Button type="submit" loading={busy}>Update email</Button>
      </form>
    </Card>
  )
}

function PasswordCard() {
  const { changePassword } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ old: '', next: '', confirm: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.next !== form.confirm) {
      setError('The new passwords do not match.')
      return
    }
    setBusy(true)
    try {
      await changePassword(form.old, form.next)
      setForm({ old: '', next: '', confirm: '' })
      toast.success('Password changed. Other devices were signed out.')
    } catch (err) {
      setError(apiError(err, 'Could not change password'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card aria-labelledby="password-heading">
      <h2 id="password-heading" className="mb-4 text-lg font-bold">Password</h2>
      <form onSubmit={submit} className="space-y-4">
        <Input label="Current password" type="password" autoComplete="current-password" required value={form.old} onChange={set('old')} />
        <Input label="New password" type="password" autoComplete="new-password" required value={form.next} onChange={set('next')} hint="At least 8 characters, not too common." />
        <Input label="Confirm new password" type="password" autoComplete="new-password" required value={form.confirm} onChange={set('confirm')} />
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <Button type="submit" loading={busy}>Change password</Button>
      </form>
    </Card>
  )
}

function DangerCard() {
  const { deleteAccount } = useAuth()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const close = () => {
    setOpen(false)
    setPassword('')
    setError('')
  }

  const confirm = async () => {
    setError('')
    setBusy(true)
    try {
      await deleteAccount(password)
    } catch (err) {
      setError(apiError(err, 'Could not delete account'))
      toast.error('Account not deleted')
      setBusy(false)
    }
  }

  return (
    <Card aria-labelledby="danger-heading" className="border-loss/40">
      <h2 id="danger-heading" className="mb-1 text-lg font-bold">Delete account</h2>
      <p className="mb-4 text-muted">Permanently removes your account, saved research, inventory and search history. This cannot be undone.</p>
      <Button variant="danger" onClick={() => setOpen(true)}>Delete my account</Button>
      <ConfirmDialog open={open} title="Delete your account?" message="Enter your password to confirm." confirmLabel="Delete forever" danger loading={busy} onConfirm={confirm} onCancel={close}>
        <Input label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <div className="mt-3"><ErrorNotice>{error}</ErrorNotice></div>}
      </ConfirmDialog>
    </Card>
  )
}

export default function Account() {
  const { logout } = useAuth()
  return (
    <>
      <PageHeader title="Account" subtitle="Manage your sign-in details." />
      <div className="grid gap-4 lg:grid-cols-2">
        <EmailCard />
        <PasswordCard />
        <DangerCard />
        <Card aria-labelledby="session-heading">
          <h2 id="session-heading" className="mb-1 text-lg font-bold">Session</h2>
          <p className="mb-4 text-muted">Sign out of Reselly on this device.</p>
          <Button variant="secondary" onClick={logout}>
            <LogOut className="size-4" aria-hidden="true" />
            Log out
          </Button>
        </Card>
      </div>
    </>
  )
}
