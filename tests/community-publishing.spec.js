import { expect, test } from '@playwright/test'
import { mockSession } from './community-session.js'

// These responses are confined to Playwright and never reach Supabase.
const profile = { id: '11111111-1111-4111-8111-111111111111', username: 'reader', display_name: 'Reader' }
const id = '22222222-2222-4222-8222-222222222222'
const answer = '33333333-3333-4333-8333-333333333333'
const created_at = '2026-01-01T00:00:00Z'
const topic = { id, title: 'Unit check', category: 'web', created_at, author: profile, author_id: profile.id, body: 'Body', reply_count: 0 }
const button = (page,name) => page.getByRole('button',{name,exact:true})
const input = (page,name) => page.getByRole('textbox',{name,exact:true})

async function isolate(page, handle) {
  const writes = []
  await page.route('**/rest/v1/rpc/*', async route => {
    const { p_action, p_args } = route.request().postDataJSON()
    if (route.request().url().endsWith('/ez_write')) writes.push([p_action, p_args])
    const result = handle(p_action,p_args)
    if (result instanceof Error) return route.fulfill({status:403,json:{code:'42501',message:result.message}})
    return route.fulfill({json:result ?? []})
  })
  return writes
}

test('Public forum supports pagination, search, category filtering and authenticated posting gates', async ({page}) => {
  await page.setViewportSize({width:320,height:720})
  const writes = await isolate(page,(name, args) => {
    if (name !== 'topics' || args.q || args.category) return []
    return Array.from({length:args.offset ? 1 : args.limit}, (_,index) => ({
      ...topic, id:String(index + args.offset), title:'Entry ' + (index + args.offset),
    }))
  })
  await page.goto('./forum')
  await button(page,'Next').click()
  await expect(page.getByText('Entry 12',{exact:true})).toBeVisible()
  await page.getByRole('combobox',{name:'Category'}).selectOption('games')
  await expect(page).toHaveURL(/category=games$/)
  await page.getByRole('searchbox').fill('kapalı')
  await button(page,'Search').click()
  await expect(page.getByText(/No matching topics/)).toBeVisible()
  await button(page,'Clear filters').click()
  await expect(page.locator('.pub-title')).toHaveCount(12)
  await page.getByRole('link',{name:'New topic'}).click()
  await expect(page.getByText('Sign in required')).toBeVisible()
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('textarea')).toHaveCount(0)
  expect(writes).toEqual([])
})

test('Topic draft survives reload, blocked saves are recoverable, replies and accepted answer update', async ({page}) => {
  let current = {...topic}
  let blocked = true
  let replies = []
  const writes = await isolate(page,(name,args) => {
    if (name === 'create_topic') {
      if (blocked) return new Error('forbidden')
      current = {...current, ...args}
    }
    if (name === 'topic' || name === 'create_topic') return current
    if (name === 'reply') {
      replies = [{id:answer,created_at,author:profile,body:args.body}]
      current.reply_count = 1
      return replies[0]
    }
    if (name === 'replies') return replies
    if (name === 'accept') {
      current.accepted_reply_id = args.reply_id
      return current
    }
  })
  await mockSession(page,{profile})
  await page.goto('./forum/new')
  await input(page,'Topic title').fill('Draft topic')
  await input(page,'Topic body').fill('**Draft body**')
  await page.reload()
  await expect(input(page,'Topic body')).toHaveValue('**Draft body**')
  await button(page,'Preview Markdown').click()
  await expect(page.locator('.pub-editor strong')).toHaveText('Draft body')
  await button(page,'Publish topic').click()
  await expect(page.getByRole('alert')).toContainText('access')
  await expect(input(page,'Topic title')).toHaveValue('Draft topic')
  blocked = false
  await button(page,'Publish topic').click()
  await expect(page.locator('h1')).toHaveText('Draft topic')
  await input(page,'Your reply').fill('Answer')
  await button(page,'Post reply').click()
  await expect(page.locator('.pub-response')).toContainText('Answer')
  await button(page,'Accept answer').click()
  await expect(page.locator('.pub-accepted')).toHaveText('Accepted answer')
  await page.getByRole('link',{name:'Go to accepted answer'}).click()
  await expect(page.locator('.pub-response')).toBeFocused()
  await button(page,'Unaccept answer').click()
  await expect(button(page,'Accept answer')).toBeVisible()
  expect(writes.at(-1)).toEqual(['accept',{topic_id:id,reply_id:null}])
})

test('Article index follows language, renders safe Markdown and rejects ordinary users in the editor',async ({page}) => {
  const external = []
  await page.route('https://blocked.invalid/**',route => { external.push(route.request().url()); return route.abort() })
  const post = { id, slug:id, title:'Başlık', summary:'Özet', author:profile, lang:'tr', tags:['Unicode'], published_at:created_at,
    body:'# Alt başlık\n\n<img src="https://blocked.invalid/j.png">\n\n![Şekil](https://blocked.invalid/p.png)\n\n[x](javascript:alert(1))\n\n[Araca dön](/tools)' }
  const writes = await isolate(page,(name,args) => {
    if (name === 'posts') return args.lang === 'tr' ? [post] : []
    if (name === 'post') return post
    if (name === 'editor') throw new Error('Private data requested by a member')
  })
  await mockSession(page,{profile})
  await page.goto('./blog')
  await expect(page.getByText(/No articles have been published/)).toBeVisible()
  await button(page,'TR').click()
  await page.getByRole('link',{name:'Başlık'}).click()
  await expect(page.locator('h1')).toHaveText('Başlık')
  await expect(page.locator('article h2')).toHaveText('Alt başlık')
  await expect(page.locator('article img,article script,article a[href^="javascript:"]')).toHaveCount(0)
  await expect(page.locator('article a[href$="/tools"]')).toHaveCount(1)
  expect(external).toEqual([])
  await page.goto('./admin/blog')
  await expect(page.getByRole('alert')).toContainText('yetkiniz')
  expect(writes).toEqual([])
})

test('Blog editor requires admin access and validates scheduling before saving',async ({page}) => {
  let stored
  const writes = await isolate(page,(name,args) => {
    if (name === 'save_post') stored = {id,slug:id,author:profile,...args}
    if (name === 'editor') return stored ? [stored] : []
    return stored
  })
  await mockSession(page,{profile,admin:true})
  await page.goto('./admin/blog')
  await page.getByRole('link',{name:'New article'}).click()
  await input(page,'Title').fill('Title only')
  await button(page,'Save draft').click()
  await expect(page.getByText('Article saved · Draft')).toBeVisible()
  await page.getByRole('link',{name:'Edit',exact:true}).click()
  await input(page,'Summary').fill('A short summary')
  await input(page,'Article body').fill('## A heading')
  await page.getByRole('combobox',{name:'Publication status'}).selectOption('scheduled')
  const when = page.locator('input[type=datetime-local]')
  await when.fill('2020-10-01T12:00')
  await button(page,'Schedule article').click()
  await expect(page.getByRole('alert')).toContainText('future')
  expect(writes).toHaveLength(1)
  await when.fill('2099-10-01T12:00')
  await button(page,'Schedule article').click()
  await expect(page.getByText('Article saved · Scheduled')).toBeVisible()
  expect(writes.at(-1)[1]).toMatchObject({id,status:'scheduled',title:'Title only'})
  await page.getByRole('link',{name:'Edit',exact:true}).click()
  await page.getByRole('combobox',{name:'Publication status'}).selectOption('published')
  await button(page,'Publish now').click()
  await expect(page.getByText('Article saved · Published')).toBeVisible()
  expect(writes.at(-1)[1].published_at).toBeUndefined()
})
