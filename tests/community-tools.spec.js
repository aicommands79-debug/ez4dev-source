import { test, expect } from '@playwright/test'
import { mockSession } from './community-session.js'

// Intercept every community RPC. No test writes or fixtures reach Supabase.
const author = { id: '11111111-1111-4111-8111-111111111111', username: 'tester', display_name: 'Tester' }
const tool = {
  id: '22222222-2222-4222-8222-222222222222', slug: 'entry', title: 'Tool A',
  summary: 'Test description', description: '<script>throw 1</script>', version: '1.0', category: 'Image',
  license: 'MIT', url: 'https://example.invalid/tool', permissions: ['Clipboard read'], changelog: '',
  screenshots: ['https://example.invalid/shot.png'], author, status: 'published', reply_count: 0,
  published_at: '2026-01-02T00:00:00Z', created_at: '2026-01-01T00:00:00Z',
}

async function fixtures(page, handler) {
  const actions = []
  await page.route('**/rest/v1/rpc/*', route => {
    const {p_action, p_args} = route.request().postDataJSON()
    actions.push({action:p_action, args:p_args})
    const response = handler(p_action, p_args)
    return route.fulfill(response instanceof Error
      ? {status:400, json:{message:response.message, code:'P0001'}}
      : {json:response ?? []})
  })
  return actions
}

const button = (page, name) => page.getByRole('button', {name, exact:true})
const input = (page, name) => page.getByRole('textbox', {name, exact:true})
const fits = async page => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

test('Public directory starts empty, searches and shows inert reviewed links on a narrow screen', async ({page}) => {
  await page.setViewportSize({width:320, height:710})
  const other = []
  await page.route('https://example.invalid/**', route => {other.push(route.request().url()); return route.abort()})
  await fixtures(page, (action,args) => {
    if (action === 'tools') return args.q === 'Tool' ? [tool] : []
    if (action === 'tool') return tool
  })
  await page.goto('./community')
  await expect(page.getByText('No community tools have been published yet.')).toBeVisible()
  const search = page.getByRole('searchbox')
  await search.fill('Tool')
  await search.press('Enter')
  await expect(page).toHaveURL(/q=Tool/)
  await button(page,'Image').click()
  await expect(page).toHaveURL(/category=Image/)
  await fits(page)
  await page.getByRole('link', {name:tool.title, exact:true}).click()
  await expect(page.locator('h1')).toHaveText(tool.title)
  await expect(page.getByText(tool.description)).toBeVisible()
  await expect(page.locator('main iframe, main img, main script')).toHaveCount(0)
  const external = page.getByRole('link', {name:'Open on example.invalid'})
  await expect(external).toHaveAttribute('rel', /noopener noreferrer/)
  await expect(external).toHaveAttribute('target','_blank')
  await expect(page.getByText('Clipboard read')).toBeVisible()
  await button(page,'TR').click()
  await expect(page.getByRole('heading',{name:'İstenen izinler'})).toBeVisible()
  await fits(page)
  expect(other).toEqual([])
})

test('Submission saves incomplete drafts, blocks invalid destinations and queues a reviewed version', async ({page}) => {
  let mine = []
  const calls = await fixtures(page, (action,args) => {
    if (action === 'mine') return mine
    if (action === 'save_tool') {
      mine = [{...tool,...args,id:tool.id}]
      return mine[0]
    }
  })
  await mockSession(page,{profile:author})
  await page.setViewportSize({width:390,height:820})
  await page.goto('./submit-tool')
  await input(page,'Title').fill(tool.title)
  await button(page,'Save draft').click()
  await expect(page.getByText('Draft saved.')).toBeVisible()
  await expect(page.getByRole('heading', {name:'Edit submission'})).toBeVisible()
  await expect(input(page,'Title')).toHaveValue(tool.title)
  await input(page,'Summary').fill(tool.summary)
  await input(page,'Description').fill(tool.description)
  await input(page,'Category').fill(tool.category)
  await input(page,'Version').fill(tool.version)
  await input(page,'License').fill(tool.license)
  const link = input(page,'Tool URL (HTTPS)')
  await link.fill('https://name:pass@example.invalid/a')
  await button(page,'Send for review').click()
  await expect(link).toHaveAttribute('aria-invalid','true')
  await expect(link).toBeFocused()
  await link.fill(tool.url)
  await input(page,'Browser permissions').fill(tool.permissions.join('\n'))
  await input(page,'Screenshot links (optional)').fill(tool.screenshots[0])
  await button(page,'Send for review').click()
  await expect(page.getByText(/Under review ·/)).toBeVisible()
  expect(calls.filter(row => row.action === 'save_tool').map(row => row.args.status)).toEqual(['draft','pending'])
  expect(mine[0].permissions).toEqual(tool.permissions)
  expect(mine[0].screenshots).toEqual(tool.screenshots)
  await fits(page)
})

test('Member cannot request private moderation queues', async ({page}) => {
  const calls = await fixtures(page, () => [])
  await mockSession(page, {profile:author})
  await page.goto('./admin')
  await expect(page.getByRole('alert')).toContainText('You do not have access')
  expect(calls.some(row => ['pending','reports'].includes(row.action))).toBe(false)
})

test('Admin must verify the exact URL, can remove reported content and separately resolve the report', async ({page}) => {
  let queue = [{...tool,status:'pending',published_at:null}]
  let reports = [{id:'33333333-3333-4333-8333-333333333333',kind:'tool',target_id:tool.id,
    reason:'Review needed',created_at:tool.created_at,target:tool}]
  const calls = await fixtures(page, (action,args) => {
    if (action === 'pending') return queue
    if (action === 'reports') return reports
    if (action === 'moderate' && args.status === 'published') queue = []
    if (action === 'moderate' && args.status === 'removed') reports[0].target = {...tool,status:'removed'}
    if (action === 'resolve') reports = []
    return {}
  })
  await mockSession(page,{profile:author,admin:true})
  await page.setViewportSize({width:320,height:720})
  await page.goto('./admin')
  const decision = page.getByRole('combobox', {name:'Decision'})
  await decision.selectOption('published')
  const publish = button(page,'Approve and publish')
  await expect(publish).toBeDisabled()
  await page.getByRole('checkbox', {name:/I verified/}).check()
  await publish.click()
  await expect(page.getByText('Tool published.')).toBeVisible()
  expect(calls.find(row => row.action === 'moderate').args).toMatchObject({
    target_id:tool.id, status:'published', verified:true, reviewed_url:tool.url,
  })
  await page.getByRole('link',{name:'Reports',exact:true}).click()
  await expect(page.getByText('Review needed')).toBeVisible()
  await decision.selectOption('removed')
  await button(page,'Remove content').click()
  await expect(page.getByText('This content is no longer public.')).toBeVisible()
  await decision.selectOption('resolved')
  await button(page,'Close report').click()
  await expect(page.getByText('No open reports.')).toBeVisible()
  await fits(page)
})
