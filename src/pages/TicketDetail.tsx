/* oxlint-disable react/set-state-in-effect -- Initial API loading synchronizes state after network requests. */
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { StatusBadge } from '../components/StatusBadge'
import { PriorityBadge } from '../components/PriorityBadge'
import { LoadingState } from '../components/LoadingState'
import { ErrorMessage } from '../components/ErrorMessage'
import {
  createComment,
  getComments,
  getTicket,
  getUsers,
  updateTicket,
} from '../services/ticketService'
import type {
  Comment,
  Ticket,
  TicketStatus,
  User,
} from '../types/ticket'
import { formatLocalDateTime, formatSlaDueDate } from '../services/dateUtils'

interface TicketDetailProps {
  ticketId: number
  onBack: () => void
}


export function TicketDetail({ ticketId, onBack }: TicketDetailProps) {
  const [ticket, setTicket] = useState<Ticket | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [comments, setComments] = useState<Comment[]>([])
  const [ticketLoading, setTicketLoading] = useState(true)
  const [commentsLoading, setCommentsLoading] = useState(true)
  const [usersLoading, setUsersLoading] = useState(true)
  const [ticketError, setTicketError] = useState('')
  const [commentsError, setCommentsError] = useState('')
  const [usersError, setUsersError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [statusUpdating, setStatusUpdating] = useState(false)
  const [selectedUserId, setSelectedUserId] = useState('')
  const [commentContent, setCommentContent] = useState('')
  const [commentError, setCommentError] = useState('')
  const [commentValidation, setCommentValidation] = useState('')
  const [commentSubmitting, setCommentSubmitting] = useState(false)

  const ownerNames = useMemo(
    () => new Map(users.map((user) => [user.id, user.name])),
    [users],
  )

  const loadTicket = useCallback(async () => {
    setTicketLoading(true)
    setTicketError('')
    try {
      setTicket(await getTicket(ticketId))
    } catch (error) {
      setTicketError(
        error instanceof Error ? error.message : 'Could not load ticket details.',
      )
    } finally {
      setTicketLoading(false)
    }
  }, [ticketId])

  const loadComments = useCallback(async () => {
    setCommentsLoading(true)
    setCommentsError('')
    try {
      const response = await getComments(ticketId, 1, 100)
      setComments(response.items)
    } catch (error) {
      setCommentsError(
        error instanceof Error ? error.message : 'Could not load comments.',
      )
    } finally {
      setCommentsLoading(false)
    }
  }, [ticketId])

  useEffect(() => {
    let active = true

    void loadTicket()
    void loadComments()
    void getUsers(1, 100)
      .then((response) => {
        if (!active) return
        setUsers(response.items)
        if (response.items.length > 0) {
          setSelectedUserId(String(response.items[0].id))
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setUsersError(
          error instanceof Error ? error.message : 'Could not load users.',
        )
      })
      .finally(() => {
        if (active) setUsersLoading(false)
      })

    return () => {
      active = false
    }
  }, [loadComments, loadTicket])

  async function handleStatusChange(status: TicketStatus) {
    if (!ticket || ticket.status === status) return
    setStatusUpdating(true)
    setTicketError('')
    setSuccessMessage('')
    try {
      const updated = await updateTicket(ticketId, { status })
      setTicket(updated)
      setSuccessMessage('Ticket status updated successfully.')
    } catch (error) {
      setTicketError(
        error instanceof Error ? error.message : 'Could not update the status.',
      )
    } finally {
      setStatusUpdating(false)
    }
  }

  async function handleCommentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setCommentError('')
    setCommentValidation('')
    setSuccessMessage('')

    if (!commentContent.trim()) {
      setCommentValidation('Enter a comment.')
      return
    }
    if (commentContent.trim().length > 10000) {
      setCommentValidation('Comment must be 10,000 characters or fewer.')
      return
    }
    if (!selectedUserId) {
      setCommentValidation('Select a user for the comment.')
      return
    }

    setCommentSubmitting(true)
    try {
      await createComment(ticketId, {
        content: commentContent.trim(),
        user_id: Number(selectedUserId),
      })
      setCommentContent('')
      setSuccessMessage('Comment added successfully.')
      await loadComments()
    } catch (error) {
      setCommentError(
        error instanceof Error ? error.message : 'Could not add the comment.',
      )
    } finally {
      setCommentSubmitting(false)
    }
  }

  if (ticketLoading) {
    return (
      <div className="dashboard-shell">
        <main className="detail-main">
          <button type="button" className="back-button" onClick={onBack}>
            ← Back to tickets
          </button>
          <LoadingState label="Loading ticket details..." />
        </main>
      </div>
    )
  }

  if (ticketError && !ticket) {
    return (
      <div className="dashboard-shell">
        <main className="detail-main">
          <button type="button" className="back-button" onClick={onBack}>
            ← Back to tickets
          </button>
          <ErrorMessage
            title="Unable to load ticket"
            message={ticketError}
            onRetry={() => void loadTicket()}
          />
        </main>
      </div>
    )
  }

  if (!ticket) return null

  return (
    <div className="dashboard-shell">
      <main className="detail-main">
        <button type="button" className="back-button" onClick={onBack}>
          ← Back to tickets
        </button>

        {successMessage && (
          <p className="success-message" role="status" aria-live="polite">
            {successMessage}
          </p>
        )}

        {ticketError && (
          <ErrorMessage
            title="Unable to update ticket"
            message={ticketError}
            onRetry={() => void loadTicket()}
          />
        )}

        <article className="detail-card" aria-labelledby="detail-ticket-title">
          <div className="detail-card-heading">
            <div>
              <p className="ticket-id">Ticket #{ticket.id}</p>
              <h1 id="detail-ticket-title">{ticket.title}</h1>
            </div>
            <div className="ticket-badges">
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
            </div>
          </div>

          <p className="detail-description">{ticket.description}</p>

          <dl className="detail-meta">
            <div>
              <dt>Owner</dt>
              <dd>{ownerNames.get(ticket.user_id) ?? `User #${ticket.user_id}`}</dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>{formatLocalDateTime(ticket.created_at)}</dd>
            </div>
            <div>
              <dt>Updated</dt>
              <dd>{formatLocalDateTime(ticket.updated_at)}</dd>
            </div>
            <div>
              <dt>SLA due date</dt>
              <dd>{ticket.sla_status === 'unavailable' ? 'SLA unavailable' : formatSlaDueDate(ticket.sla_due_at)}</dd>
            </div>
            {ticket.sla_status === 'overdue' && (
              <div>
                <dt>SLA status</dt>
                <dd className="sla-overdue" role="status">Overdue</dd>
              </div>
            )}
          </dl>

          <div className="status-control">
            <label htmlFor="ticket-status">Status</label>
            <select
              id="ticket-status"
              value={ticket.status}
              disabled={statusUpdating}
              onChange={(event) =>
                void handleStatusChange(event.target.value as TicketStatus)
              }
            >
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            {statusUpdating && (
              <span role="status" aria-live="polite">Updating status...</span>
            )}
          </div>
        </article>

        <section className="comments-section" aria-labelledby="comments-heading">
          <div className="comments-heading">
            <h2 id="comments-heading">Comments</h2>
            <span>{comments.length}</span>
          </div>

          {commentsLoading && <LoadingState label="Loading comments..." />}
          {!commentsLoading && commentsError && (
            <ErrorMessage
              title="Unable to load comments"
              message={commentsError}
              onRetry={() => void loadComments()}
            />
          )}
          {!commentsLoading && !commentsError && comments.length === 0 && (
            <div className="comments-empty" role="status">
              <p>No comments yet.</p>
            </div>
          )}
          {!commentsLoading && !commentsError && comments.length > 0 && (
            <ul className="comment-list" aria-label="Ticket comments">
              {comments.map((comment) => (
                <li key={comment.id}>
                  <article className="comment-card">
                    <div className="comment-meta">
                      <strong>
                        {ownerNames.get(comment.user_id) ?? `User #${comment.user_id}`}
                      </strong>
                      <time dateTime={comment.created_at}>
                        {formatLocalDateTime(comment.created_at)}
                      </time>
                    </div>
                    <p>{comment.content}</p>
                  </article>
                </li>
              ))}
            </ul>
          )}

          <form className="comment-form" onSubmit={handleCommentSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="comment-user">Comment as</label>
              <select
                id="comment-user"
                value={selectedUserId}
                onChange={(event) => setSelectedUserId(event.target.value)}
                disabled={usersLoading || users.length === 0}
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
              {usersError && (
                <p className="field-error" role="alert">{usersError}</p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="comment-content">Comment <span aria-hidden="true">*</span></label>
              <textarea
                id="comment-content"
                value={commentContent}
                onChange={(event) => setCommentContent(event.target.value)}
                required
                maxLength={10000}
                rows={5}
                aria-invalid={Boolean(commentValidation)}
                aria-describedby={
                  commentValidation ? 'comment-validation-error' : undefined
                }
                placeholder="Add a response or update..."
              />
              {commentValidation && (
                <p id="comment-validation-error" className="field-error" role="alert">
                  {commentValidation}
                </p>
              )}
            </div>

            {commentError && (
              <p className="form-error" role="alert">{commentError}</p>
            )}

            <button
              type="submit"
              className="primary-button"
              disabled={commentSubmitting || usersLoading || users.length === 0}
              aria-busy={commentSubmitting}
            >
              {commentSubmitting ? 'Adding...' : 'Add comment'}
            </button>
          </form>
        </section>
      </main>
    </div>
  )
}
