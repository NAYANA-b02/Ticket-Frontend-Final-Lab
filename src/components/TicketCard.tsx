import { memo, type KeyboardEvent } from 'react'
import type { Ticket } from '../types/ticket'
import { StatusBadge } from './StatusBadge'
import { PriorityBadge } from './PriorityBadge'

interface TicketCardProps {
  ticket: Ticket
  ownerName?: string
  onOpen?: (ticket: Ticket) => void
}

const dateFormatter = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

function formatDate(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date)
}

export const TicketCard = memo(function TicketCard({
  ticket,
  ownerName,
  onOpen,
}: TicketCardProps) {
  function activate() {
    onOpen?.(ticket)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      activate()
    }
  }

  return (
    <article
      className={`ticket-card${onOpen ? ' ticket-card-clickable' : ''}`}
      tabIndex={onOpen ? 0 : undefined}
      role={onOpen ? 'button' : undefined}
      aria-label={onOpen ? `Open ticket ${ticket.id}: ${ticket.title}` : undefined}
      onClick={onOpen ? activate : undefined}
      onKeyDown={onOpen ? handleKeyDown : undefined}
    >
      <div className="ticket-card-heading">
        <span className="ticket-id">#{ticket.id}</span>
        <div className="ticket-badges">
          <StatusBadge status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
        </div>
      </div>
      <h3>{ticket.title}</h3>
      <p className="ticket-description">{ticket.description}</p>
      {ticket.sla_status === 'overdue' && (
        <p className="sla-overdue" role="status">Overdue</p>
      )}
      {ticket.sla_status === 'unavailable' && (
        <p className="sla-unavailable">SLA unavailable</p>
      )}
      <div className="ticket-meta">
        <span>{ownerName ?? `User #${ticket.user_id}`}</span>
        <span>Created {formatDate(ticket.created_at)}</span>
      </div>
    </article>
  )
})
