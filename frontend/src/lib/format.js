const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

// "$1,234.50", or an em dash for missing values
export const money = (value) => (value === null || value === undefined || value === '' ? '—' : usd.format(Number(value)))

export const dateShort = (value) =>
  value ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'

// Pull a readable message out of a DRF error response ({detail} or {field: [msgs]})
export function apiError(err, fallback = 'Something went wrong') {
  const data = err?.response?.data
  if (!data) return fallback
  if (typeof data === 'string') return fallback
  if (data.detail) return data.detail
  return Object.values(data).flat().join(' ') || fallback
}
