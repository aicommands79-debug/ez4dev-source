import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { getClient, configured, rpc, hasSession, finishCallback } from './client.js'

const Session = createContext(null)
export function useSession() { return useContext(Session) }

export function SessionProvider({ children }) {
  const {pathname} = useLocation()
  const active = configured && (!/^\/(?:tools|tool|about|privacy)(?:\/|$)/.test(pathname) || hasSession())
  const [identity, setIdentity] = useState({ loading: active, user: null })
  const [member, setMember] = useState(null)
  const [revision, refresh] = useState(0)
  const reload = useCallback(() => {
    if (identity.connectionError) window.location.reload()
    else refresh(value => value + 1)
  }, [identity.connectionError])
  const loggingOut = useRef(false)

  async function signOut() {
    const client = await getClient()
    loggingOut.current = true
    try {
      const {error} = await client.auth.signOut({scope:'local'})
      if (error) throw error
      try {
        for (const key of Object.keys(sessionStorage)) {
          if (key.startsWith('ez4dev-draft:' + identity.user.id + ':')) sessionStorage.removeItem(key)
        }
      } catch { /* Storage may be disabled. */ }
    } finally { loggingOut.current = false }
  }

  useEffect(() => {
    if (!active) return
    let stopped = false
    let subscription
    async function connect() {
      const client = await getClient()
      const response = await finishCallback(client)
      if (stopped) return
      let invalidLink = !!response?.error
      subscription = client.auth.onAuthStateChange((event, session) => {
        if (stopped) return
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') invalidLink = false
        const signedOut = event === 'SIGNED_OUT' && !loggingOut.current
        const linkError = invalidLink
        setIdentity(previous => ({
          user: session?.user ?? null, loading: false, linkError,
          expired: signedOut && !!previous.user,
        }))
        if (!session) setMember(null)
      }).data.subscription
    }
    connect().catch(error => {
      if (!stopped) setIdentity({user:null,loading:false,connectionError:error})
    })
    return () => { stopped = true; subscription?.unsubscribe() }
  }, [active])

  const id = identity.user?.id
  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    rpc('ez_read', 'me', {}, controller.signal).then(data => {
      if (!controller.signal.aborted) setMember({ id, ...data })
    }).catch(error => {
      if (!controller.signal.aborted) setMember({ id, error })
    })
    return () => controller.abort()
  }, [id, revision])

  const current = member?.id === id ? member : null
  return <Session.Provider value={{ ...identity, configured, reload, signOut,
    profile: current?.profile ?? null, admin: current?.admin === true,
    error: current?.error || identity.connectionError, loading: identity.loading || Boolean(id && !current),
  }}>{children}</Session.Provider>
}

export function useRead(action, args = {}, enabled = true) {
  const {user} = useSession()
  const [revision, setRevision] = useState(0)
  const [response, setResponse] = useState(null)
  const key = JSON.stringify([action, args, user?.id, revision])
  const reload = useCallback(() => setRevision(n => n + 1), [])
  useEffect(() => {
    if (!enabled || !configured) {
      // Reopening the same editor must wait for the latest version after a save.
      setResponse(null)
      return
    }
    const controller = new AbortController()
    const [name, params] = JSON.parse(key)
    rpc('ez_read', name, params, controller.signal)
      .then(data => { if (!controller.signal.aborted) setResponse({ key, data }) })
      .catch(error => { if (!controller.signal.aborted) setResponse({ key, error }) })
    return () => controller.abort()
  }, [key, enabled])
  const current = enabled && response?.key === key ? response : null
  return {
    data: current?.data, loading: Boolean(enabled && configured && !current),
    error: enabled && !configured ? new Error('not_configured') : current?.error, reload,
  }
}

// A tab reload or a round trip through sign-in can recover unfinished text.
// Only the current account can see its draft in this UI. Never store passwords.
export function useDraft(key, initial) {
  const {user} = useSession()
  const name = user && key ? 'ez4dev-draft:' + user.id + ':' + key : null
  function read() {
    if (name) {
      try { return JSON.parse(sessionStorage.getItem(name)) ?? initial } catch { /* optional */ }
    }
    return initial
  }
  const [entry, setEntry] = useState(() => ({name, value:read()}))
  const value = entry.name === name ? entry.value : read()
  function change(next) {
    const result = typeof next === 'function' ? next(value) : next
    setEntry({name, value:result})
    if (name) try { sessionStorage.setItem(name, JSON.stringify(result)) } catch { /* optional */ }
  }
  function clear() {
    setEntry({name, value:initial})
    if (name) try { sessionStorage.removeItem(name) } catch { /* optional */ }
  }
  return [value, change, clear]
}
