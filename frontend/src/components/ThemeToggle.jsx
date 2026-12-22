import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../ThemeContext'

export default function ThemeToggle({ className = '' }) {
  const { theme, toggle } = useTheme()
  const Icon = theme === 'dark' ? Sun : Moon
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`flex size-11 items-center justify-center rounded-xl text-muted hover:bg-surface-2 hover:text-ink ${className}`}
    >
      <Icon className="size-5" aria-hidden="true" />
    </button>
  )
}
