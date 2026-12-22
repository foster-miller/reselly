import { describe, expect, it } from 'vitest'
import { NO_FILTERS, applyFilters, lotProfit, priceStats, suggestedRange } from './prices'

const stats = (count, p25, p75, median) => ({ stats: { count, p25, p75, median } })

describe('suggestedRange', () => {
  it('uses the middle half of recent sold prices', () => {
    const result = { sold: stats(24, 110, 140, 125), active: stats(31, 140, 190, 150) }
    expect(suggestedRange(result)).toEqual({ low: 110, high: 140, median: 125, count: 24, basedOn: 'sold' })
  })

  it('falls back to current listings when nothing sold', () => {
    expect(suggestedRange({ sold: stats(0, null, null, null), active: stats(9, 80, 99, 90) })).toMatchObject({ low: 80, high: 99, basedOn: 'active' })
    expect(suggestedRange({ sold: null, active: stats(9, 80, 99, 90) })).toMatchObject({ basedOn: 'active', count: 9 })
  })

  it('returns null when there is no price data', () => {
    expect(suggestedRange({ sold: stats(0, null, null, null), active: null })).toBeNull()
    expect(suggestedRange(null)).toBeNull()
  })
})

describe('lotProfit', () => {
  it('multiplies the per-unit margin by quantity', () => {
    expect(lotProfit('50', '30', 3)).toBe(60)
    expect(lotProfit(10, 25, 2)).toBe(-30)
  })
})

describe('comp filtering', () => {
  const listings = [
    { title: 'Switch OLED white', price: 200 },
    { title: 'Switch OLED red', price: 220 },
    { title: 'Switch Lite for parts', price: 60 },
    { title: 'Switch OLED neon', price: 240 },
  ]
  const result = { sold: { listings, stats: priceStats(listings) }, active: null }

  it('recomputes stats like the backend (interpolated percentiles)', () => {
    expect(priceStats([{ price: 10 }, { price: 20 }, { price: 30 }, { price: 40 }])).toEqual({
      count: 4, min: 10, max: 40, average: 25, median: 25, p25: 17.5, p75: 32.5,
    })
    expect(priceStats([]).count).toBe(0)
  })

  it('excludes ticked-off listings and keeps a count', () => {
    const out = applyFilters(result, { ...NO_FILTERS, excluded: [2] })
    expect(out.sold.stats).toMatchObject({ count: 3, min: 200, max: 240, median: 220 })
    expect(out.sold.total).toBe(4)
    expect(out.sold.listings[2].kept).toBe(false)
  })

  it('applies must-include and exclude words, case-insensitively', () => {
    expect(applyFilters(result, { ...NO_FILTERS, must: 'OLED' }).sold.stats.count).toBe(3)
    expect(applyFilters(result, { ...NO_FILTERS, must: 'oled', not: 'red, neon' }).sold.stats.count).toBe(1)
    expect(applyFilters(result, { ...NO_FILTERS, not: 'parts' }).sold.stats.min).toBe(200)
  })

  it('handles empty results and no data', () => {
    expect(applyFilters(result, { ...NO_FILTERS, must: 'zzz' }).sold.stats.count).toBe(0)
    expect(applyFilters(result, NO_FILTERS).active).toBeNull()
    expect(applyFilters(null, NO_FILTERS)).toBeNull()
  })
})
