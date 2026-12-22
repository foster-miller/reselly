import client from './client'

export const listResearch = (params = {}) => client.get('/research/', { params }).then((r) => r.data)

export const createResearch = (data) => client.post('/research/', data).then((r) => r.data)

export const updateResearch = (id, data) => client.put(`/research/${id}/`, data).then((r) => r.data)

export const deleteResearch = (id) => client.delete(`/research/${id}/`)

// "I bought this": moves the entry into inventory and returns the new inventory item
export const buyResearch = (id, data) => client.post(`/research/${id}/buy/`, data).then((r) => r.data)
