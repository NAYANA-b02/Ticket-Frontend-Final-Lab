/* oxlint-disable react/set-state-in-effect -- Initial API loading synchronizes state after network requests. */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Header } from '../components/Header'
import { TicketFilterBar } from '../components/TicketFilterBar'
import { TicketCard } from '../components/TicketCard'
import { LoadingState } from '../components/LoadingState'
import { ErrorMessage } from '../components/ErrorMessage'
import { CreateTicketForm } from '../components/CreateTicketForm'
import { getSlaSummary, getTickets, getUsers } from '../services/ticketService'
import { ApiError } from '../services/api'
import type { SlaSummary } from '../services/ticketService'
import type {
  Ticket,
  TicketPriority,
  TicketStatus,
  User,
} from '../types/ticket'

const PAGE_SIZE = 20

interface TicketDashboardProps {
  onOpenTicket: (ticketId: number) => void
}

export function TicketDashboard({ onOpenTicket }: TicketDashboardProps) {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [status, setStatus] = useState<TicketStatus | ''>('')
  const [priority, setPriority] = useState<TicketPriority | ''>('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [usersError, setUsersError] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [slaSummary, setSlaSummary] = useState<SlaSummary>({
    total: 0,
    open: 0,
    overdue: 0,
  })

  const ownerNames = useMemo(
    () => new Map(users.map((user) => [user.id, user.name])),
    [users],
  )

  const loadSummary = useCallback(async () => {
    try {
      setSlaSummary(await getSlaSummary())
    } catch {
      // Keep existing summary counts if summary refresh fails independently.
    }
  }, [])

  const loadTickets = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await getTickets(
        page,
        PAGE_SIZE,
        status || undefined,
        priority || undefined,
      )
      setTickets(response.items)
      setTotal(response.total)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not load tickets.',
      )
    } finally {
      setLoading(false)
    }
  }, [page, priority, status])

  useEffect(() => {
    let active = true
    void getUsers(1, 100)
      .then((response) => {
        if (active) setUsers(response.items)
      })
      .catch((requestError: unknown) => {
        if (
          active &&
          !(requestError instanceof ApiError && requestError.status === 403)
        ) {
          setUsersError(
            requestError instanceof Error
              ? requestError.message
              : 'Could not load users.',
          )
        }
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    void loadTickets()
    void loadSummary()
  }, [loadSummary, loadTickets])

  const filteredTickets = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    if (!normalizedSearch) return tickets
    return tickets.filter(
      (ticket) =>
        ticket.title.toLowerCase().includes(normalizedSearch) ||
        ticket.description.toLowerCase().includes(normalizedSearch),
    )
  }, [search, tickets])

  function handleStatusChange(nextStatus: TicketStatus | '') {
    setStatus(nextStatus)
    setPage(1)
  }

  function handlePriorityChange(nextPriority: TicketPriority | '') {
    setPriority(nextPriority)
    setPage(1)
  }

  async function handleCreated(ticket: Ticket) {
    setCreateOpen(false)
    setPage(1)
    setSuccessMessage(`Ticket #${ticket.id} created successfully.`)
    setLoading(true)
    setError('')
    try {
      const response = await getTickets(
        1,
        PAGE_SIZE,
        status || undefined,
        priority || undefined,
      )
      setTickets(response.items)
      setTotal(response.total)
      await loadSummary()
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not refresh tickets.',
      )
    } finally {
      setLoading(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="dashboard-shell">
      <Header onCreateTicket={() => setCreateOpen(true)} />
      <main id="main-content" className="dashboard-main">
        <div className="page-heading">
          <div>
            <p className="eyebrow">Operations</p>
            <h1>Tickets</h1>
          </div>
          <button
            type="button"
            className="primary-button"
            onClick={() => setCreateOpen(true)}
          >
            Create ticket
          </button>
        </div>

        <section className="sla-summary" aria-label="Ticket SLA summary">
          <article><span>Total Tickets</span><strong>{slaSummary.total}</strong></article>
          <article><span>Open Tickets</span><strong>{slaSummary.open}</strong></article>
          <article><span>Overdue Tickets</span><strong>{slaSummary.overdue}</strong></article>
        </section>

        {successMessage && (
          <p className="success-message" role="status" aria-live="polite">
            {successMessage}
            <button
              type="button"
              className="dismiss-button"
              onClick={() => setSuccessMessage('')}
              aria-label="Dismiss success message"
            >
              ×
            </button>
          </p>
        )}

        {usersError && (
          <ErrorMessage title="Unable to load users" message={usersError} />
        )}

        <section id="tickets" className="ticket-section" aria-labelledby="ticket-list-heading">
          <div className="section-heading">
            <h2 id="ticket-list-heading">
              Ticket queue <span>{total}</span>
            </h2>
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                void loadTickets()
                void loadSummary()
              }}
              disabled={loading}
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>

          <TicketFilterBar
            status={status}
            priority={priority}
            search={search}
            onStatusChange={handleStatusChange}
            onPriorityChange={handlePriorityChange}
            onSearchChange={setSearch}
          />

          {loading && <LoadingState />}
          {!loading && error && (
            <ErrorMessage message={error} onRetry={() => void loadTickets()} />
          )}
          {!loading && !error && filteredTickets.length === 0 && (
            <div className="empty-state" role="status">
              <span className="empty-icon" aria-hidden="true">T</span>
              <h3>No tickets found</h3>
              <p>
                {search
                  ? 'Try a different title or description.'
                  : 'Create a ticket or adjust the filters.'}
              </p>
            </div>
          )}
          {!loading && !error && filteredTickets.length > 0 && (
            <ul className="ticket-list" aria-label="Tickets">
              {filteredTickets.map((ticket) => (
                <li key={ticket.id}>
                  <TicketCard
                    ticket={ticket}
                    ownerName={ownerNames.get(ticket.user_id)}
                    onOpen={(selectedTicket) =>
                      onOpenTicket(selectedTicket.id)
                    }
                  />
                </li>
              ))}
            </ul>
          )}

          {!loading && !error && total > 0 && (
            <nav className="pagination" aria-label="Ticket pagination">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page === 1}
              >
                Previous
              </button>
              <span>Page {page} of {totalPages}</span>
              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
                disabled={page >= totalPages}
              >
                Next
              </button>
            </nav>
          )}
        </section>
      </main>

      <CreateTicketForm
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(ticket) => void handleCreated(ticket)}
      />
    </div>
  )
}
