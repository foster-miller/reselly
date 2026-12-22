import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './AuthContext'
import { ThemeProvider } from './ThemeContext'
import AppShell from './components/AppShell'
import { ToastProvider, useToast } from './components/Toast'
import Account from './pages/Account'
import AuthPage from './pages/AuthPage'
import Dashboard from './pages/Dashboard'
import Inventory from './pages/Inventory'
import Market from './pages/Market'
import Research from './pages/Research'

function Protected({ children }) {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? children : <Navigate to="/login" replace />
}

function MarketPage() {
  const toast = useToast()
  const navigate = useNavigate()
  return (
    <Market
      onSaved={() => {
        toast.success('Saved to Research')
        navigate('/research')
      }}
    />
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<AuthPage mode="login" />} />
              <Route path="/register" element={<AuthPage mode="register" />} />
              <Route element={<Protected><AppShell /></Protected>}>
                <Route index element={<Dashboard />} />
                <Route path="market" element={<MarketPage />} />
                <Route path="research" element={<Research />} />
                <Route path="inventory" element={<Inventory />} />
                <Route path="account" element={<Account />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}
