const localDateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function formatLocalDateTime(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : localDateTimeFormatter.format(date)
}

export function formatSlaDueDate(value: string | null): string {
  if (!value) return 'SLA unavailable'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'SLA unavailable' : localDateTimeFormatter.format(date)
}
