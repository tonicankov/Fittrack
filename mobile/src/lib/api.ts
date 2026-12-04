// Fetch wrapper for the FitTrack API: adds the token, parses JSON and turns
// problem-details responses into an ApiError with per-field messages.
import { API_BASE } from './config'

let accessToken: string | null = null
let onUnauthorized: (() => void) | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
}

export function getAccessToken() {
  return accessToken
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string[]>

  constructor(status: number, message: string, fieldErrors: Record<string, string[]> = {}) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }

  field(name: string): string | undefined {
    const key = Object.keys(this.fieldErrors).find((k) => k.toLowerCase() === name.toLowerCase())
    return key ? this.fieldErrors[key][0] : undefined
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

export async function request<T>(method: Method, path: string, body?: unknown, init?: { form?: FormData }): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`

  let response: Response
  try {
    response = await fetch(API_BASE + path, {
      method,
      headers,
      body: init?.form ?? (body === undefined ? undefined : JSON.stringify(body)),
    })
  } catch {
    throw new ApiError(0, 'Could not reach FitTrack. Check your connection and try again.')
  }

  if (response.status === 401 && accessToken) onUnauthorized?.()

  if (!response.ok) {
    let title = `Request failed (${response.status}).`
    let errors: Record<string, string[]> = {}
    try {
      const problem = await response.json()
      if (typeof problem.title === 'string') title = problem.title
      if (problem.errors && typeof problem.errors === 'object') errors = problem.errors
    } catch {
      // not JSON; keep the generic message
    }
    throw new ApiError(response.status, title, errors)
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export const api = {
  get: <T,>(path: string) => request<T>('GET', path),
  post: <T,>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  put: <T,>(path: string, body: unknown) => request<T>('PUT', path, body),
  delete: <T = void,>(path: string) => request<T>('DELETE', path),
  upload: <T,>(path: string, form: FormData) => request<T>('PUT', path, undefined, { form }),
}

export function query(params: Record<string, string | number | null | undefined>): string {
  const parts = Object.entries(params)
    .filter(([, v]) => v !== null && v !== undefined && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
  return parts.length ? `?${parts.join('&')}` : ''
}

/** A readable message for any error, with the first field message when there is one. */
export function errorMessage(error: unknown): string | null {
  if (!error) return null
  if (error instanceof ApiError) {
    const first = Object.values(error.fieldErrors)[0]?.[0]
    return first ?? error.message
  }
  return error instanceof Error && error.message ? error.message : 'Something went wrong. Try again.'
}

export function fieldError(error: unknown, name: string): string | undefined {
  return error instanceof ApiError ? error.field(name) : undefined
}
