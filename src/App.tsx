import { useState } from 'react'
import { TicketDashboard } from './pages/TicketDashboard'
import { TicketDetail } from './pages/TicketDetail'
import './App.css'
import './styles/dashboard.css'

function App() {
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null)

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
