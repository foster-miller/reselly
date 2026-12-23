import client from './client'

// Where an inventory item is for sale (one row per site, each with its own marketplace fee)
export const createListing = (itemId, data) => client.post(`/inventory/${itemId}/listings/`, data).then((r) => r.data)

export const updateListing = (itemId, id, data) => client.put(`/inventory/${itemId}/listings/${id}/`, data).then((r) => r.data)

export const deleteListing = (itemId, id) => client.delete(`/inventory/${itemId}/listings/${id}/`)
