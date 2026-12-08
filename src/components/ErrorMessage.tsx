interface ErrorMessageProps {
  message: string
  onRetry?: () => void
  title?: string
}

export function ErrorMessage({
  message,
  onRetry,
  title = 'Unable to load data',
}: ErrorMessageProps) {
  return (
    <div className="error-message" role="alert">
      <div>
        <strong>{title}</strong>
        <p>{message}</p>
      </div>
      {onRetry && (
        <button type="button" className="secondary-button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}
