import { expect, test } from '@playwright/test'
import { PASSWORD, register, section } from './helpers'

test('user can register, manage research and inventory, log out and back in', async ({ page }) => {
  const email = await register(page)

  // Saved Research: create (estimated profit = resale - target), edit, delete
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
  const inventory = section(page, 'Inventory')
  await inventory.getByPlaceholder('Product name').fill('Game Boy')
  await inventory.getByPlaceholder('Category').fill('Retro')
  await inventory.getByPlaceholder('Purchase price').fill('25')
  await inventory.locator('input[type="date"]').fill('2026-12-01')
  await inventory.getByRole('button', { name: 'Add item' }).click()
  await expect(inventory.getByText('Game Boy')).toBeVisible()

  await inventory.getByRole('button', { name: 'Edit' }).click()
  await inventory.getByPlaceholder('Product name').fill('Game Boy Color')
  await inventory.getByRole('button', { name: 'Save changes' }).click()
  await expect(inventory.getByText('Game Boy Color')).toBeVisible()

  await inventory.getByRole('button', { name: 'Delete' }).click()
  await expect(inventory.getByText('Game Boy Color')).toHaveCount(0)

  // Log out, then log back in with the same account
  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible()
  await page.getByPlaceholder('Email').fill(email)
  await page.getByPlaceholder('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByRole('heading', { name: 'Saved Research' })).toBeVisible()
})

test('wrong password shows an error and stays on the login page', async ({ page }) => {
  await page.goto('/login')
  await page.getByPlaceholder('Email').fill('nobody@example.com')
  await page.getByPlaceholder('Password').fill('not-the-password')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.locator('p.text-red-600')).toBeVisible()
  await expect(page).toHaveURL(/\/login$/)
})
