import { expect, test } from '@playwright/test'

// Read-only checks against the live site. Run: npm run test:e2e:prod
test('site is served over HTTPS and shows the login page', async ({ page }) => {
  await page.goto('/login')
  expect(page.url()).toMatch(/^https:\/\//)
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
})

test('HTTP redirects to HTTPS', async ({ request, baseURL }) => {
  const response = await request.get(baseURL.replace('https://', 'http://'), { maxRedirects: 0 })
  expect(response.status()).toBe(301)
  expect(response.headers().location).toMatch(/^https:\/\//)
})

test('API rejects unauthenticated requests without leaking debug output (DEBUG=False)', async ({ request }) => {
  const response = await request.get('/api/v1/research/')
  expect(response.status()).toBe(401)
  const body = await response.text()
  expect(body).not.toMatch(/Traceback|DJANGO_SETTINGS_MODULE|You're seeing this error/)
})

test('unknown API route returns a plain 404 page, not the Django debug page', async ({ request }) => {
  const response = await request.get('/api/v1/definitely-not-a-route/')
  expect(response.status()).toBe(404)
  expect(await response.text()).not.toMatch(/URLconf|Using the URLconf/)
})
