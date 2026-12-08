import { apiRequest } from './api'
import type {
  CommentCreateRequest,
  CommentListResponse,
  Ticket,
  TicketCreateRequest,
  TicketListResponse,
  TicketPriority,
  TicketStatus,
  TicketUpdateRequest,
  UserListResponse,
} from '../types/ticket'

function encodePathIdentifier(identifier: number): string {
  return encodeURIComponent(String(identifier))
}

function appendPagination(
  params: URLSearchParams,
  page: number,
  pageSize: number,
) {
  params.set('page', String(page))
  params.set('page_size', String(pageSize))
}

export function getTickets(
  page = 1,
  pageSize = 20,
  status?: TicketStatus,
  priority?: TicketPriority,
): Promise<TicketListResponse> {
  const params = new URLSearchParams()
  appendPagination(params, page, pageSize)
  if (status) params.set('status', status)
  if (priority) params.set('priority', priority)

  return apiRequest<TicketListResponse>(`/tickets?${params.toString()}`, {
    method: 'GET',
  })
}

export function getTicket(ticketId: number): Promise<Ticket> {
  return apiRequest<Ticket>(
    `/tickets/${encodePathIdentifier(ticketId)}`,
    { method: 'GET' },
  )
}

export function createTicket(payload: TicketCreateRequest): Promise<Ticket> {
  return apiRequest<Ticket>('/tickets', {
    method: 'POST',
    body: payload,
  })
}

export function updateTicket(
  ticketId: number,
  payload: TicketUpdateRequest,
): Promise<Ticket> {
  return apiRequest<Ticket>(
    `/tickets/${encodePathIdentifier(ticketId)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
}

export function deleteTicket(ticketId: number): Promise<void> {
  return apiRequest<void>(
    `/tickets/${encodePathIdentifier(ticketId)}`,
    { method: 'DELETE' },
  )
}

export function getUsers(
  page = 1,
  pageSize = 20,
): Promise<UserListResponse> {
  const params = new URLSearchParams()
  appendPagination(params, page, pageSize)

  return apiRequest<UserListResponse>(`/users?${params.toString()}`, {
    method: 'GET',
  })
}

export function getComments(
  ticketId: number,
  page = 1,
  pageSize = 20,
): Promise<CommentListResponse> {
  const params = new URLSearchParams()
  appendPagination(params, page, pageSize)

  return apiRequest<CommentListResponse>(
    `/tickets/${encodePathIdentifier(ticketId)}/comments?${params.toString()}`,
    { method: 'GET' },
  )
}

export function createComment(
  ticketId: number,
  payload: CommentCreateRequest,
): Promise<import('../types/ticket').Comment> {
  return apiRequest<import('../types/ticket').Comment>(
    `/tickets/${encodePathIdentifier(ticketId)}/comments`,
    {
      method: 'POST',
      body: payload,
    },
  )
}
