// Suggested listing range: the middle half (25th to 75th percentile) of recent SOLD prices, which ignores a few
// unusually cheap or pricey listings such as special editions. With no sold data it falls back to the middle half
// of current listings (asking prices, usually a bit higher than what things sell for).
export function suggestedRange(result) {
  const pick = (section) => {
    const stats = section?.stats
    return stats && stats.count > 0 && stats.p25 != null && stats.p75 != null ? stats : null
  }
  const sold = pick(result?.sold)
  const stats = sold ?? pick(result?.active)
  if (!stats) return null
  return { low: Number(stats.p25), high: Number(stats.p75), median: Number(stats.median), count: stats.count, basedOn: sold ? 'sold' : 'active' }
}

// Profit for a whole lot at a given per-unit price (before marketplace fees and shipping)
export const lotProfit = (unitPrice, unitCost, quantity) => (Number(unitPrice) - Number(unitCost)) * Number(quantity)

export const todayISO = () => new Date().toLocaleDateString('en-CA')

// ---- Comp filtering: drop listings that are not true comparables, then recompute the stats client-side ----
const round2 = (n) => Math.round(n * 100) / 100

function percentile(sorted, fraction) {
  const position = (sorted.length - 1) * fraction
  const lower = Math.floor(position)
  const upper = Math.min(lower + 1, sorted.length - 1)
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower)
}

// Same numbers as the backend's price_stats (count, min, max, average, median, p25, p75)
export function priceStats(listings) {
  const prices = listings.map((l) => Number(l.price)).filter((p) => p > 0).sort((a, b) => a - b)
  if (!prices.length) return { count: 0, min: null, max: null, average: null, median: null, p25: null, p75: null }
  const mid = Math.floor(prices.length / 2)
  const median = prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2
  return {
    count: prices.length,
    min: round2(prices[0]),
    max: round2(prices[prices.length - 1]),
    average: round2(prices.reduce((a, b) => a + b, 0) / prices.length),
    median: round2(median),
    p25: round2(percentile(prices, 0.25)),
    p75: round2(percentile(prices, 0.75)),
  }
}

// "red, 64gb" -> ['red', '64gb']
export const parseWords = (text) =>
  String(text ?? '')
    .toLowerCase()
    .split(/[,\n]/)
    .map((w) => w.trim())
    .filter(Boolean)

export const NO_FILTERS = { excluded: [], must: '', not: '' }

export const hasFilters = (f) => f.excluded.length > 0 || parseWords(f.must).length > 0 || parseWords(f.not).length > 0

// Is this listing used? `index` is its position in the original list (the key for unticked checkboxes).
export function listingKept(listing, index, filters) {
  if (filters.excluded.includes(index)) return false
  const title = String(listing.title ?? '').toLowerCase()
  if (!parseWords(filters.must).every((w) => title.includes(w))) return false
  return !parseWords(filters.not).some((w) => title.includes(w))
}

// A copy of one section ({listings, stats}) with stats computed from the kept listings only,
// and every listing tagged with `kept`/`index` so the UI can render a checkbox for it.
export function filterSection(section, filters) {
  if (!section) return section
  const listings = section.listings.map((l, index) => ({ ...l, index, kept: listingKept(l, index, filters) }))
  return { ...section, listings, stats: priceStats(listings.filter((l) => l.kept)), total: listings.length }
}

export const applyFilters = (result, filters) =>
  result ? { ...result, sold: filterSection(result.sold, filters), active: filterSection(result.active, filters) } : result
