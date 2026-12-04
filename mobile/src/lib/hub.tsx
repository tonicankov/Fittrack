import { HttpTransportType, HubConnectionBuilder, LogLevel, type HubConnection } from '@microsoft/signalr'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AppState } from 'react-native'
import { API_BASE } from './config'

interface HubState {
  connection: HubConnection | null
  /** Goes up after every reconnect and every return to the app, so screens reload what they missed. */
  refreshes: number
}

const HubContext = createContext<HubState>({ connection: null, refreshes: 0 })

/** One live connection for the feed while logged in. Phones drop it in the background, so it restarts on return. */
export function FeedHubProvider({ token, children }: { token: string | null; children: ReactNode }) {
  const [state, setState] = useState<HubState>({ connection: null, refreshes: 0 })

  useEffect(() => {
    if (!token) return
    const connection = new HubConnectionBuilder()
      .withUrl(`${API_BASE}/hubs/feed`, {
        accessTokenFactory: () => token,
        transport: HttpTransportType.WebSockets,
        skipNegotiation: true,
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.None)
      .build()

    let active = true
    const bump = () => active && setState((s) => ({ ...s, refreshes: s.refreshes + 1 }))
    connection.onreconnected(bump)

    const start = () =>
      connection
        .start()
        .then(() => active && setState((s) => ({ ...s, connection })))
        .catch(() => undefined) // the feed still loads on every visit

    void start()
    const subscription = AppState.addEventListener('change', (status) => {
      if (status !== 'active') return
      bump()
      if (connection.state === 'Disconnected') void start()
    })

    return () => {
      active = false
      subscription.remove()
      setState((s) => ({ ...s, connection: null }))
      void connection.stop()
    }
  }, [token])

  return <HubContext.Provider value={state}>{children}</HubContext.Provider>
}

export function useHubEvent<T>(event: string, handler: (payload: T) => void) {
  const { connection } = useContext(HubContext)
  const latest = useRef(handler)
  useEffect(() => {
    latest.current = handler
  })
  useEffect(() => {
    if (!connection) return
    const listener = (payload: T) => latest.current(payload)
    connection.on(event, listener)
    return () => connection.off(event, listener)
  }, [connection, event])
}

export function useHubRefreshes() {
  return useContext(HubContext).refreshes
}
