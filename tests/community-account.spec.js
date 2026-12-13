import { expect, test } from '@playwright/test'

const user = { id: '12121212-1212-4121-8121-121212121212', email: 'login@example.invalid', role: 'authenticated', aud: 'authenticated' }
const session = { user, token_type:'bearer', access_token:'test.session.local', refresh_token:'local', expires_in:3600 }
const submit = page => page.locator('main form button').first().click()
const email = page => page.locator('input[type=email]')
const password = page => page.locator('input[type=password]')

test.beforeEach(async ({page}) => {
  // Strict network boundary for account tests. Do not email, sign in or write against any actual service.
  await page.route('https://**/*',route => route.abort())
  await page.setViewportSize({width:390,height:844})
})

test('Sign-up, PKCE verification and recovery callbacks point to this deployment', async ({page,baseURL})=>{
  const callbacks = []
  let updates = 0
  await page.route('**/rest/v1/rpc/ez_read',route=>route.fulfill({json:{profile:null,admin:false}}))
  await page.route('**/auth/v1/**',route=>{
    const url=new URL(route.request().url())
    const data=route.request().postDataJSON()
    if (url.pathname.endsWith('/token')) {
      expect(url.searchParams.get('grant_type')).toBe('pkce')
      expect(data.code_verifier.length).toBeGreaterThan(30)
      return route.fulfill({json:session})
    }
    if (url.pathname.endsWith('/user')) {
      if (route.request().method()==='PUT') updates++
      return route.fulfill({json:user})
    }
    if (url.pathname.endsWith('/logout')) return route.fulfill({status:204})
    callbacks.push([url.searchParams.get('redirect_to'), data.code_challenge_method])
    return route.fulfill({json:url.pathname.endsWith('/recover')?{}:user})
  })
  await page.goto('./signup')
  await email(page).fill(user.email)
  await password(page).fill('local-testing-only')
  await submit(page)
  await expect(page.getByText('Check your inbox to confirm your email.')).toBeVisible()
  await page.goto('./account?code=signup-test')
  await expect(page.getByText(user.email)).toBeVisible()
  await expect(page).toHaveURL('./account')
  await page.getByRole('button',{name:'Sign out'}).click()
  await expect(page).toHaveURL('./')
  await page.goto('./forgot-password')
  await email(page).fill(user.email)
  await submit(page)
  await expect(page.getByText(/If this address/)).toBeVisible()
  expect(callbacks).toEqual([[baseURL+'account','s256'],[baseURL+'reset-password','s256']])
  await page.goto('./reset-password?code=recovery-test')
  await expect(password(page)).toBeVisible()
  await expect(page).toHaveURL('./reset-password')
  await password(page).fill('local-new-test-password')
  await submit(page)
  await expect(page).toHaveURL('./account')
  expect(updates).toBe(1)
})

test('Login errors, profile completion, private account, draft cleanup and explicit logout', async ({page})=>{
  let profile = null
  let attempt = 0
  await page.route('**/auth/v1/**',route=>{
    const path=new URL(route.request().url()).pathname
    if (path.endsWith('/token')) {
      if (!attempt++) return route.fulfill({status:400,json:{error_code:'invalid_credentials',msg:'invalid_credentials'}})
      return route.fulfill({json:session})
    }
    if (path.endsWith('/logout')) return route.fulfill({status:204})
    return route.fulfill({json:user})
  })
  await page.route('**/rest/v1/rpc/*',route=>{
    const {p_action,p_args} = route.request().postDataJSON()
    if (p_action==='save_profile') {
      expect(p_args).not.toHaveProperty('email')
      profile={id:user.id,...p_args}
    }
    return route.fulfill({json:p_action==='me'?{profile,admin:false}:p_action==='profile'?profile:[]})
  })
  await page.goto('./forum/new')
  await page.locator('main').getByRole('link',{name:'Sign in'}).click()
  await email(page).fill(user.email)
  await password(page).fill('test-local')
  await submit(page)
  await expect(page.getByRole('alert')).toHaveText('Check your email and password.')
  await submit(page)
  await expect(page).toHaveURL('./forum/new')
  await page.getByRole('link',{name:'Account settings'}).click()
  await page.locator('[name=username]').fill('new_member')
  await page.locator('[name=display_name]').fill('Member')
  await page.getByRole('button',{name:'Save profile'}).click()
  await expect(page).toHaveURL('./forum/new')
  await page.getByLabel('Topic title').fill('local draft')
  expect(await page.evaluate(()=>Object.keys(sessionStorage).some(k=>k.startsWith('ez4dev-draft:')))).toBe(true)
  await page.locator('.account-access').click()
  await page.getByRole('link',{name:'View profile'}).click()
  await expect(page.locator('h1')).toHaveText('Member')
  await expect(page.locator('body')).not.toContainText(user.email)
  await expect(page.getByRole('link',{name:'Moderation'})).toHaveCount(0)
  await page.locator('.account-access').click()
  await page.getByRole('button',{name:'Sign out'}).click()
  await expect(page).toHaveURL('./')
  expect(await page.evaluate(()=>Object.keys(sessionStorage).some(k=>k.startsWith('ez4dev-draft:')))).toBe(false)
  await page.locator('.account-access').click()
  await expect(page.locator('main')).not.toContainText('Your session expired')
})

test('Expired links and transient read errors are localized and recoverable',async ({page})=>{
  await page.goto('./reset-password?error=access_denied&error_code=otp_expired')
  await page.getByRole('button',{name:'TR',exact:true}).click()
  await expect(page.getByRole('alert')).toContainText('Bağlantı geçersiz')
  await expect(page).toHaveURL('./reset-password')
  await expect(password(page)).toHaveCount(0)
  let retry=false
  await page.route('**/rest/v1/rpc/ez_read',route=>retry?route.fulfill({json:[]}):route.fulfill({status:400,json:{code:'PGRST202'}}))
  await page.goto('./community')
  await expect(page.getByRole('alert')).toContainText('Topluluk hizmetlerine ulaşılamıyor')
  retry=true
  await page.getByRole('button',{name:'Tekrar dene'}).click()
  await expect(page.getByText('Henüz topluluk aracı yayımlanmadı.')).toBeVisible()
})

test('Anonymous local tools run independently without a community request',async ({page})=>{
  const hits=[]
  page.on('request',request=>{if(request.url().includes('supabase.co')) hits.push(request.url())})
  await page.goto('./tool/json-base64')
  await page.getByRole('textbox',{name:'Input',exact:true}).fill('{"local":42}')
  await expect(page.locator('.workbench')).toBeVisible()
  expect(hits).toEqual([])
})
