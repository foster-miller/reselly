import client from './client'

export const searchMarket = (q) => client.get('/market/search/', { params: { q } }).then((r) => r.data)

export const lookupUpc = (upc) => client.get(`/market/upc/${upc}/`).then((r) => r.data)

export const calculateProfit = (params) => client.get('/market/profit/', { params }).then((r) => r.data)

export const marketStatus = () => client.get('/market/status/').then((r) => r.data)

export const listHistory = () => client.get('/market/history/').then((r) => r.data)

export const deleteHistoryEntry = (id) => client.delete(`/market/history/${id}/`)

export const clearHistory = () => client.delete('/market/history/')
