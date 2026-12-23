import { describe, expect, it } from 'vitest'
import { bestListing, feeForSite, listingProfit } from './fees'

describe('feeForSite', () => {
  it('knows typical sites regardless of capitalization and spacing', () => {
    expect(feeForSite('Facebook Marketplace')).toBe(0)
    expect(feeForSite('  EBAY ')).toBe(13.25)
    expect(feeForSite('offerup')).toBe(0)
  })

  it('returns null for unknown or empty sites', () => {
    expect(feeForSite('My Garage')).toBeNull()
    expect(feeForSite('')).toBeNull()
    expect(feeForSite(undefined)).toBeNull()
  })
})

describe('listingProfit', () => {
  it('has no fee for a 0% site', () => {
    expect(listingProfit({ price: 100, feePercent: 0, shipping: 0 }, 40, 2)).toEqual({ fee: 0, each: 60, lot: 120 })
  })

  it('takes the fee from the sale price, then shipping and cost, then scales by quantity', () => {
    // fee 120 x 13.25% = 15.90; 120 - 15.90 - 5 - 40 = 59.10 each
    expect(listingProfit({ price: 120, feePercent: 13.25, shipping: 5 }, 40, 2)).toEqual({ fee: 15.9, each: 59.1, lot: 118.2 })
  })

  it('can be a loss and tolerates empty inputs', () => {
    expect(listingProfit({ price: 30, feePercent: 10, shipping: 0 }, 40, 1).each).toBe(-13)
    expect(listingProfit({ price: '', feePercent: '', shipping: '' }, 40, 1).each).toBe(-40)
  })
})

describe('bestListing', () => {
  it('picks the highest potential profit', () => {
    const rows = [{ id: 1, potential_profit: '60.00' }, { id: 2, potential_profit: '118.20' }, { id: 3, potential_profit: '-5.00' }]
    expect(bestListing(rows).id).toBe(2)
    expect(bestListing([])).toBeNull()
  })
})
