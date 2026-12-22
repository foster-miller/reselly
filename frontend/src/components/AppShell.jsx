import { NavLink, Outlet } from 'react-router-dom'
import { ClipboardList, LayoutDashboard, LogOut, Package, Search, UserRound } from 'lucide-react'
import { useAuth } from '../AuthContext'
import ThemeToggle from './ThemeToggle'
import { Logo } from './ui'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/market', label: 'Market', icon: Search },
  { to: '/research', label: 'Research', icon: ClipboardList },
  { to: '/inventory', label: 'Inventory', icon: Package },
  { to: '/account', label: 'Account', icon: UserRound },
]

const sideLink = ({ isActive }) =>
  `flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold transition-colors ${
    isActive ? 'bg-primary-soft text-on-primary-soft' : 'text-muted hover:bg-surface-2 hover:text-ink'
  }`

const tabLink = ({ isActive }) =>
  `flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-xs font-semibold transition-colors ${
    isActive ? 'text-primary' : 'text-muted'
  }`

export default function AppShell() {
  const { email, logout } = useAuth()

  return (
    <div className="min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-line bg-surface p-4 md:flex">
        <Logo className="px-2 py-3" />
        <nav aria-label="Main" className="mt-6 flex flex-1 flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={sideLink}>
              <Icon className="size-5" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-line pt-3">
          <p className="truncate px-2 pb-2 text-sm text-muted" title={email}>
            {email}
          </p>
          <div className="flex items-center gap-1">
            <button type="button" onClick={logout} className="flex min-h-11 flex-1 items-center gap-3 rounded-xl px-3 font-semibold text-muted hover:bg-surface-2 hover:text-ink">
              <LogOut className="size-5" aria-hidden="true" />
              Log out
            </button>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface/95 px-4 py-2 backdrop-blur md:hidden">
        <Logo />
        <ThemeToggle />
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 md:ml-64 md:px-8 md:pb-10 md:pt-8">
        <Outlet />
      </main>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Mobile"
        className="fixed inset-x-0 bottom-0 z-30 flex gap-1 border-t border-line bg-surface px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] md:hidden"
      >
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={tabLink}>
            <Icon className="size-6" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
