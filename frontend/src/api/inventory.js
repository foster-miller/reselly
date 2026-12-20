import client from './client'

export const listInventory = (status) =>
  client.get('/inventory/', { params: status ? { status } : {} }).then((r) => r.data)

export const createInventoryItem = (data) => client.post('/inventory/', data).then((r) => r.data)

export const updateInventoryItem = (id, data) => client.put(`/inventory/${id}/`, data).then((r) => r.data)

export const deleteInventoryItem = (id) => client.delete(`/inventory/${id}/`)
