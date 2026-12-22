import { defineConfig, devices } from '@playwright/test'

// E2E tests run against the full Docker stack (Nginx on port 80). Override with E2E_BASE_URL.
// The read-only production smoke test has its own config: playwright.prod.config.js.
// Safety: these specs register users and create data, so they may only run against a local stack.
const baseURL = process.env.E2E_BASE_URL || 'http://localhost'
if (!['localhost', '127.0.0.1'].includes(new URL(baseURL).hostname) && process.env.E2E_ALLOW_REMOTE !== '1') {
  throw new Error(`Refusing to run data-creating E2E specs against ${baseURL}. Use npm run test:e2e:prod for the live site.`)
}

export default defineConfig({
  testDir: './e2e',
  testIgnore: '**/prod-smoke.spec.js',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
})
