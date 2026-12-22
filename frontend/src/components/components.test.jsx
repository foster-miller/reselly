import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Input, MoneyInput } from './Field'
import { ConfirmDialog } from './Modal'
import { ToastProvider, useToast } from './Toast'
import ThemeToggle from './ThemeToggle'
import { ThemeProvider } from '../ThemeContext'
import { Button, EmptyState, StatTile } from './ui'
import { apiError, money } from '../lib/format'

describe('Field', () => {
  it('ties the label to the input and shows errors', () => {
    render(<Input label="Email" error="Enter a valid email." />)
    const input = screen.getByLabelText('Email')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Enter a valid email.')).toBeInTheDocument()
  })

  it('money inputs use the decimal keypad and reject negatives', () => {
    render(<MoneyInput label="Price" />)
    const input = screen.getByLabelText('Price')
    expect(input).toHaveAttribute('inputmode', 'decimal')
    expect(input).toHaveAttribute('min', '0')
  })
})

describe('Button', () => {
  it('is disabled and not clickable while loading', async () => {
    const onClick = vi.fn()
    render(<Button loading onClick={onClick}>Save</Button>)
    const button = screen.getByRole('button', { name: 'Save' })
    expect(button).toBeDisabled()
    await userEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })
})

describe('StatTile and EmptyState', () => {
  it('renders label, value and hint', () => {
    render(<StatTile label="Revenue" value="$10.00" hint="2 sold" />)
    expect(screen.getByText('Revenue')).toBeInTheDocument()
    expect(screen.getByText('$10.00')).toBeInTheDocument()
    expect(screen.getByText('2 sold')).toBeInTheDocument()
  })

  it('shows a title, message and action', () => {
    render(<EmptyState title="Nothing yet" action={<button>Add</button>}>Start here.</EmptyState>)
    expect(screen.getByRole('heading', { name: 'Nothing yet' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument()
  })
})

describe('ConfirmDialog', () => {
  it('confirms and cancels', async () => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(<ConfirmDialog open title="Delete it?" message="Sure?" confirmLabel="Delete" onConfirm={onConfirm} onCancel={onCancel} />)
    expect(screen.getByRole('dialog', { name: 'Delete it?' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onConfirm).toHaveBeenCalledOnce()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledOnce()
  })
})

describe('Toast', () => {
  it('shows a message from useToast', async () => {
    function Demo() {
      const toast = useToast()
      return <button onClick={() => toast.success('Saved!')}>go</button>
    }
    render(<ToastProvider><Demo /></ToastProvider>)
    await userEvent.click(screen.getByRole('button', { name: 'go' }))
    expect(screen.getByText('Saved!')).toBeInTheDocument()
  })
})

describe('Theme', () => {
  it('toggles dark mode, updates <html> and remembers the choice', async () => {
    render(<ThemeProvider><ThemeToggle /></ThemeProvider>)
    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }))
    expect(document.documentElement).toHaveClass('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    await userEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }))
    expect(document.documentElement).not.toHaveClass('dark')
  })
})

describe('format helpers', () => {
  it('formats money and handles missing values', () => {
    expect(money('1234.5')).toBe('$1,234.50')
    expect(money(null)).toBe('—')
  })

  it('extracts API error messages', () => {
    expect(apiError({ response: { data: { detail: 'Nope' } } })).toBe('Nope')
    expect(apiError({ response: { data: { email: ['Bad email.'] } } })).toBe('Bad email.')
    expect(apiError({}, 'Fallback')).toBe('Fallback')
  })
})
