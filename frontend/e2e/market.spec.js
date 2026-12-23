import { expect, test } from '@playwright/test'
import { goTo, register, stubMarket } from './helpers'

// In-memory stand-in for the history endpoints, so specs never depend on the (stubbed) search recording anything
async function stubHistory(page, entries) {
  let nextId = 100
  await page.route('**/api/v1/market/history/**', (route) => {
    const request = route.request()
    const match = new URL(request.url()).pathname.match(/history\/(\d+)\/$/)
    if (request.method() === 'DELETE') {
      if (match) entries.splice(0, entries.length, ...entries.filter((e) => e.id !== Number(match[1])))
      else entries.length = 0
      return route.fulfill({ status: 204 })
    }
    return route.fulfill({ json: entries })
  })
  return (kind, query, title = '') => entries.unshift({ id: nextId++, kind, query, title, searched_at: new Date().toISOString() })
}

test('search with details, filter, history chips', async ({ page }) => {
  await stubMarket(page)
  const entries = [{ id: 1, kind: 'search', query: 'Game Boy Color', title: '', searched_at: new Date().toISOString() }]
  await stubHistory(page, entries)
  await register(page)
  await goTo(page, 'Market')
  const main = page.getByRole('main')

  await expect(main.getByText('Search to see prices')).toBeVisible()
  await expect(main.getByText('Live prices')).toBeVisible()

  await main.getByLabel('Search a product').fill('Nintendo Switch')
  await main.getByLabel('Details (optional)').fill('OLED')
  await main.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(main.getByText('$110.00 – $130.00')).toBeVisible()
  await expect(main.getByText('Using 3 of 3 listings')).toBeVisible()

  // Active tab, then drop a listing: the count follows
  await main.getByRole('button', { name: /^Active/ }).click()
  await expect(main.getByText('Active listings')).toBeVisible()
  await main.getByLabel('Use this listing: Comparable listing 1').uncheck()
  await expect(main.getByText('Using 2 of 3 listings')).toBeVisible()

  // Recent chips: tap re-runs the search, X removes one, Clear all empties the list
  await main.getByRole('button', { name: 'Search again: Game Boy Color' }).click()
  await expect(main.getByLabel('Search a product')).toHaveValue('Game Boy Color')
  await main.getByRole('button', { name: 'Remove Game Boy Color from recent' }).click()
  await expect(main.getByRole('button', { name: 'Search again: Game Boy Color' })).toHaveCount(0)
})

test('barcode: typed digits look the product up and search it', async ({ page }) => {
  await stubMarket(page)
  await stubHistory(page, [])
  await page.route('**/api/v1/market/upc/**', (route) => route.fulfill({ json: { upc: '045496590048', title: 'Nintendo Switch Console' } }))
  await register(page)
  await goTo(page, 'Market')
  const main = page.getByRole('main')

  await main.getByLabel('Barcode (UPC)').fill('123')
  await main.getByRole('button', { name: 'Look up' }).click()
  await expect(main.getByText('Enter an 8 to 14 digit barcode.')).toBeVisible()

  await main.getByLabel('Barcode (UPC)').fill('0454 9659 0048')
  await main.getByRole('button', { name: 'Look up' }).click()
  await expect(main.getByLabel('Search a product')).toHaveValue('Nintendo Switch Console')
  await expect(main.getByText('$110.00 – $130.00')).toBeVisible()
})

test('camera scanner opens and explains when no camera is available', async ({ page }) => {
  await stubMarket(page)
  await stubHistory(page, [])
  await register(page)
  await goTo(page, 'Market')
  await page.evaluate(() => {
    // Force the "no camera" path so the test is the same on every machine
    navigator.mediaDevices.getUserMedia = () => Promise.reject(Object.assign(new Error('x'), { name: 'NotFoundError' }))
  })
  await page.getByRole('main').getByRole('button', { name: 'Scan with camera' }).click()
  const dialog = page.getByRole('dialog', { name: 'Scan a barcode' })
  await expect(dialog.getByRole('alert')).toContainText('No camera was found')
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toBeHidden()
})

test('profit drawer, then save to research with quantity, source and details', async ({ page }) => {
  await stubMarket(page)
  await stubHistory(page, [])
  await register(page)
  await goTo(page, 'Market')
  const main = page.getByRole('main')

  await main.getByLabel('Search a product').fill('Polo Shirt')
  await main.getByLabel('Details (optional)').fill('Navy, size L')
  await main.getByRole('button', { name: 'Search', exact: true }).click()
  await main.getByRole('button', { name: 'Estimate profit' }).click()

  const drawer = page.getByRole('dialog', { name: 'Estimate profit' })
  await expect(drawer.getByLabel('Resale price (each)')).toHaveValue('120')
  await drawer.getByLabel('Purchase price (each)').fill('40')
  await drawer.getByLabel('Quantity').fill('2')
  await drawer.getByRole('button', { name: 'Calculate' }).click()
  // Resale 120, buy 40, no shipping: 80 each without fees; with the default 13.25% fee (15.90) it is 64.10
  const noFees = drawer.locator('div', { has: page.getByRole('heading', { name: 'Without marketplace fees' }) }).last()
  const withFees = drawer.locator('div', { has: page.getByRole('heading', { name: 'With marketplace fees' }) }).last()
  await expect(noFees.getByText('$80.00', { exact: true }).first()).toBeVisible()
  await expect(noFees.getByText('$160.00')).toBeVisible() // all 2
  await expect(withFees.getByText('$64.10')).toBeVisible()
  await expect(withFees.getByText('$128.20')).toBeVisible()
  await drawer.getByRole('button', { name: 'Save to research' }).click()

  const sheet = page.getByRole('dialog', { name: 'Save to research' })
  await expect(sheet.getByLabel('Product name')).toHaveValue('Polo Shirt')
  await expect(sheet.getByLabel('Details (optional)')).toHaveValue('Navy, size L')
  await expect(sheet.getByLabel('Quantity')).toHaveValue('2')
  await expect(sheet.getByLabel('Buy price (each)')).toHaveValue('40')
  await sheet.getByLabel('Category').fill('Clothing')
  await sheet.getByLabel('Website, app or store').fill('Goodwill')
  await sheet.getByRole('button', { name: 'Save research' }).click()

  await expect(page).toHaveURL(/\/research$/)
  await expect(main.getByRole('heading', { name: 'Polo Shirt' })).toBeVisible()
  await expect(main.getByText('Navy, size L')).toBeVisible()
  await expect(main.getByText('×2')).toBeVisible()
  await expect(main.getByText('Goodwill')).toBeVisible()
})
