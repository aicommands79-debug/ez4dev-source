import { loadEnv } from 'vite'
const url = loadEnv('development',process.cwd(),'VITE_').VITE_SUPABASE_URL || 'https://ez4dev-fixture.supabase.co'
// Network fixtures live only inside the isolated Playwright context.
export async function mockSession(page, {profile = null, admin = false} = {}) {
  const user = { id: profile?.id ?? '11111111-1111-4111-8111-111111111111', email: 'member@example.invalid', role: 'authenticated', aud: 'authenticated' }
  const session = { user, token_type: 'bearer', access_token: 'test.session.local', refresh_token: 'test', expires_in: 3600, expires_at: Math.floor(Date.now()/1000) + 3600 }
  await page.addInitScript(({ value, project }) => localStorage.setItem('sb-' + project + '-auth-token', JSON.stringify(value)),
    {value:session, project: new URL(url).hostname.split('.')[0]})
  await page.route('**/auth/v1/**', route => route.fulfill({json: user}))
  await page.route('**/rest/v1/rpc/ez_read', route => {
    if (route.request().postDataJSON().p_action !== 'me') return route.fallback()
    return route.fulfill({ json: { profile, admin } })
  })
  return user
}
