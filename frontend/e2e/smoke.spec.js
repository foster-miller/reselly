import { expect, test } from '@playwright/test'
import { goTo, login, logOut, register, section } from './helpers'

test('user can register, manage research and inventory, log out and back in', async ({ page }) => {
  const email = await register(page)

  // Saved Research: create (estimated profit = resale - target), edit, delete
  await goTo(page, 'Research')
  const research = section(page, 'Saved Research')
  await research.getByPlaceholder('Product name').fill('Nintendo Switch')
  await research.getByPlaceholder('Category').fill('Consoles')
  await research.getByPlaceholder('Target purchase price').fill('40')
  await research.getByPlaceholder('Expected resale price').fill('100')
  await research.getByRole('button', { name: 'Save research' }).click()
  await expect(research.getByText('Nintendo Switch')).toBeVisible()
  await expect(research.getByText('$60.00')).toBeVisible()

  await research.getByRole('button', { name: 'Edit' }).click()
  await research.getByPlaceholder('Product name').fill('Switch OLED')
  await research.getByRole('button', { name: 'Save changes' }).click()
  await expect(research.getByText('Switch OLED')).toBeVisible()

  await research.getByRole('button', { name: 'Delete' }).click()
  await expect(research.getByText('No saved research yet.')).toBeVisible()

  // Inventory: create, edit, delete
  await goTo(page, 'Inventory')
  const inventory = section(page, 'Inventory')
  await inventory.getByPlaceholder('Product name').fill('Game Boy')
  await inventory.getByPlaceholder('Category').fill('Retro')
  await inventory.getByPlaceholder('Purchase price').fill('25')
  await inventory.getByLabel('Date purchased').fill('2026-12-01')
  await inventory.getByRole('button', { name: 'Add item' }).click()
  await expect(inventory.getByText('Game Boy')).toBeVisible()

  await inventory.getByRole('button', { name: 'Edit' }).click()
  await inventory.getByPlaceholder('Product name').fill('Game Boy Color')
  await inventory.getByRole('button', { name: 'Save changes' }).click()
  await expect(inventory.getByText('Game Boy Color')).toBeVisible()

  await inventory.getByRole('button', { name: 'Delete' }).click()
  await expect(inventory.getByText('Game Boy Color')).toHaveCount(0)

  // Log out, then log back in with the same account
  await logOut(page)
  await login(page, email)
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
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
