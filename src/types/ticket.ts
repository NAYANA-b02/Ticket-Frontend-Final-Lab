export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed'

export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent'

export type SlaStatus = 'available' | 'overdue' | 'unavailable'

export interface Ticket {
  id: number
  title: string
  description: string
  status: TicketStatus
  priority: TicketPriority
  user_id: number
  created_at: string
  updated_at: string
  sla_due_at: string | null
  sla_status: SlaStatus
}

export interface TicketCreateRequest {
  title: string
  description: string
  user_id: number
  status?: TicketStatus
  priority?: TicketPriority
}

export interface TicketUpdateRequest {
  title?: string
  description?: string
  status?: TicketStatus
  priority?: TicketPriority
}

export interface TicketListResponse {
  items: Ticket[]
  page: number
  page_size: number
  total: number
}

export interface User {
  id: number
  name: string
  email: string
  created_at: string
}

export interface UserListResponse {
  items: User[]
  page: number
  page_size: number
  total: number
}

export interface Comment {
  id: number
  content: string
  ticket_id: number
  user_id: number
  created_at: string
}

export interface CommentCreateRequest {
  content: string
  user_id: number
}

export interface CommentListResponse {
  items: Comment[]
  page: number
  page_size: number
  total: number
}
