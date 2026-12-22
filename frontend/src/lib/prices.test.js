import { describe, expect, it } from 'vitest'
import { lotProfit, suggestedRange } from './prices'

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
