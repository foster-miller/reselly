import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { goTo, register, stubMarket } from './helpers'

// Axe findings fail the test by default. Set A11Y_ENFORCE=0 only to explore without failing.
const ENFORCE = process.env.A11Y_ENFORCE !== '0'
const FAILING = ['critical', 'serious', 'moderate']

async function violations(page) {
  const { violations: found } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  return found
    .filter((v) => FAILING.includes(v.impact))
    .map((v) => `${v.id} (${v.impact}): ${v.help} [${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}]`)
}

const hasHorizontalScroll = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)

async function check(page) {
  expect(await hasHorizontalScroll(page), 'page scrolls sideways').toBe(false)
  const found = await violations(page)
  if (ENFORCE) expect(found).toEqual([])
  else found.forEach((v) => test.info().annotations.push({ type: 'a11y', description: v }))
}

const SIGNED_IN_PAGES = ['/', '/market', '/research', '/inventory', '/account']

for (const theme of ['light', 'dark']) {
  test.describe(`${theme} theme, 360px wide`, () => {
    test.use({ viewport: { width: 360, height: 740 } })
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme)
    })

    test('login and register pages', async ({ page }) => {
      for (const path of ['/login', '/register']) {
        await page.goto(path)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await check(page)
      }
    })

    test('research and inventory with data and open sheets', async ({ page }) => {
      await stubMarket(page)
      await register(page)
      await goTo(page, 'Research')
      await page.getByRole('button', { name: 'Add research' }).click()
      await check(page) // the add form sheet
      const form = page.getByRole('dialog', { name: 'Add research' })
      await form.getByLabel('Product name').fill('AirPods Pro with a really long product name that has to wrap on a phone')
      await form.getByLabel('Category').fill('Audio')
      await form.getByLabel('Quantity').fill('3')
      await form.getByLabel('Buy price (each)').fill('40')
      await form.getByLabel('Resale price (each)').fill('100')
      await form.getByLabel('Website, app or store').fill('Facebook Marketplace')
      await form.getByLabel('Link (optional)').fill('https://www.facebook.com/marketplace/item/1234567890123456789')
      await form.getByLabel('Address (optional)').fill('A very long street address, Springfield, Illinois 62701')
      await form.getByRole('button', { name: 'Save research' }).click()
      await expect(page.getByRole('main').getByRole('heading', { name: /^AirPods Pro with/ })).toBeVisible()
      await check(page) // a card with every field filled
      await page.getByRole('button', { name: /^Price check/ }).click()
      await expect(page.getByText('Suggested listing range')).toBeVisible()
      await check(page)
      await page.getByRole('button', { name: 'Close' }).click()
      await page.getByRole('button', { name: /^I bought this/ }).click()
      await check(page) // the buy sheet
      await page.getByRole('button', { name: 'Move to inventory' }).click()
      await goTo(page, 'Inventory')
      await expect(page.getByRole('main').getByRole('heading', { name: /^AirPods Pro with/ })).toBeVisible()
      await check(page)
      // Listings on the card (long names must wrap) and their form sheet
      await page.getByRole('button', { name: /^Add listing for/ }).click()
      const listing = page.getByRole('dialog', { name: 'Add listing' })
      await listing.getByLabel('Where is it listed?').fill('A marketplace with a very long name that has to wrap on a phone screen')
      await listing.getByLabel('Listed price (each)').fill('99')
      await listing.getByLabel('Link (optional)').fill('https://example.com/a/very/long/path/to/a/listing/page/that/keeps/going/and/going/1234567890')
      await check(page) // the listing form sheet
      await listing.getByRole('button', { name: 'Add listing' }).click()
      await expect(page.getByText(/Best:/)).toBeVisible()
      await check(page) // a card with a listing
      await page.getByRole('button', { name: /^Mark sold/ }).click()
      await check(page) // the mark sold sheet, with the listing choice
      await page.getByRole('button', { name: 'Close' }).click()
      await goTo(page, 'Dashboard')
      await expect(page.getByRole('heading', { name: 'In stock' })).toBeVisible()
      await check(page) // the dashboard with data and both recent lists
    })

    test('market results, profit drawer and save sheet', async ({ page }) => {
      await stubMarket(page)
      await register(page)
      await goTo(page, 'Market')
      await page.getByRole('main').getByLabel('Search a product').fill('Nintendo Switch')
      await page.getByRole('main').getByRole('button', { name: 'Search', exact: true }).click()
      await expect(page.getByText('Suggested listing range')).toBeVisible()
      await check(page) // results with filters
      await page.getByRole('button', { name: 'Estimate profit' }).click()
      await check(page) // the profit drawer
      await page.getByRole('button', { name: 'Close' }).click()
      await page.getByRole('main').getByRole('button', { name: 'Save to research' }).click()
      await check(page) // the save sheet
    })

    test('every signed-in page', async ({ page }) => {
      await register(page)
      for (const path of SIGNED_IN_PAGES) {
        await page.goto(path)
        await expect(page.getByRole('main')).toBeVisible()
        await check(page)
      }
    })
  })
}
