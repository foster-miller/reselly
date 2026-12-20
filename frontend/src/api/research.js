import client from './client'

export const listResearch = (category) =>
  client.get('/research/', { params: category ? { category } : {} }).then((r) => r.data)

export const createResearch = (data) => client.post('/research/', data).then((r) => r.data)

export const updateResearch = (id, data) => client.put(`/research/${id}/`, data).then((r) => r.data)

export const deleteResearch = (id) => client.delete(`/research/${id}/`)
