import type { TicketPriority, TicketStatus } from '../types/ticket'

interface TicketFilterBarProps {
  status: TicketStatus | ''
  priority: TicketPriority | ''
  search: string
  onStatusChange: (status: TicketStatus | '') => void
  onPriorityChange: (priority: TicketPriority | '') => void
  onSearchChange: (search: string) => void
}

export function TicketFilterBar({
  status,
  priority,
  search,
  onStatusChange,
  onPriorityChange,
  onSearchChange,
}: TicketFilterBarProps) {
  return (
    <div className="filter-bar" aria-label="Ticket filters">
      <div className="filter-field search-field">
        <label htmlFor="ticket-search">Search</label>
        <input
          id="ticket-search"
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search title or description"
        />
      </div>
      <div className="filter-field">
        <label htmlFor="ticket-status-filter">Status</label>
        <select
          id="ticket-status-filter"
          value={status}
          onChange={(event) =>
            onStatusChange(event.target.value as TicketStatus | '')
          }
        >
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
      </div>
      <div className="filter-field">
        <label htmlFor="ticket-priority-filter">Priority</label>
        <select
          id="ticket-priority-filter"
          value={priority}
          onChange={(event) =>
            onPriorityChange(event.target.value as TicketPriority | '')
          }
        >
          <option value="">All priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>
    </div>
  )
}
