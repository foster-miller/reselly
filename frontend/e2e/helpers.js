// Shared helpers for the E2E specs. Locators use roles and labels so they survive styling changes.
export const PASSWORD = 'Str0ng-pass-123'

export const uniqueEmail = () => `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`

export async function register(page, email = uniqueEmail(), password = PASSWORD) {
  await page.goto('/register')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Register' }).click()
  await page.getByRole('heading', { name: 'Dashboard' }).waitFor()
  return email
}

export async function login(page, email, password = PASSWORD) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Log in' }).click()
}

// Works at both layouts: the sidebar (desktop) or the bottom tab bar (phone), whichever is visible
export const goTo = (page, name) => page.getByRole('link', { name, exact: true }).click()

// The Log out button on the Account page (the desktop sidebar has another one outside <main>)
export async function logOut(page) {
  await goTo(page, 'Account')
  await page.getByRole('main').getByRole('button', { name: 'Log out' }).click()
  await page.getByRole('heading', { name: 'Welcome back' }).waitFor()
}

// Scope locators to one page section by its heading.
export const section = (page, heading) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: heading }) })
