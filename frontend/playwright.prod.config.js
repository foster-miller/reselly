import { defineConfig, devices } from '@playwright/test'

// Read-only smoke test against the live site. Creates no data.
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/prod-smoke.spec.js',
  use: { baseURL: process.env.E2E_BASE_URL || 'https://reselly.duckdns.org' },
  projects: [{ name: 'prod', use: { ...devices['Desktop Chrome'] } }],
})
