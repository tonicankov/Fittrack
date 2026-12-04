/** The FitTrack server. EXPO_PUBLIC_API_URL overrides it at build time, e.g. for a test server. */
export const API_BASE = (process.env.EXPO_PUBLIC_API_URL ?? 'https://fittrackt.duckdns.org').replace(/\/$/, '')

/** Avatar and other server paths come relative ("/api/users/…"); the app needs them absolute. */
export const absolute = (path: string | null | undefined) => (path ? (path.startsWith('http') ? path : API_BASE + path) : null)
