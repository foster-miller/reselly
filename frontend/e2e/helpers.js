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

// Stub the market endpoints so specs never spend real eBay / SoldComps quota
export async function stubMarket(page) {
  const stats = (median, min, max, p25, p75) => ({ count: 3, min, max, median, average: median, p25, p75 })
  const listings = (...prices) => prices.map((price, i) => ({ title: `Comparable listing ${i + 1}`, price, currency: 'USD', condition: 'Used', url: 'https://example.com/x', image: null, sold_date: null }))
  await page.route('**/api/v1/market/search/**', (route) =>
    route.fulfill({
      json: {
        query: 'stub',
        sold: { listings: listings(100, 120, 140), stats: stats(120, 100, 140, 110, 130) },
        active: { listings: listings(130, 150, 170), stats: stats(150, 130, 170, 140, 160) },
      },
    })
  )
  await page.route('**/api/v1/market/status/**', (route) =>
    route.fulfill({ json: { mock: false, providers: { ebay: true, soldcomps: true, upcitemdb: true } } })
  )
}
