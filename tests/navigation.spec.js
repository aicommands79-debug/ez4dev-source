import { expect, test } from '@playwright/test'
import { tools } from '../src/toolsRegistry.js'

if (process.env.TEST_BUILD === '1') {
  test('Static HTML includes the correct page title and guide at both forms of each URL', async ({request}) => {
    for (const tool of tools) {
      for (const suffix of ['', '/']) {
        const response = await request.get('./tool/' + tool.slug + suffix)
        expect(response.ok()).toBeTruthy()
        const html = await response.text()
        expect(html).toContain('<title>' + tool.en.title.replaceAll('&', '&amp;') + ' — ez4dev</title>')
        expect(html).toContain('<h2>How to use</h2>')
        expect(html).toContain('<h2>FAQ</h2>')
      }
    }
  })
}

test('Directory previews all modules without moving the ad or changing URL', async ({page}) => {
  await page.setViewportSize({width: 1440, height: 900})
  await page.goto('./')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(page.locator('h1')).toHaveText('easy for developers.')
  const links = page.locator('.tool-row')
  await expect(links).toHaveCount(6)
  const ad = page.locator('.ad-slot')
  const frame = await ad.boundingBox()
  expect(frame).toMatchObject({width: 336, height: 250})
  for (const [index, tool] of tools.entries()) {
    await links.nth(index).hover()
    await expect(page.locator('.preview h1')).toHaveText(tool.en.title)
    await expect(page.locator('.preview .tags li')).toHaveCount(3)
    await expect(page.locator('.preview dd')).toHaveText([tool.en.input, tool.en.output])
    expect(await ad.boundingBox()).toEqual(frame)
    await expect(page).toHaveURL('./')
  }
  await page.mouse.move(0,0)
  await expect(page.locator('h1')).toHaveText('easy for developers.')
  await links.first().focus()
  await page.keyboard.press('Tab')
  await expect(page.locator('.preview h1')).toHaveText(tools[1].en.title)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('./tool/pixel-art-scaler')
  await expect(page.locator('.workbench')).toBeVisible()
  await page.getByRole('link', {name:'ez4dev'}).click()
  await expect(page).toHaveURL('./')
})

test('EN/TR and theme persist across routes, including guides and information pages', async ({page}) => {
  await page.goto('./')
  await page.getByRole('button', {name:'TR', exact: true}).click()
  await page.locator('.theme-button').click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang','tr')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('.directory h3')).toHaveText(tools.map(item => item.tr.title))
  await page.locator('.tool-row').last().hover()
  await expect(page.locator('.preview .lede')).toHaveText(tools.at(-1).tr.description)
  await page.locator('.tool-row').last().click()
  await expect(page.locator('.workbench')).toBeVisible()
  await expect(page.locator('.guide h2')).toHaveText(['Nasıl kullanılır?', 'Kısayollar', 'Sık sorulan sorular'])
  await page.locator('summary').first().click()
  await expect(page.locator('details p').first()).toBeVisible()
  await page.getByRole('button', {name: 'Araçlar'}).click()
  await page.getByRole('link', {name: /JSON/}).click()
  await expect(page).toHaveURL('./tool/json-base64')
  await page.getByRole('textbox', {name: 'Girdi', exact: true}).fill('[123]')
  await page.getByRole('button', {name: 'EN', exact: true}).click()
  await expect(page.getByRole('textbox', {name: 'Input', exact: true})).toHaveValue('[123]')
  await expect(page.locator('.guide h2')).toHaveText(['How to use', 'Shortcuts', 'FAQ'])
  for (const label of ['About','Privacy']) {
    await page.getByRole('button', {name:'Other'}).click()
    await page.getByRole('link', {name:label, exact:true}).click()
    await expect(page.locator('h1')).toContainText(label)
    await expect(page).toHaveURL('./' + label.toLowerCase())
  }
  await page.getByRole('button', {name:'Tools'}).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('.dropdown')).toHaveCount(0)
})

test('Stacked directory keeps its position while inspecting tools with a mouse', async ({page}) => {
  await page.setViewportSize({width: 612, height: 900})
  await page.goto('./')
  await page.locator('.intro').waitFor()
  await page.evaluate(() => document.fonts.ready)
  const row = page.locator('.tool-row').first()
  const before = await row.boundingBox()
  await row.hover()
  await expect(page.getByRole('heading', {level: 1})).toHaveText(tools[0].en.title)
  expect(await row.boundingBox()).toEqual(before)
  await page.mouse.move(5,5)
  await expect(page.getByRole('heading', {level: 1})).toHaveText('easy for developers.')
})

test('At phone width all six workbenches open from the menu and fit the screen', async ({page}) => {
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  await page.setViewportSize({width: 360, height: 780})
  await page.goto('./')
  for (const tool of tools) {
    await page.getByRole('button', {name: 'Menu', exact: true}).click()
    await page.locator('.dropdown a', {hasText: tool.en.title}).click()
    await expect(page.locator('h1')).toHaveText(tool.en.title)
    await expect(page.locator('.controls')).toBeVisible()
    await expect(page.locator('.guide h2')).toHaveCount(3)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
    await expect(page).toHaveTitle(tool.en.title + ' — ez4dev')
  }
  expect(errors).toEqual([])
})
