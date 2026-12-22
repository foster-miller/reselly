import client from './client'

export const register = (email, password) =>
  client.post('/auth/register/', { email, password }).then((r) => r.data)

export const login = (email, password) =>
  client.post('/auth/login/', { email, password }).then((r) => r.data)

export const logout = () => client.post('/auth/logout/')

export const getMe = () => client.get('/auth/me/').then((r) => r.data)

export const updateMe = (data) => client.patch('/auth/me/', data).then((r) => r.data)

export const changePassword = (old_password, new_password) =>
  client.post('/auth/password/', { old_password, new_password }).then((r) => r.data)

export const deleteAccount = (password) => client.delete('/auth/me/', { data: { password } })
