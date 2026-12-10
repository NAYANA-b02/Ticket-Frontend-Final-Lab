import { test, expect } from '@playwright/test'

test('dashboard shows SLA summary, overdue indicator, and legacy unavailable state', async ({ page }) => {
  await page.route('**/tickets**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        items: [
          {
            id: 1,
            title: 'Overdue ticket',
            description: 'Needs attention',
            status: 'open',
            priority: 'high',
            user_id: 1,
            created_at: '2026-12-10T06:00:00Z',
            updated_at: '2026-12-10T06:00:00Z',
            sla_due_at: '2026-12-10T10:00:00Z',
            sla_status: 'overdue',
          },
          {
            id: 2,
            title: 'Legacy ticket',
            description: 'Imported pre-SLA',
            status: 'open',
            priority: 'low',
            user_id: 1,
            created_at: '2026-12-01T10:00:00Z',
            updated_at: '2026-12-01T10:00:00Z',
            sla_due_at: null,
            sla_status: 'unavailable',
          },
        ],
        page: 1,
        page_size: 20,
        total: 2,
      }),
    })
  })
  await page.route('**/users**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ items: [], page: 1, page_size: 100, total: 0 }),
    })
  })
  await page.route('**/sla/summary', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ total: 2, open: 2, overdue: 1 }),
    })
  })

  await page.goto('/')
  await expect(page.getByText('Total Tickets')).toBeVisible()
  await expect(page.getByText('Open Tickets')).toBeVisible()
  await expect(page.getByText('Overdue Tickets')).toBeVisible()
  await expect(page.getByText('Overdue', { exact: true })).toBeVisible()
  await expect(page.getByText('SLA unavailable', { exact: true })).toBeVisible()
})

test('ticket detail displays local SLA due date and unavailable legacy state', async ({ page }) => {
  const dueIso = '2026-12-10T18:00:00Z'
  const tickets = [
    {
      id: 1,
      title: 'SLA detail',
      description: 'Validate local display',
      status: 'open',
      priority: 'high',
      user_id: 1,
      created_at: '2026-12-10T10:00:00Z',
      updated_at: '2026-12-10T10:00:00Z',
      sla_due_at: dueIso,
      sla_status: 'available',
    },
    {
      id: 2,
      title: 'Legacy detail',
      description: 'No SLA metadata',
      status: 'open',
      priority: 'medium',
      user_id: 1,
      created_at: '2026-12-01T10:00:00Z',
      updated_at: '2026-12-01T10:00:00Z',
      sla_due_at: null,
      sla_status: 'unavailable',
    },
  ]

  await page.route('**/tickets?*', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ items: tickets, page: 1, page_size: 20, total: 2 }),
    })
  })
  await page.route('**/tickets/1', async (route) => {
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify(tickets[0]) })
  })
  await page.route('**/tickets/2', async (route) => {
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify(tickets[1]) })
  })
  await page.route('**/tickets/*/comments**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ items: [], page: 1, page_size: 100, total: 0 }),
    })
  })
  await page.route('**/users**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ items: [], page: 1, page_size: 100, total: 0 }),
    })
  })
  await page.route('**/sla/summary', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ total: 2, open: 2, overdue: 0 }),
    })
  })

  await page.goto('/')
  const expectedLocal = await page.evaluate((iso) => {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso))
  }, dueIso)

  await page.getByText('SLA detail').click()
  await expect(page.getByText('SLA due date')).toBeVisible()
  await expect(page.getByText(expectedLocal)).toBeVisible()

  await page.getByRole('button', { name: /Back to tickets/i }).click()
  await page.getByText('Legacy detail').click()
  await expect(page.getByText('SLA unavailable')).toBeVisible()
  await expect(page.getByText('Overdue', { exact: true })).toHaveCount(0)
})

test('status transition updates detail SLA state and refreshes dashboard summary', async ({ page }) => {
  let currentTicket = {
    id: 1,
    title: 'Status ticket',
    description: 'Status update',
    status: 'open',
    priority: 'high',
    user_id: 1,
    created_at: '2026-12-10T02:00:00Z',
    updated_at: '2026-12-10T02:00:00Z',
    sla_due_at: '2026-12-10T10:00:00Z',
    sla_status: 'overdue',
  }

  await page.route('**/tickets?*', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ items: [currentTicket], page: 1, page_size: 20, total: 1 }),
    })
  })
  await page.route('**/tickets/1', async (route) => {
    if (route.request().method() === 'PATCH') {
      currentTicket = {
        ...currentTicket,
        status: 'resolved',
        sla_status: 'available',
        updated_at: '2026-12-10T11:00:00Z',
      }
    }
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify(currentTicket),
    })
  })
  await page.route('**/tickets/1/comments**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ items: [], page: 1, page_size: 100, total: 0 }),
    })
  })
  await page.route('**/users**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ items: [], page: 1, page_size: 100, total: 0 }),
    })
  })
  await page.route('**/sla/summary', async (route) => {
    const overdue = currentTicket.sla_status === 'overdue' ? 1 : 0
    const open = currentTicket.status === 'open' ? 1 : 0
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ total: 1, open, overdue }),
    })
  })

  await page.goto('/')
  await expect(page.getByText('Overdue', { exact: true })).toBeVisible()
  await page.getByText('Status ticket').click()
  await expect(page.getByText('Overdue', { exact: true })).toBeVisible()

  await page.getByLabel('Status', { exact: true }).selectOption('resolved')
  await expect(page.getByText('Ticket status updated successfully.', { exact: true })).toBeVisible()
  await expect(page.getByText('Overdue', { exact: true })).toHaveCount(0)

  await page.getByRole('button', { name: /Back to tickets/i }).click()
  const overdueCard = page.locator('.sla-summary article', { hasText: 'Overdue Tickets' })
  await expect(overdueCard.locator('strong')).toHaveText('0')
})

test('dashboard filters, create form, and comments remain functional', async ({ page }) => {
  const tickets = [
    {
      id: 1,
      title: 'Existing ticket',
      description: 'Needs comment',
      status: 'open',
      priority: 'medium',
      user_id: 1,
      created_at: '2026-12-10T10:00:00Z',
      updated_at: '2026-12-10T10:00:00Z',
      sla_due_at: '2026-12-11T10:00:00Z',
      sla_status: 'available',
    },
  ]
  const comments: Array<{
    id: number
    content: string
    ticket_id: number
    user_id: number
    created_at: string
  }> = []

  await page.route('**/tickets?*', async (route) => {
    const url = new URL(route.request().url())
    const status = url.searchParams.get('status')
    const priority = url.searchParams.get('priority')
    const filtered = tickets.filter(
      (ticket) => (!status || ticket.status === status) && (!priority || ticket.priority === priority),
    )
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ items: filtered, page: 1, page_size: 20, total: filtered.length }),
    })
  })
  await page.route('**/tickets', async (route) => {
    if (route.request().method() === 'POST') {
      const payload = route.request().postDataJSON() as {
        title: string
        description: string
        priority: string
        user_id: number
      }
      const created = {
        id: 2,
        title: payload.title,
        description: payload.description,
        status: 'open',
        priority: payload.priority,
        user_id: payload.user_id,
        created_at: '2026-12-10T11:00:00Z',
        updated_at: '2026-12-10T11:00:00Z',
        sla_due_at: '2026-12-10T15:00:00Z',
        sla_status: 'available',
      }
      tickets.push(created)
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(created) })
      return
    }
    await route.fallback()
  })
  await page.route('**/tickets/1', async (route) => {
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify(tickets[0]) })
  })
  await page.route('**/tickets/1/comments**', async (route) => {
    if (route.request().method() === 'POST') {
      const payload = route.request().postDataJSON() as { content: string; user_id: number }
      const comment = {
        id: 1,
        content: payload.content,
        ticket_id: 1,
        user_id: payload.user_id,
        created_at: '2026-12-10T11:15:00Z',
      }
      comments.push(comment)
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(comment) })
      return
    }
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ items: comments, page: 1, page_size: 100, total: comments.length }),
    })
  })
  await page.route('**/users**', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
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
      }),
    })
  })
  await page.route('**/sla/summary', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ total: tickets.length, open: tickets.length, overdue: 0 }),
    })
  })

  await page.goto('/')
  await expect(page.getByLabel('Status')).toBeVisible()
  await expect(page.getByLabel('Priority')).toBeVisible()

  await page.getByLabel('Priority').selectOption('urgent')
  await expect(page.getByText('No tickets found')).toBeVisible()
  await page.getByLabel('Priority').selectOption('')
  await expect(page.getByText('Existing ticket')).toBeVisible()

  await page.getByRole('button', { name: 'Create ticket' }).first().click()
  const dialog = page.getByRole('dialog', { name: 'Create ticket' })
  await expect(dialog).toBeVisible()
  await dialog.getByLabel(/Title/i).fill('Urgent outage')
  await dialog.getByLabel(/Description/i).fill('API returning 503')
  await dialog.getByLabel(/User/i).selectOption('1')
  await dialog.getByLabel('Priority').selectOption('urgent')
  await dialog.getByRole('button', { name: 'Create ticket', exact: true }).click()
  await expect(page.getByText('Ticket #2 created successfully.')).toBeVisible()
  await expect(page.getByText('Urgent outage')).toBeVisible()

  await page.getByText('Existing ticket').click()
  await page.getByLabel(/Comment\s*\*/i).fill('Checked backend logs')
  await page.getByRole('button', { name: 'Add comment' }).click()
  await expect(page.getByText('Checked backend logs')).toBeVisible()
})
