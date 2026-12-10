const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined

export const API_BASE_URL = (configuredBaseUrl || 'http://localhost:8000').replace(
  /\/$/,
  '',
)

export interface ProblemDetails {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  [key: string]: unknown
}

export class ApiError extends Error {
  readonly status: number
  readonly problem: ProblemDetails | null

  constructor(
    message: string,
    status: number,
    problem: ProblemDetails | null = null,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.problem = problem
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { body, headers, ...requestOptions } = options

  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...requestOptions,
      headers: {
        Accept: 'application/json, application/problem+json',
        ...(sessionStorage.getItem('access_token')
          ? { Authorization: `Bearer ${sessionStorage.getItem('access_token')}` }
          : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
  } catch {
    throw new ApiError(
      'Unable to reach the ticket API. Make sure the backend is running.',
      0,
    )
  }

  const contentType = response.headers.get('content-type') ?? ''

  if (response.status === 204) {
    return undefined as T
  }

  let bodyData: unknown = null
  if (contentType.includes('application/json') ||
      contentType.includes('application/problem+json')) {
    try {
      bodyData = await response.json()
    } catch {
      bodyData = null
    }
  }

  if (!response.ok) {
    if (contentType.includes('application/problem+json')) {
      const problem = bodyData as ProblemDetails | null
      throw new ApiError(
        problem?.detail ??
          problem?.title ??
          `The request failed with status ${response.status}.`,
        response.status,
        problem,
      )
    }

    const fallbackMessage =
      typeof bodyData === 'object' &&
      bodyData !== null &&
      'detail' in bodyData &&
      typeof bodyData.detail === 'string'
        ? bodyData.detail
        : `The request failed with status ${response.status}.`

    throw new ApiError(fallbackMessage, response.status)
  }

  return bodyData as T
}
