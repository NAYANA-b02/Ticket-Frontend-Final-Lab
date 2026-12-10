import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TicketDashboard } from './TicketDashboard'
import * as ticketService from '../services/ticketService'
import type { Ticket } from '../types/ticket'

vi.mock('../services/ticketService', async () => {
  const actual = await vi.importActual<typeof import('../services/ticketService')>(
    '../services/ticketService',
  )
  return {
    ...actual,
    getTickets: vi.fn(),
    getUsers: vi.fn(),
    getSlaSummary: vi.fn(),
    createTicket: vi.fn(),
  }
})

const mockedGetTickets = vi.mocked(ticketService.getTickets)
const mockedGetUsers = vi.mocked(ticketService.getUsers)
const mockedGetSlaSummary = vi.mocked(ticketService.getSlaSummary)
const mockedCreateTicket = vi.mocked(ticketService.createTicket)

const sampleTickets: Ticket[] = [
  {
    id: 1,
    title: 'Overdue server alert',
    description: 'Database latency high',
    status: 'open',
    priority: 'urgent',
    user_id: 1,
    created_at: '2026-12-10T06:00:00Z',
    updated_at: '2026-12-10T06:00:00Z',
    sla_due_at: '2026-12-10T10:00:00Z',
    sla_status: 'overdue',
  },
  {
    id: 2,
    title: 'Legacy imported ticket',
    description: 'Pre-SLA record',
    status: 'open',
    priority: 'low',
    user_id: 1,
    created_at: '2026-12-01T06:00:00Z',
    updated_at: '2026-12-01T06:00:00Z',
    sla_due_at: null,
    sla_status: 'unavailable',
  },
]

describe('TicketDashboard SLA summary, filtering, and creation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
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
    mockedGetTickets.mockResolvedValue({
      items: sampleTickets,
      page: 1,
      page_size: 20,
      total: 2,
    })
    mockedGetSlaSummary.mockResolvedValue({
      total: 2,
      open: 2,
      overdue: 1,
    })
  })

  afterEach(() => {
    cleanup()
  })

  it('renders summary counts, overdue badge, and legacy SLA unavailable label', async () => {
    render(<TicketDashboard onOpenTicket={vi.fn()} />)

    expect(await screen.findByText('Overdue server alert')).toBeInTheDocument()
    expect(screen.getByText('Total Tickets').closest('article')).toHaveTextContent('2')
    expect(screen.getByText('Open Tickets').closest('article')).toHaveTextContent('2')
    expect(screen.getByText('Overdue Tickets').closest('article')).toHaveTextContent('1')
    expect(screen.getByText('Overdue')).toBeInTheDocument()
    expect(screen.getByText('SLA unavailable')).toBeInTheDocument()
  })

  it('supports filtering and creating a new ticket with summary refresh', async () => {
    const user = userEvent.setup()
    mockedCreateTicket.mockResolvedValue({
      id: 3,
      title: 'Printer jammed',
      description: 'Third floor printer',
      status: 'open',
      priority: 'high',
      user_id: 1,
      created_at: '2026-12-10T11:00:00Z',
      updated_at: '2026-12-10T11:00:00Z',
      sla_due_at: '2026-12-10T19:00:00Z',
      sla_status: 'available',
    })

    render(<TicketDashboard onOpenTicket={vi.fn()} />)
    await screen.findByText('Overdue server alert')

    await user.selectOptions(screen.getByLabelText('Status'), 'open')
    await waitFor(() => {
      expect(mockedGetTickets).toHaveBeenCalledWith(1, 20, 'open', undefined)
    })

    await user.selectOptions(screen.getByLabelText('Priority'), 'urgent')
    await waitFor(() => {
      expect(mockedGetTickets).toHaveBeenCalledWith(1, 20, 'open', 'urgent')
    })

    await user.click(screen.getAllByRole('button', { name: 'Create ticket' })[0])
    await user.type(screen.getByLabelText(/Title/i), 'Printer jammed')
    await user.type(screen.getByLabelText(/Description/i), 'Third floor printer')
    await user.selectOptions(screen.getByLabelText(/User/i), '1')
    await user.selectOptions(screen.getByLabelText(/^Priority$/i, { selector: '#create-priority' }), 'high')

    mockedGetSlaSummary.mockResolvedValueOnce({ total: 3, open: 3, overdue: 1 })
    await user.click(screen.getByRole('dialog').querySelector('button[type="submit"]') as HTMLButtonElement)

    await waitFor(() => {
      expect(mockedCreateTicket).toHaveBeenCalledWith({
        title: 'Printer jammed',
        description: 'Third floor printer',
        priority: 'high',
        user_id: 1,
      })
    })
    expect(await screen.findByText('Ticket #3 created successfully.')).toBeInTheDocument()
  })
})
