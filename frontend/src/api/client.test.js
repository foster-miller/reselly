import { beforeEach, describe, expect, it, vi } from 'vitest'
import client from './client'

// Run the request interceptor directly (no network).
const runInterceptor = (config) => client.interceptors.request.handlers[0].fulfilled(config)

describe('api client', () => {
  beforeEach(() => localStorage.clear())

  it('uses the same-origin /api/v1 base URL', () => {
    expect(client.defaults.baseURL).toBe('/api/v1')
  })

  it('adds the Token header when a token is stored', () => {
    localStorage.setItem('token', 'abc123')
    expect(runInterceptor({ headers: {} }).headers.Authorization).toBe('Token abc123')
  })

  it('sends no Authorization header when logged out', () => {
    expect(runInterceptor({ headers: {} }).headers.Authorization).toBeUndefined()
  })

  describe('401 handling', () => {
    const onError = (error) => client.interceptors.response.handlers[0].rejected(error)

    beforeEach(() => {
      vi.stubGlobal('location', { assign: vi.fn() })
    })

    it('signs out and goes to /login when a signed-in request gets 401', async () => {
      localStorage.setItem('token', 'abc')
      localStorage.setItem('email', 'a@b.com')
      await expect(onError({ response: { status: 401 }, config: { url: '/research/' } })).rejects.toBeTruthy()
      expect(localStorage.getItem('token')).toBeNull()
      expect(window.location.assign).toHaveBeenCalledWith('/login')
    })

    it('does not redirect for a failed login attempt', async () => {
      localStorage.setItem('token', 'abc')
      await expect(onError({ response: { status: 401 }, config: { url: '/auth/login/' } })).rejects.toBeTruthy()
      expect(window.location.assign).not.toHaveBeenCalled()
    })

    it('does not redirect for other errors', async () => {
      localStorage.setItem('token', 'abc')
      await expect(onError({ response: { status: 400 }, config: { url: '/research/' } })).rejects.toBeTruthy()
      expect(window.location.assign).not.toHaveBeenCalled()
    })
  })
})
