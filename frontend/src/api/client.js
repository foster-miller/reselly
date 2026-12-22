import axios from 'axios'

// Same-origin: Vite proxy in dev, Nginx in production.
const client = axios.create({ baseURL: '/api/v1' })

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Token ${token}`
  return config
})

// A 401 while signed in means the token is no longer valid (expired, or rotated by a password change
// on another device): clear it and go to the login page. Login/register 401s are normal errors.
client.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || ''
    const authAttempt = url.includes('/auth/login') || url.includes('/auth/register')
    if (error.response?.status === 401 && localStorage.getItem('token') && !authAttempt) {
      localStorage.removeItem('token')
      localStorage.removeItem('email')
      window.location.assign('/login')
    }
    return Promise.reject(error)
  },
)

export default client
