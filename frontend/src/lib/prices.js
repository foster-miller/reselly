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
