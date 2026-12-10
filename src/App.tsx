
import { useState } from 'react'
import { apiRequest } from './services/api'
import { TicketDashboard } from './pages/TicketDashboard'
import { TicketDetail } from './pages/TicketDetail'
import './App.css'
import './styles/dashboard.css'

interface LoginResponse {
  access_token: string
  token_type: string
}

function App() {
  const [token, setToken] = useState(
    () => sessionStorage.getItem('access_token') || '',
  )
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null)

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await apiRequest<LoginResponse>('/auth/login', {
        method: 'POST',
        body: { email, password },
      })

      sessionStorage.setItem('access_token', response.access_token)
      setToken(response.access_token)
      setPassword('')
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : 'Login failed. Please check your credentials.',
      )
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <main className="dashboard-shell">
        <section className="dashboard-main">
          <div className="page-heading">
            <h1>Ticket Management Login</h1>
          </div>

          <form onSubmit={handleLogin} className="ticket-form">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            {error && <p role="alert">{error}</p>}

            <button type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        </section>
      </main>
    )
  }

  if (selectedTicketId !== null) {
    return (
      <TicketDetail
        ticketId={selectedTicketId}
        onBack={() => setSelectedTicketId(null)}
      />
    )
  }

  return (
    <TicketDashboard
      onOpenTicket={(ticketId) => setSelectedTicketId(ticketId)}
    />
  )
}

export default App
