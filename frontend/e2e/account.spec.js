import { expect, test } from '@playwright/test'
import { goTo, login, logOut, PASSWORD, register } from './helpers'

const NEW_PASSWORD = 'Another-Str0ng-pass-9'

test('user can change their password and sign in with the new one', async ({ page }) => {
  const email = await register(page)
  await goTo(page, 'Account')
  await page.getByLabel('Current password').fill(PASSWORD)
  await page.getByLabel('New password', { exact: true }).fill(NEW_PASSWORD)
  await page.getByLabel('Confirm new password').fill(NEW_PASSWORD)
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByText('Password changed')).toBeVisible()

  await logOut(page)
  await login(page, email, PASSWORD) // the old password no longer works
  await expect(page.getByRole('alert')).toBeVisible()
  await login(page, email, NEW_PASSWORD)
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
})

test('weak or mismatched new passwords are rejected', async ({ page }) => {
  await register(page)
  await goTo(page, 'Account')
  await page.getByLabel('Current password').fill(PASSWORD)
  await page.getByLabel('New password', { exact: true }).fill('12345678')
  await page.getByLabel('Confirm new password').fill('12345678')
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByRole('alert')).toBeVisible()

  await page.getByLabel('New password', { exact: true }).fill(NEW_PASSWORD)
  await page.getByLabel('Confirm new password').fill('something-else-entirely')
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByText('do not match')).toBeVisible()
})

test('user can delete their account after confirming their password', async ({ page }) => {
  const email = await register(page)
  await goTo(page, 'Account')
  await page.getByRole('button', { name: 'Delete my account' }).click()
  const dialog = page.getByRole('dialog', { name: 'Delete your account?' })

  await dialog.getByLabel('Password').fill('wrong-password')
  await dialog.getByRole('button', { name: 'Delete forever' }).click()
  await expect(dialog.getByRole('alert')).toBeVisible() // wrong password: nothing deleted

  await dialog.getByLabel('Password').fill(PASSWORD)
  await dialog.getByRole('button', { name: 'Delete forever' }).click()
  await expect(page).toHaveURL(/\/login$/)

  await login(page, email)
  await expect(page.getByRole('alert')).toBeVisible() // the account is gone
})
