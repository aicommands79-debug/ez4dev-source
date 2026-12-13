const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) && /^sb_publishable_[\w-]+$/.test(key)

export function hasSession() {
  if (!configured || import.meta.env.SSR) return false
  try {
    return !!localStorage.getItem('sb-' + new URL(url).hostname.split('.')[0] + '-auth-token')
  } catch { return true }
}

// A visitor who opens a built-in tool directly does not need the Supabase bundle.
let pending
export async function getClient() {
  if (!configured || import.meta.env.SSR) throw new Error('not_configured')
  if (!pending) {
    pending = import('@supabase/supabase-js').then(({createClient}) => createClient(url, key, {
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })).catch(error => { pending = null; throw error })
  }
  return pending
}

// Only consume PKCE responses on the two explicit callback routes, once per document.
let callback
export function finishCallback(client) {
  if (callback) return callback
  const target = new URL(location.href)
  if (!['account','reset-password'].some(path => target.pathname.replace(/\/$/,'') === import.meta.env.BASE_URL + path)) return
  const code = target.searchParams.get('code')
  const failed = target.searchParams.has('error') || new URLSearchParams(target.hash.slice(1)).has('error')
  if (!failed && !code) return
  history.replaceState(history.state, '', target.pathname)
  callback = failed ? Promise.resolve({error: new Error('expired')}) : client.auth.exchangeCodeForSession(code)
  return callback
}

export async function rpc(name, action, args, signal) {
  const client = await getClient()
  const operation = client.rpc(name, { p_action: action, p_args: args ?? {} })
  if (signal) operation.abortSignal(signal)
  const { data, error } = await operation
  if (error) throw error
  return data
}

export async function write(action, args) {
  const client = await getClient()
  const { data, error } = await client.auth.getSession()
  if (error || !data.session) throw new Error('auth_required')
  return rpc('ez_write', action, args)
}
