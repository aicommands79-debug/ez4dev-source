import { expect, test } from '@playwright/test'
import axe from 'axe-core'
import { mockSession } from './community-session.js'
import { tools } from '../src/toolsRegistry.js'

const routes = ['', 'tools', 'about', 'privacy', ...tools.map(t => 'tool/' + t.slug)]
const community = ['community','community/tools/absent','forum','forum/new','forum/00000000-0000-0000-0000-000000000000',
  'submit-tool','blog','blog/absent','profile/absent','login','signup','forgot-password','reset-password','account','admin','admin/blog']
const privateRoutes = ['account','submit-tool','forum/new','admin','admin/blog','admin/blog?new=1','reset-password']
const sizes = [[320, 710], [390, 844], [768, 1024], [1366, 860]]
test.use({ hasTouch: true, contextOptions: { reducedMotion: 'reduce' } })

for (const lang of ['en', 'tr']) {
  for (const signedIn of [false,true]) test('Layouts and automated WCAG checks in both themes · ' + lang + (signedIn?' member':' visitor'), async ({page}) => {
    test.setTimeout(180000)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const failures = new Set()
    page.on('pageerror', err => failures.add(page.url() + ' ' + err.message))
    await page.route('https://**/*', route => route.abort())
    await page.addInitScript(code => localStorage.setItem('ez4dev-lang', code), lang)
    await page.route('**/rest/v1/rpc/*', route => {
      const action = route.request().postDataJSON().p_action
      return ['topic','post','tool','profile'].includes(action)
        ? route.fulfill({contentType:'application/json',body:'null'})
        : route.fulfill({json:[]})
    })
    if (signedIn) await mockSession(page,{profile:{username:'member',display_name:'Account'},admin:true})
    for (const route of signedIn ? privateRoutes : [...routes,...community]) {
      await page.goto('./' + route)
      await page.waitForSelector(route.startsWith('tool/') ? '.workbench' : '#main-content')
      if (privateRoutes.includes(route) || community.includes(route)) {
        await expect(page.locator('main')).not.toContainText(/Loading…|Yükleniyor…/)
      }
      await expect(page.locator('main h1')).toHaveCount(1)
      await page.addScriptTag({ content: axe.source })
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height })
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
        const actual = await page.evaluate(() => document.documentElement.scrollWidth)
        if (actual > width) failures.add([lang, route, width, 'overflow', actual].join(' '))
      }
      await page.setViewportSize({ width: 320, height: 710 })
      for (let i = 0; i < 2; i++) {
        if (i) {
          const before = await page.locator('html').getAttribute('data-theme')
          await page.locator('.theme-button').click()
          await expect(page.locator('html')).not.toHaveAttribute('data-theme', before)
          await page.evaluate(() => Promise.all(document.getAnimations().filter(a => a instanceof CSSTransition).map(a => a.finished)))
        }
        const issues = await page.evaluate(async () => {
          const report = await window.axe.run({runOnly: {type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})
          return report.violations.flatMap(v => v.nodes.map(n => [document.documentElement.dataset.theme, v.id, n.target.join(' '), n.failureSummary]))
        })
        for (const issue of issues) failures.add([lang, route, ...issue].join(' '))
      }
    }
    expect([...failures]).toEqual([])
  })
}
