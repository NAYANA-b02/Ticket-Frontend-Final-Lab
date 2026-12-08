/* oxlint-disable react/set-state-in-effect -- Async API responses synchronize state after network requests. */
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createTicket, getUsers } from '../services/ticketService'
import type {
  Ticket,
  TicketPriority,
  User,
} from '../types/ticket'

interface CreateTicketFormProps {
  open: boolean
  onClose: () => void
  onCreated: (ticket: Ticket) => void
}

interface FormErrors {
  title?: string
  description?: string
  userId?: string
}

export function CreateTicketForm({
  open,
  onClose,
  onCreated,
}: CreateTicketFormProps) {
  const [users, setUsers] = useState<User[]>([])
  const [usersLoading, setUsersLoading] = useState(true)
  const [usersError, setUsersError] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<TicketPriority>('medium')
  const [userId, setUserId] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const titleRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return

    let active = true
    setUsersLoading(true)
    setUsersError('')

    void getUsers(1, 100)
      .then((response) => {
        if (active) setUsers(response.items)
      })
      .catch((error: unknown) => {
        if (active) {
          setUsersError(
            error instanceof Error ? error.message : 'Could not load users.',
          )
        }
      })
      .finally(() => {
        if (active) setUsersLoading(false)
      })

    window.requestAnimationFrame(() => titleRef.current?.focus())
    return () => {
      active = false
    }
  }, [open])

  function validate(): FormErrors {
    const nextErrors: FormErrors = {}
    if (!title.trim()) nextErrors.title = 'Enter a ticket title.'
    else if (title.trim().length > 200) {
      nextErrors.title = 'Title must be 200 characters or fewer.'
    }
    if (!description.trim()) {
      nextErrors.description = 'Enter a ticket description.'
    } else if (description.trim().length > 10000) {
      nextErrors.description = 'Description must be 10,000 characters or fewer.'
    }
    if (!userId) nextErrors.userId = 'Select a user.'
    return nextErrors
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError('')

    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.title) titleRef.current?.focus()
      return
    }

    setSubmitting(true)
    try {
      const ticket = await createTicket({
        title: title.trim(),
        description: description.trim(),
        priority,
        user_id: Number(userId),
      })
      setTitle('')
      setDescription('')
      setPriority('medium')
      setUserId('')
      setErrors({})
      onCreated(ticket)
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Could not create the ticket.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (!open) return null

  return (
    <div className="create-panel-backdrop" role="presentation">
      <aside
        className="create-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-ticket-heading"
      >
        <div className="create-panel-heading">
          <div>
            <p className="eyebrow">New request</p>
            <h2 id="create-ticket-heading">Create ticket</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close create ticket form">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="create-title">Title <span aria-hidden="true">*</span></label>
            <input
              ref={titleRef}
              id="create-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
              maxLength={200}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'create-title-error' : undefined}
              placeholder="What needs attention?"
            />
            {errors.title && <p id="create-title-error" className="field-error">{errors.title}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="create-description">Description <span aria-hidden="true">*</span></label>
            <textarea
              id="create-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              required
              maxLength={10000}
              rows={6}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? 'create-description-error' : undefined}
              placeholder="Describe the issue..."
            />
            {errors.description && (
              <p id="create-description-error" className="field-error">{errors.description}</p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="create-user">User <span aria-hidden="true">*</span></label>
            <select
              id="create-user"
              value={userId}
              onChange={(event) => setUserId(event.target.value)}
              required
              disabled={usersLoading || users.length === 0}
              aria-invalid={Boolean(errors.userId)}
              aria-describedby={errors.userId ? 'create-user-error' : undefined}
            >
              <option value="">
                {usersLoading ? 'Loading users...' : 'Select a user'}
              </option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name} ({user.email})
                </option>
              ))}
            </select>
            {errors.userId && <p id="create-user-error" className="field-error">{errors.userId}</p>}
            {usersError && <p className="field-error" role="alert">{usersError}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="create-priority">Priority</label>
            <select
              id="create-priority"
              value={priority}
              onChange={(event) =>
                setPriority(event.target.value as TicketPriority)
              }
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          {submitError && (
            <p className="form-error" role="alert">{submitError}</p>
          )}

          <div className="form-actions">
            <button type="button" className="secondary-button" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="primary-button"
              disabled={submitting || usersLoading}
              aria-busy={submitting}
            >
              {submitting ? 'Creating...' : 'Create ticket'}
            </button>
          </div>
        </form>
      </aside>
    </div>
  )
}
