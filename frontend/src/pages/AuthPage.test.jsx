import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '../AuthContext'
import { ThemeProvider } from '../ThemeContext'
import AuthPage from './AuthPage'
import * as authApi from '../api/auth'

vi.mock('../api/auth')

const renderPage = (mode = 'login') =>
  render(
    <ThemeProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<AuthPage mode={mode} />} />
            <Route path="/" element={<p>Home page</p>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </ThemeProvider>,
  )

describe('AuthPage', () => {
  beforeEach(() => vi.resetAllMocks())

  it('renders the login form', () => {
    renderPage()
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
  })

  it('logs in, stores the token and goes home', async () => {
    authApi.login.mockResolvedValue({ client: 'a@b.com', token: 'tok' })
    renderPage()
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret123')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    await waitFor(() => expect(screen.getByText('Home page')).toBeInTheDocument())
    expect(authApi.login).toHaveBeenCalledWith('a@b.com', 'secret123')
    expect(localStorage.getItem('token')).toBe('tok')
  })

  it('shows the API error on a failed login', async () => {
    authApi.login.mockRejectedValue({ response: { data: { detail: 'Invalid credentials' } } })
    renderPage()
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com')
    await userEvent.type(screen.getByLabelText('Password'), 'wrong')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByText('Invalid credentials')).toBeInTheDocument()
    expect(localStorage.getItem('token')).toBeNull()
  })
})
