import { expect, test } from '@playwright/test'
import { goTo, register } from './helpers'

test('dashboard quick actions open the add forms and the recent lists follow', async ({ page }) => {
  await register(page)
  const main = page.getByRole('main')
  await expect(main.getByText('Nothing here yet')).toBeVisible()

  // Quick action: Add research opens the form straight away
  await main.getByRole('link', { name: 'Add research' }).click()
  await expect(page).toHaveURL(/\/research$/) // the ?new=1 flag is removed once used
  const research = page.getByRole('dialog', { name: 'Add research' })
  await research.getByLabel('Product name').fill('Polo Shirt')
  await research.getByLabel('Details (optional)').fill('Navy, size L')
  await research.getByLabel('Category').fill('Clothing')
  await research.getByLabel('Quantity').fill('2')
  await research.getByLabel('Buy price (each)').fill('5')
  await research.getByLabel('Resale price (each)').fill('25')
  await research.getByRole('button', { name: 'Save research' }).click()
  await expect(main.getByRole('heading', { name: 'Polo Shirt' })).toBeVisible()

  // Quick action: Add inventory item
  await goTo(page, 'Dashboard')
  await main.getByRole('link', { name: 'Add inventory item' }).click()
  const item = page.getByRole('dialog', { name: 'Add item' })
  await item.getByLabel('Product name').fill('Game Boy')
  await item.getByLabel('Category').fill('Retro')
  await item.getByLabel('Purchase price (each)').fill('25')
  await item.getByRole('button', { name: 'Add item' }).click()
  await expect(main.getByRole('heading', { name: 'Game Boy' })).toBeVisible()

  // Dashboard now lists both, with a link on to the full pages
  await goTo(page, 'Dashboard')
  const recent = main.getByRole('region', { name: 'Recent research' })
  await expect(recent.getByText('Polo Shirt')).toBeVisible()
  await expect(recent.getByText('Navy, size L')).toBeVisible()
  await expect(recent.getByText('$40.00')).toBeVisible() // (25 - 5) x 2
  const stock = main.getByRole('region', { name: 'In stock' })
  await expect(stock.getByText('Game Boy')).toBeVisible()
  await expect(stock.getByText('$25.00')).toBeVisible()
  await recent.getByRole('link', { name: /View all/ }).click()
  await expect(page).toHaveURL(/\/research$/)
})

test('dashboard shows a retry when it cannot load', async ({ page }) => {
  await register(page)
  let fail = true
  await page.route('**/api/v1/dashboard/**', (route) => (fail ? route.fulfill({ status: 500, json: {} }) : route.continue()))
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Could not load your dashboard')
  fail = false
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText('Nothing here yet')).toBeVisible()
})
