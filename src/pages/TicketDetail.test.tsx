import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formatSlaDueDate } from '../services/dateUtils'
import { TicketDetail } from './TicketDetail'
import * as ticketService from '../services/ticketService'
import type { Ticket } from '../types/ticket'

vi.mock('../services/ticketService', async () => {
  const actual = await vi.importActual<typeof import('../services/ticketService')>(
    '../services/ticketService',
  )
  return {
    ...actual,
    getTicket: vi.fn(),
    getComments: vi.fn(),
    getUsers: vi.fn(),
    updateTicket: vi.fn(),
    createComment: vi.fn(),
  }
})

const mockedGetTicket = vi.mocked(ticketService.getTicket)
const mockedGetComments = vi.mocked(ticketService.getComments)
const mockedGetUsers = vi.mocked(ticketService.getUsers)
const mockedUpdateTicket = vi.mocked(ticketService.updateTicket)
const mockedCreateComment = vi.mocked(ticketService.createComment)

const baseTicket: Ticket = {
  id: 1,
  title: 'VPN outage',
  description: 'Unable to authenticate',
  status: 'open',
  priority: 'urgent',
  user_id: 1,
  created_at: '2026-12-10T10:00:00Z',
  updated_at: '2026-12-10T10:00:00Z',
  sla_due_at: '2026-12-10T14:00:00Z',
  sla_status: 'overdue',
}

describe('formatSlaDueDate', () => {
  it('formats UTC SLA timestamps using the local timezone formatter', () => {
    const iso = '2026-12-10T12:00:00Z'
    const expected = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso))

    expect(formatSlaDueDate(iso)).toBe(expected)
  })

  it('renders unavailable text for legacy tickets', () => {
    expect(formatSlaDueDate(null)).toBe('SLA unavailable')
  })
})

describe('TicketDetail SLA and workflows', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedGetComments.mockResolvedValue({ items: [], page: 1, page_size: 100, total: 0 })
    mockedGetUsers.mockResolvedValue({
      items: [
        {
          id: 1,
          name: 'Avery Example',
          email: 'avery@example.test',
          created_at: '2026-12-01T00:00:00Z',
        },
      ],
      page: 1,
      page_size: 100,
      total: 1,
    })
  })

  afterEach(() => {
    cleanup()
  })

  it('displays local-time SLA due date and updates SLA status on status transition', async () => {
    const user = userEvent.setup()
    mockedGetTicket.mockResolvedValue(baseTicket)
    mockedUpdateTicket.mockResolvedValue({
      ...baseTicket,
      status: 'resolved',
      sla_status: 'available',
      updated_at: '2026-12-10T15:00:00Z',
    })

    render(<TicketDetail ticketId={1} onBack={vi.fn()} />)

    const expectedDue = formatSlaDueDate(baseTicket.sla_due_at)
    expect(await screen.findByText(expectedDue)).toBeInTheDocument()
    expect(screen.getByText('Overdue')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Status'), 'resolved')

    await waitFor(() => {
      expect(mockedUpdateTicket).toHaveBeenCalledWith(1, { status: 'resolved' })
    })
    expect(screen.queryByText('Overdue')).not.toBeInTheDocument()
    expect(screen.getByText('Ticket status updated successfully.')).toBeInTheDocument()
  })

  it('renders SLA unavailable without overdue indicator for legacy tickets', async () => {
    mockedGetTicket.mockResolvedValue({
      ...baseTicket,
      id: 2,
      sla_due_at: null,
      sla_status: 'unavailable',
    })

    render(<TicketDetail ticketId={2} onBack={vi.fn()} />)

    expect(await screen.findByText('SLA unavailable')).toBeInTheDocument()
    expect(screen.queryByText('Overdue')).not.toBeInTheDocument()
  })

  it('submits comments while preserving SLA presentation', async () => {
    const user = userEvent.setup()
    mockedGetTicket.mockResolvedValue({ ...baseTicket, sla_status: 'available' })
    mockedCreateComment.mockResolvedValue({
      id: 10,
      content: 'Investigating gateway logs',
      ticket_id: 1,
      user_id: 1,
      created_at: '2026-12-10T11:00:00Z',
    })
    mockedGetComments
      .mockResolvedValueOnce({ items: [], page: 1, page_size: 100, total: 0 })
      .mockResolvedValueOnce({
        items: [
          {
            id: 10,
            content: 'Investigating gateway logs',
            ticket_id: 1,
            user_id: 1,
            created_at: '2026-12-10T11:00:00Z',
          },
        ],
        page: 1,
        page_size: 100,
        total: 1,
      })

    render(<TicketDetail ticketId={1} onBack={vi.fn()} />)

    await screen.findByText('VPN outage')
    await user.type(screen.getByLabelText(/Comment\s*\*/i), 'Investigating gateway logs')
    await user.click(screen.getByRole('button', { name: 'Add comment' }))

    await waitFor(() => {
      expect(mockedCreateComment).toHaveBeenCalledWith(1, {
        content: 'Investigating gateway logs',
        user_id: 1,
      })
    })
    expect(await screen.findByText('Investigating gateway logs')).toBeInTheDocument()
  })
})
