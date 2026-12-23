import client from './client'

export const listInventory = (params = {}) => client.get('/inventory/', { params }).then((r) => r.data)

export const createInventoryItem = (data) => client.post('/inventory/', data).then((r) => r.data)

export const updateInventoryItem = (id, data) => client.put(`/inventory/${id}/`, data).then((r) => r.data)

export const markSold = (id, salePrice, soldOn = '') =>
  client.patch(`/inventory/${id}/`, { status: 'sold', sale_price: salePrice, sold_on: soldOn }).then((r) => r.data)

export const deleteInventoryItem = (id) => client.delete(`/inventory/${id}/`)
