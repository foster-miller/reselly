import { expect, test } from '@playwright/test'
import { goTo, login, logOut, register, stubMarket } from './helpers'

test('research flow: add, edit, price check, buy moves it to inventory, mark sold, delete', async ({ page }) => {
  await stubMarket(page)
  const email = await register(page)

  // Research: add with quantity and a source (name + link + address)
  await goTo(page, 'Research')
  await page.getByRole('button', { name: 'Add research' }).click()
  const form = page.getByRole('dialog', { name: 'Add research' })
  await form.getByLabel('Product name').fill('AirPods Pro')
  await form.getByLabel('Category').fill('Audio')
  await form.getByLabel('Quantity').fill('3')
  await form.getByLabel('Buy price (each)').fill('40')
  await form.getByLabel('Resale price (each)').fill('100')
  await form.getByLabel('Website, app or store').fill('Facebook Marketplace')
  await form.getByLabel('Link (optional)').fill('https://www.facebook.com/marketplace/item/123')
  await form.getByLabel('Address (optional)').fill('12 Main St')
  await form.getByRole('button', { name: 'Save research' }).click()

  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { name: 'AirPods Pro' })).toBeVisible()
  await expect(main.getByText('×3')).toBeVisible()
  await expect(main.getByText('$180.00')).toBeVisible() // (100 - 40) x 3
  await expect(main.getByText('Facebook Marketplace')).toBeVisible()
  await expect(main.getByText('12 Main St')).toBeVisible()
  await expect(main.getByRole('link', { name: /Open listing/ })).toHaveAttribute('href', /facebook\.com\/marketplace/)

  // Edit
  await main.getByRole('button', { name: 'Edit AirPods Pro' }).click()
  const edit = page.getByRole('dialog', { name: 'Edit research' })
  await edit.getByLabel('Product name').fill('AirPods Pro 2')
  await edit.getByRole('button', { name: 'Save changes' }).click()
  await expect(main.getByRole('heading', { name: 'AirPods Pro 2' })).toBeVisible()

  // Price check suggests the middle half of recent sold prices
  await main.getByRole('button', { name: 'Price check AirPods Pro 2' }).click()
  const check = page.getByRole('dialog', { name: 'Price check' })
  await expect(check.getByText('$110.00 – $130.00')).toBeVisible()
  await check.getByRole('button', { name: 'Close' }).click()

  // "I bought this": moves the entry from Research to Inventory with what was actually paid
  await main.getByRole('button', { name: 'I bought this: AirPods Pro 2' }).click()
  const buy = page.getByRole('dialog', { name: 'I bought this' })
  await expect(buy.getByLabel('Paid (each)')).toHaveValue('40.00')
  await expect(buy.getByLabel('Website, app or store')).toHaveValue('Facebook Marketplace')
  await buy.getByLabel('Paid (each)').fill('35')
  await buy.getByRole('button', { name: 'Move to inventory' }).click()
  await expect(main.getByText('No saved research yet')).toBeVisible()

  await goTo(page, 'Inventory')
  await expect(main.getByRole('heading', { name: 'AirPods Pro 2' })).toBeVisible()
  await expect(main.getByText('×3')).toBeVisible()
  await expect(main.getByText('Facebook Marketplace')).toBeVisible()
  await expect(main.getByText(/for \$35\.00 each/)).toBeVisible()

  // Mark sold: the sheet previews profit for the whole lot, (60 - 35) x 3
  await main.getByRole('button', { name: 'Mark sold: AirPods Pro 2' }).click()
  const sold = page.getByRole('dialog', { name: 'Mark sold' })
  await sold.getByLabel('Sold for (each)').fill('60')
  await expect(sold.getByText('$75.00')).toBeVisible()
  await sold.getByRole('button', { name: 'Mark sold' }).click()
  await expect(main.getByText('Sold', { exact: true })).toBeVisible()
  await expect(main.getByText('$75.00')).toBeVisible()

  // Status filter chips
  await page.getByRole('button', { name: 'Available' }).click()
  await expect(main.getByText('No matches')).toBeVisible()
  await page.getByRole('button', { name: 'Sold', exact: true }).click()
  await expect(main.getByRole('heading', { name: 'AirPods Pro 2' })).toBeVisible()
  await page.getByRole('button', { name: 'All' }).click()

  // Delete asks for confirmation
  await main.getByRole('button', { name: 'Delete AirPods Pro 2' }).click()
  await page.getByRole('dialog', { name: 'Delete this item?' }).getByRole('button', { name: 'Delete' }).click()
  await expect(main.getByText('No inventory yet')).toBeVisible()

  // Log out, then back in with the same account
  await logOut(page)
  await login(page, email)
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
})

test('inventory CRUD: add, edit, search and delete an item', async ({ page }) => {
  await register(page)
  await goTo(page, 'Inventory')
  const main = page.getByRole('main')

  await page.getByRole('button', { name: 'Add item' }).click()
  const form = page.getByRole('dialog', { name: 'Add item' })
  await form.getByLabel('Product name').fill('Game Boy')
  await form.getByLabel('Category').fill('Retro')
  await form.getByLabel('Purchase price (each)').fill('25')
  await form.getByLabel('Website, app or store').fill('Garage sale')
  await form.getByRole('button', { name: 'Add item' }).click()
  await expect(main.getByRole('heading', { name: 'Game Boy' })).toBeVisible()
  await expect(main.getByText('Garage sale')).toBeVisible()

  await main.getByRole('button', { name: 'Edit Game Boy' }).click()
  const edit = page.getByRole('dialog', { name: 'Edit item' })
  await edit.getByLabel('Product name').fill('Game Boy Color')
  await edit.getByRole('button', { name: 'Save changes' }).click()
  await expect(main.getByRole('heading', { name: 'Game Boy Color' })).toBeVisible()

  // Search matches the name or the source
  await page.getByLabel('Search inventory').fill('garage')
  await expect(main.getByRole('heading', { name: 'Game Boy Color' })).toBeVisible()
  await page.getByLabel('Search inventory').fill('zzz-no-match')
  await expect(main.getByText('No matches')).toBeVisible()
  await page.getByLabel('Search inventory').fill('')

  await main.getByRole('button', { name: 'Delete Game Boy Color' }).click()
  await page.getByRole('dialog', { name: 'Delete this item?' }).getByRole('button', { name: 'Delete' }).click()
  await expect(main.getByText('No inventory yet')).toBeVisible()
})

test('a bad source link is rejected with a message', async ({ page }) => {
  await register(page)
  await goTo(page, 'Research')
  await page.getByRole('button', { name: 'Add research' }).click()
  const form = page.getByRole('dialog', { name: 'Add research' })
  await form.getByLabel('Product name').fill('Thing')
  await form.getByLabel('Category').fill('Misc')
  await form.getByLabel('Buy price (each)').fill('1')
  await form.getByLabel('Resale price (each)').fill('2')
  // type="url" blocks most junk in the browser, so use a scheme it accepts but the server refuses
  await form.getByLabel('Link (optional)').fill('ftp://example.com/x')
  await form.getByRole('button', { name: 'Save research' }).click()
  await expect(form.getByText('http://')).toBeVisible()
})

test('wrong password shows an error and stays on the login page', async ({ page }) => {
  await login(page, 'nobody@example.com', 'not-the-password')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page).toHaveURL(/\/login$/)
})

test('signed-out visitors are sent to the login page', async ({ page }) => {
  await page.goto('/inventory')
  await expect(page).toHaveURL(/\/login$/)
})

test('navigation reaches every page', async ({ page }) => {
  await register(page)
  for (const [link, url] of [['Market', /\/market$/], ['Research', /\/research$/], ['Inventory', /\/inventory$/], ['Account', /\/account$/], ['Dashboard', /\/$/]]) {
    await goTo(page, link)
    await expect(page).toHaveURL(url)
  }
})

test('dark mode toggle switches the theme and is remembered after reload', async ({ page }) => {
  await register(page)
  await page.getByRole('button', { name: 'Switch to dark mode' }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.getByRole('button', { name: 'Switch to light mode' }).click()
  await expect(page.locator('html')).not.toHaveClass(/dark/)
})
