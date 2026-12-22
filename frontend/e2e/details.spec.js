import { expect, test } from '@playwright/test'
import { goTo, register } from './helpers'

test('details: saved on research, carried into inventory on purchase, editable and searchable', async ({ page }) => {
  await register(page)
  const main = page.getByRole('main')

  // Research with details
  await goTo(page, 'Research')
  await page.getByRole('button', { name: 'Add research' }).click()
  const form = page.getByRole('dialog', { name: 'Add research' })
  await form.getByLabel('Product name').fill('Polo Shirt')
  await form.getByLabel('Details (optional)').fill('Navy, size L')
  await form.getByLabel('Category').fill('Clothing')
  await form.getByLabel('Buy price (each)').fill('5')
  await form.getByLabel('Resale price (each)').fill('25')
  await form.getByRole('button', { name: 'Save research' }).click()
  await expect(main.getByText('Navy, size L')).toBeVisible()

  // Search finds it by details only
  await page.getByLabel('Search research').fill('navy')
  await expect(main.getByRole('heading', { name: 'Polo Shirt' })).toBeVisible()
  await page.getByLabel('Search research').fill('zzz-no-match')
  await expect(main.getByText('No matches')).toBeVisible()
  await page.getByLabel('Search research').fill('')

  // Buying moves it to inventory with the details intact
  await main.getByRole('button', { name: 'I bought this: Polo Shirt' }).click()
  await page.getByRole('dialog', { name: 'I bought this' }).getByRole('button', { name: 'Move to inventory' }).click()
  await goTo(page, 'Inventory')
  await expect(main.getByRole('heading', { name: 'Polo Shirt' })).toBeVisible()
  await expect(main.getByText('Navy, size L')).toBeVisible()

  // Edit the details in inventory
  await main.getByRole('button', { name: 'Edit Polo Shirt' }).click()
  const edit = page.getByRole('dialog', { name: 'Edit item' })
  await expect(edit.getByLabel('Details (optional)')).toHaveValue('Navy, size L')
  await edit.getByLabel('Details (optional)').fill('Red, size M')
  await edit.getByRole('button', { name: 'Save changes' }).click()
  await expect(main.getByText('Red, size M')).toBeVisible()
  await expect(main.getByText('Navy, size L')).toHaveCount(0)
})

test('details: optional on a new inventory item', async ({ page }) => {
  await register(page)
  await goTo(page, 'Inventory')
  await page.getByRole('button', { name: 'Add item' }).click()
  const form = page.getByRole('dialog', { name: 'Add item' })
  await form.getByLabel('Product name').fill('Mug')
  await form.getByLabel('Category').fill('Home')
  await form.getByLabel('Purchase price (each)').fill('2')
  await form.getByRole('button', { name: 'Add item' }).click()
  await expect(page.getByRole('main').getByRole('heading', { name: 'Mug' })).toBeVisible()
})
