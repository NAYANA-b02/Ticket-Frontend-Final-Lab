import type { TicketPriority } from '../types/ticket'

interface PriorityBadgeProps {
  priority: TicketPriority
}

const labels: Record<TicketPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
}

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  return (
    <span className={`badge priority-badge priority-${priority}`}>
      {labels[priority]}
    </span>
  )
}
