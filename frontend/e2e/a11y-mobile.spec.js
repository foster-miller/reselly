import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { register } from './helpers'

// Axe findings fail the test by default. Set A11Y_ENFORCE=0 only to explore without failing.
const ENFORCE = process.env.A11Y_ENFORCE !== '0'
const FAILING = ['critical', 'serious', 'moderate']

async function violations(page) {
  const { violations: found } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  return found
    .filter((v) => FAILING.includes(v.impact))
    .map((v) => `${v.id} (${v.impact}): ${v.help} [${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}]`)
}

const hasHorizontalScroll = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)

async function check(page) {
  expect(await hasHorizontalScroll(page), 'page scrolls sideways').toBe(false)
  const found = await violations(page)
  if (ENFORCE) expect(found).toEqual([])
  else found.forEach((v) => test.info().annotations.push({ type: 'a11y', description: v }))
}

const SIGNED_IN_PAGES = ['/', '/market', '/research', '/inventory', '/account']

for (const theme of ['light', 'dark']) {
  test.describe(`${theme} theme, 360px wide`, () => {
    test.use({ viewport: { width: 360, height: 740 } })
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme)
    })

    test('login and register pages', async ({ page }) => {
      for (const path of ['/login', '/register']) {
        await page.goto(path)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await check(page)
      }
    })

    test('every signed-in page', async ({ page }) => {
      await register(page)
      for (const path of SIGNED_IN_PAGES) {
        await page.goto(path)
        await expect(page.getByRole('main')).toBeVisible()
        await check(page)
      }
    })
  })
}
