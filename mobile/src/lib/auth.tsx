import * as SecureStore from 'expo-secure-store'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, setAccessToken, setUnauthorizedHandler } from './api'
import type { AuthResponse, Me } from './shared'

const KEY = 'fittrack.session'

interface Session {
  token: string
  expiresAt: string
  user: Me
}

interface AuthValue {
  /** False until the stored session has been read. */
  ready: boolean
  user: Me | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  register: (input: { inviteCode: string; email: string; displayName: string; password: string }) => Promise<void>
  logout: () => void
  updateUser: (user: Me) => void
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [session, setSession] = useState<Session | null>(null)

  const apply = useCallback((next: Session | null) => {
    setAccessToken(next?.token ?? null)
    setSession(next)
    const write = next ? SecureStore.setItemAsync(KEY, JSON.stringify(next)) : SecureStore.deleteItemAsync(KEY)
    write.catch(() => {
      // storage unavailable: the session lasts until the app closes
    })
  }, [])

  // Read the stored session once at start
  useEffect(() => {
    SecureStore.getItemAsync(KEY)
      .then((raw) => {
        const stored = raw ? (JSON.parse(raw) as Session) : null
        if (stored && new Date(stored.expiresAt) > new Date()) {
          setAccessToken(stored.token)
          setSession(stored)
        }
      })
      .catch(() => undefined)
      .finally(() => setReady(true))
  }, [])

  const logout = useCallback(() => apply(null), [apply])

  useEffect(() => {
    setUnauthorizedHandler(logout)
    return () => setUnauthorizedHandler(null)
  }, [logout])

  const fromResponse = useCallback(
    (r: AuthResponse) => apply({ token: r.accessToken, expiresAt: r.expiresAt, user: r.user }),
    [apply],
  )

  const value = useMemo<AuthValue>(
    () => ({
      ready,
      user: session?.user ?? null,
      token: session?.token ?? null,
      login: async (email, password) => fromResponse(await api.post<AuthResponse>('/api/auth/login', { email, password })),
      register: async (input) =>
        fromResponse(
          await api.post<AuthResponse>('/api/auth/register', {
            ...input,
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          }),
        ),
      logout,
      updateUser: (user) => {
        if (session) apply({ ...session, user })
      },
    }),
    [ready, session, apply, fromResponse, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
