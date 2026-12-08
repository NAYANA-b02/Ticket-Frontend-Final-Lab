import type { TicketStatus } from '../types/ticket'

interface StatusBadgeProps {
  status: TicketStatus
}

const labels: Record<TicketStatus, string> = {
  open: 'Open',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed',
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className={`badge status-badge status-${status}`}>
      {labels[status]}
    </span>
  )
}
