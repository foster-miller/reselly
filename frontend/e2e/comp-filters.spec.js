import { expect, test } from '@playwright/test'
import { goTo, register } from './helpers'

const listing = (title, price) => ({ title, price, currency: 'USD', condition: 'Used', url: 'https://example.com/x', image: null, sold_date: null })
const SOLD = [listing('Switch OLED white', 200), listing('Switch OLED red', 220), listing('Switch Lite for parts', 60)]
const statsOf = (rows) => {
  const p = rows.map((r) => r.price).sort((a, b) => a - b)
  return { count: p.length, min: p[0], max: p[p.length - 1], median: p[1], average: 160, p25: p[0], p75: p[p.length - 1] }
}

test('details feed the price check query and comps can be filtered out', async ({ page }) => {
  let query = ''
  await page.route('**/api/v1/market/search/**', (route) => {
    query = new URL(route.request().url()).searchParams.get('q') ?? new URL(route.request().url()).search
    return route.fulfill({ json: { query: 'stub', sold: { listings: SOLD, stats: statsOf(SOLD) }, active: null } })
  })
  await page.route('**/api/v1/market/status/**', (route) => route.fulfill({ json: { mock: false, providers: {} } }))
  await register(page)

  await goTo(page, 'Research')
  await page.getByRole('button', { name: 'Add research' }).click()
  const form = page.getByRole('dialog', { name: 'Add research' })
  await form.getByLabel('Product name').fill('Nintendo Switch')
  await form.getByLabel('Details (optional)').fill('OLED white')
  await form.getByLabel('Category').fill('Games')
  await form.getByLabel('Buy price (each)').fill('100')
  await form.getByLabel('Resale price (each)').fill('200')
  await form.getByRole('button', { name: 'Save research' }).click()

  const main = page.getByRole('main')
  await expect(main.getByText('OLED white')).toBeVisible()

  await main.getByRole('button', { name: 'Price check Nintendo Switch' }).click()
  const check = page.getByRole('dialog', { name: 'Price check' })
  await expect(check.getByText('Using 3 of 3 listings')).toBeVisible()
  expect(decodeURIComponent(query)).toContain('Nintendo Switch OLED white')

  // Untick one listing, then exclude by word
  await check.getByLabel('Use this listing: Switch Lite for parts').uncheck()
  await expect(check.getByText('Using 2 of 3 listings')).toBeVisible()
  await check.getByLabel('Exclude words').fill('red')
  await expect(check.getByText('Using 1 of 3 listings')).toBeVisible()
  await check.getByRole('button', { name: 'Reset filters' }).click()
  await expect(check.getByText('Using 3 of 3 listings')).toBeVisible()
})
