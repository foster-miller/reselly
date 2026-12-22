import { createContext, useContext, useState } from 'react'
import * as authApi from './api/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [email, setEmail] = useState(localStorage.getItem('email'))
  const [token, setToken] = useState(localStorage.getItem('token'))

  const save = ({ client, token }) => {
    localStorage.setItem('token', token)
    localStorage.setItem('email', client)
    setToken(token)
    setEmail(client)
  }

  const clear = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('email')
    setToken(null)
    setEmail(null)
  }

  const value = {
    email,
    isAuthenticated: Boolean(token),
    register: async (e, p) => save(await authApi.register(e, p)),
    login: async (e, p) => save(await authApi.login(e, p)),
    logout: async () => {
      try {
        await authApi.logout()
      } finally {
        clear()
      }
    },
    changePassword: async (oldPassword, newPassword) => {
      // The server rotates the token on a password change: keep using the new one
      const { token: newToken } = await authApi.changePassword(oldPassword, newPassword)
      localStorage.setItem('token', newToken)
      setToken(newToken)
    },
    deleteAccount: async (password) => {
      await authApi.deleteAccount(password)
      clear()
    },
    updateEmail: async (newEmail) => {
      const data = await authApi.updateMe({ email: newEmail })
      localStorage.setItem('email', data.email)
      setEmail(data.email)
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
