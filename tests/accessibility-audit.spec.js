import { expect, test } from '@playwright/test'
import axe from 'axe-core'
import { tools } from '../src/toolsRegistry.js'

const routes = ['', 'tools', 'about', 'privacy', ...tools.map(t => 'tool/' + t.slug)]
const sizes = [[320, 710], [768, 1024], [1366, 860]]
test.use({ hasTouch: true, contextOptions: { reducedMotion: 'reduce' } })

for (const lang of ['en', 'tr']) {
  test('All layouts fit and pass automated WCAG checks in both themes · ' + lang, async ({page}) => {
    test.setTimeout(180000)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const failures = new Set()
    page.on('pageerror', err => failures.add(page.url() + ' ' + err.message))
    await page.route('https://**/*', route => route.abort())
    await page.addInitScript(code => localStorage.setItem('ez4dev-lang', code), lang)
    for (const route of routes) {
      await page.goto('./' + route)
      await page.waitForSelector(route.startsWith('tool/') ? '.workbench' : '#main-content')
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
