const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

// "$1,234.50", or an em dash for missing values
export const money = (value) => (value === null || value === undefined || value === '' ? '—' : usd.format(Number(value)))

// Date-only strings ("2026-12-01") are read as local dates so they never shift a day with the time zone
export const dateShort = (value) => {
  if (!value) return '—'
  const date = new Date(String(value).length === 10 ? `${value}T00:00:00` : value)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

// Field-level messages from a DRF 400 response: {field: 'message'}; empty when the error is not field-specific
export function fieldErrors(err) {
  const data = err?.response?.data
  if (!data || typeof data !== 'object' || data.detail) return {}
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, [value].flat().join(' ')]))
}

// Pull a readable message out of a DRF error response ({detail} or {field: [msgs]})
export function apiError(err, fallback = 'Something went wrong') {
  const data = err?.response?.data
  if (!data) return fallback
  if (typeof data === 'string') return fallback
  if (data.detail) return data.detail
  return Object.values(data).flat().join(' ') || fallback
}
