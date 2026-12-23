// Typical marketplace fees as a percent of the sale price. These only pre-fill the fee box on a listing
// (the user can overwrite it), and each saved listing keeps its own number, so changing this table never
// changes existing listings. Local-pickup sites charge nothing.
export const SITE_FEES = [
  ['Facebook Marketplace', 0],
  ['OfferUp', 0],
  ['Craigslist', 0],
  ['Nextdoor', 0],
  ['eBay', 13.25],
  ['Mercari', 10],
  ['Poshmark', 20],
]

// Fee percent for a known site name (any capitalization), or null when the site is not in the table
export function feeForSite(name) {
  const wanted = String(name ?? '').trim().toLowerCase()
  const found = SITE_FEES.find(([site]) => site.toLowerCase() === wanted)
  return found ? found[1] : null
}

const cents = (n) => Math.round((n + Number.EPSILON) * 100) / 100

// Live preview of a listing: the fee is a share of the sale price, then shipping and cost come off (per unit),
// times the quantity for the whole lot. The server calculates the saved numbers the same way.
export function listingProfit({ price, feePercent, shipping }, unitCost, quantity) {
  const sale = Number(price) || 0
  const fee = cents((sale * (Number(feePercent) || 0)) / 100)
  const each = cents(sale - fee - (Number(shipping) || 0) - Number(unitCost))
  return { fee, each, lot: cents(each * Number(quantity || 1)) }
}

// The listing with the highest potential profit (null when there are none)
export const bestListing = (listings) =>
  listings.reduce((best, l) => (best === null || Number(l.potential_profit) > Number(best.potential_profit) ? l : best), null)
