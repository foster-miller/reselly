import { expect, test } from '@playwright/test'
import { goTo, register } from './helpers'

test('listings: several sites, each with its own fee, best one on the card, sell from a listing', async ({ page }) => {
  await register(page)
  await goTo(page, 'Inventory')
  const main = page.getByRole('main')

  // An item bought at $40 each, quantity 2
  await page.getByRole('button', { name: 'Add item' }).click()
  const form = page.getByRole('dialog', { name: 'Add item' })
  await form.getByLabel('Product name').fill('Game Console')
  await form.getByLabel('Category').fill('Games')
  await form.getByLabel('Quantity').fill('2')
  await form.getByLabel('Purchase price (each)').fill('40')
  await form.getByRole('button', { name: 'Add item' }).click()
  await expect(main.getByRole('heading', { name: 'Game Console' })).toBeVisible()
  await expect(main.getByText('Not listed anywhere yet')).toBeVisible()

  // Facebook Marketplace: the fee fills in as 0%
  await main.getByRole('button', { name: 'Add listing for Game Console' }).click()
  const add = page.getByRole('dialog', { name: 'Add listing' })
  await add.getByLabel('Where is it listed?').fill('Facebook Marketplace')
  await expect(add.getByLabel('Site fee (%)')).toHaveValue('0')
  await add.getByLabel('Listed price (each)').fill('100')
  await expect(add.getByText(/for all 2/)).toContainText('$120.00') // (100 - 40) x 2
  await add.getByRole('button', { name: 'Add listing' }).click()
  await expect(main.getByText(/Best:/)).toContainText('Facebook Marketplace')

  // eBay: 13.25% fee, $5 shipping -> (120 - 15.90 - 5 - 40) x 2 = $118.20
  await main.getByRole('button', { name: 'Add listing for Game Console' }).click()
  const ebay = page.getByRole('dialog', { name: 'Add listing' })
  await ebay.getByLabel('Where is it listed?').fill('eBay')
  await expect(ebay.getByLabel('Site fee (%)')).toHaveValue('13.25')
  await ebay.getByLabel('Listed price (each)').fill('120')
  await ebay.getByLabel('Shipping (each)').fill('5')
  await ebay.getByRole('button', { name: 'Add listing' }).click()
  await expect(main.getByText('$118.20', { exact: true })).toBeVisible()
  await expect(main.getByText('$120.00', { exact: true }).first()).toBeVisible()
  await expect(main.getByText(/Best:/)).toContainText('Facebook Marketplace') // $120.00 beats $118.20

  // Editing the fee by hand sticks: an unusual 20% on eBay at $200 -> (200 - 40 - 5 - 40) x 2 = $230.00
  await main.getByRole('button', { name: 'Edit eBay listing' }).click()
  const edit = page.getByRole('dialog', { name: 'Edit listing' })
  await edit.getByLabel('Listed price (each)').fill('200')
  await edit.getByLabel('Site fee (%)').fill('20')
  await edit.getByRole('button', { name: 'Save listing' }).click()
  await expect(main.getByText(/Best:/)).toContainText('eBay')
  await expect(main.getByText(/Best:/)).toContainText('$230.00')

  // Remove the Facebook listing
  await main.getByRole('button', { name: 'Remove Facebook Marketplace listing' }).click()
  await page.getByRole('dialog', { name: 'Remove this listing?' }).getByRole('button', { name: 'Remove' }).click()
  await expect(main.getByRole('button', { name: 'Edit Facebook Marketplace listing' })).toHaveCount(0)

  // Mark sold from the eBay listing: price and site are filled in
  await main.getByRole('button', { name: 'Mark sold: Game Console' }).click()
  const sold = page.getByRole('dialog', { name: 'Mark sold' })
  await sold.getByLabel('Sold on one of your listings?').selectOption({ label: 'eBay at $200.00' })
  await expect(sold.getByLabel('Sold for (each)')).toHaveValue('200.00')
  await expect(sold.getByLabel('Sold on (optional)')).toHaveValue('eBay')
  await expect(sold.getByText(/after eBay's 20% fee/)).toBeVisible()
  await sold.getByRole('button', { name: 'Mark sold' }).click()
  await expect(main.getByText(/sold for \$200\.00 each on eBay/)).toBeVisible()
  await expect(main.getByText('Not listed anywhere yet')).toHaveCount(0)
})

test('listings: a bad link is rejected with a message', async ({ page }) => {
  await register(page)
  await goTo(page, 'Inventory')
  await page.getByRole('button', { name: 'Add item' }).click()
  const form = page.getByRole('dialog', { name: 'Add item' })
  await form.getByLabel('Product name').fill('Lamp')
  await form.getByLabel('Category').fill('Home')
  await form.getByLabel('Purchase price (each)').fill('5')
  await form.getByRole('button', { name: 'Add item' }).click()
  await page.getByRole('button', { name: 'Add listing for Lamp' }).click()
  const add = page.getByRole('dialog', { name: 'Add listing' })
  await add.getByLabel('Where is it listed?').fill('Garage sale')
  await add.getByLabel('Listed price (each)').fill('20')
  await add.getByLabel('Link (optional)').fill('javascript:alert(1)')
  await add.getByRole('button', { name: 'Add listing' }).click()
  await expect(add.getByText(/valid URL|http/i)).toBeVisible()
})
