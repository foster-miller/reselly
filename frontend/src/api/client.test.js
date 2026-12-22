import { beforeEach, describe, expect, it } from 'vitest'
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
})
