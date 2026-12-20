import axios from 'axios'

// Same-origin: Vite proxy in dev, Nginx in production.
const client = axios.create({ baseURL: '/api/v1' })

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Token ${token}`
  return config
})

export default client
