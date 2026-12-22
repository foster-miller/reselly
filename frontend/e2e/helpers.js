// Shared helpers for the E2E specs. Locators use roles/placeholders so they survive styling changes.
export const PASSWORD = 'Str0ng-pass-123'

export const uniqueEmail = () => `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`

export async function register(page, email = uniqueEmail()) {
  await page.goto('/register')
  await page.getByPlaceholder('Email').fill(email)
  await page.getByPlaceholder('Password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Register' }).click()
  await page.getByRole('heading', { name: 'Saved Research' }).waitFor()
  return email
}

// Scope locators to one page section by its heading.
export const section = (page, heading) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: heading }) })
