import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const button = (page, name) => page.getByRole('button', { name, exact: true })
const editor = (page, name) => page.getByRole('textbox', { name, exact: true })

async function getDownload(page, label) {
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, label).click()])
  return readFile(await download.path(), 'utf8')
}

test('CSV round-trips a quoted UTF-8 table, protects formulas and reports mismatched rows', async ({ page }) => {
  await page.goto('./tool/csv-json')
  const output = page.locator('.data-code')
  const settings = page.locator('.parameters')
  await settings.getByRole('combobox').selectOption(';')
  await editor(page, 'Input · CSV').fill('name;note\n"Çınar; 2";=1+1\nidle;"3,4"')
  await expect(output).toContainText('Çınar; 2')
  expect(JSON.parse(await output.innerText())).toEqual([{name:'Çınar; 2', note:'=1+1'}, {name:'idle', note:'3,4'}])
  await button(page, 'Use output as input').click()
  await expect(output).toContainText("'=1+1")
  await page.getByLabel('Escape spreadsheet formulas').uncheck()
  expect((await getDownload(page, 'Download .csv')).replaceAll('\r', '')).toBe('name;note\n"Çınar; 2";=1+1\nidle;3,4')
  await button(page, 'Use output as input').click()
  await editor(page, 'Input · CSV').fill('a;b\n1')
  await expect(page.getByRole('alert')).toContainText('row 2')
  await button(page, 'Undo').click()
  await expect(output).toContainText('Çınar; 2')
  await settings.getByRole('combobox').selectOption('\t')
  await editor(page, 'Input · TSV').fill('x\ty\n001\t42')
  await expect(output).toContainText('"001"')
})

test('Compare text changes, normalize nested JSON, then surface invalid JSON', async ({ page }) => {
  await page.goto('./tool/text-diff')
  const old = editor(page, 'Original')
  const next = editor(page, 'Revised')
  await old.fill('line 1\nline 2')
  await next.fill('line 1\nline 3')
  await expect(page.locator('[data-sign="-"]')).toContainText('line 2')
  await expect(page.locator('[data-sign="+"]')).toContainText('line 3')
  await page.getByLabel('Show changes only').check()
  await expect(page.locator('.line-changes')).not.toContainText('line 1')
  await button(page, 'Swap texts').click()
  await expect(next).toHaveValue('line 1\nline 2')
  await old.fill('{"b":{"y":2,"x":1},"a":2}')
  await next.fill('{"a":2,"b":{"x":1,"y":2}}')
  await button(page, 'Sorted JSON').click()
  await expect(page.locator('.output')).toContainText('No changes')
  await next.fill('{oops')
  await expect(page.getByRole('alert')).toContainText('revised text')
})

test('Markdown previews safely and exports HTML while preserving the original source', async ({ page }) => {
  const requests = []
  page.on('request', req => {
    if (req.url().includes('example.invalid')) requests.push(req.url())
  })
  await page.goto('./tool/markdown-preview')
  await editor(page, 'Markdown').fill([
    '# Example', '**Bold** ![demo](https://example.invalid/image.png)',
    '[link](https://example.invalid/)', '<img src="https://example.invalid/raw.png">',
    '<script>alert(1)</script>', '[no](javascript:alert(1))',
  ].join('\n\n'))
  const preview = page.locator('.md-preview')
  await expect(preview.locator('strong')).toHaveText('Bold')
  await expect(preview.locator('img,script,a')).toHaveCount(0)
  await expect(preview).toContainText('<script>alert(1)</script>')
  await button(page, 'HTML').click()
  const output = page.locator('.data-code')
  await expect(output).toContainText('<h1>Example</h1>')
  const html = await getDownload(page, 'Download .html')
  expect(html).toContain('<strong>Bold</strong>')
  expect(html).not.toContain('<script>')
  expect(html).not.toContain('href="javascript:')
  expect(requests).toEqual([])
})

test('Regex reports capture groups, applies native replacements, and handles errors on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('./tool/regex-tester')
  const pattern = editor(page, 'Pattern')
  await pattern.fill('(?<letter>[A-Z])([0-9])')
  await editor(page, 'Test text').fill('A3 x B7')
  await expect(page.locator('.data-regex mark')).toHaveCount(2)
  await expect(page.locator('.data-regex li').first()).toContainText('$<letter> A')
  await button(page, 'Replace').click()
  await editor(page, 'Replacement').fill('$2-$<letter>')
  await expect(page.locator('.data-code')).toHaveText('3-A x 7-B')
  await button(page, 'g · Global').click()
  await expect(page.locator('.data-code')).toHaveText('3-A x B7')
  await pattern.fill('[')
  await expect(page.getByRole('alert')).toContainText('Invalid JavaScript')
  await button(page, 'Undo').click()
  await expect(page.locator('.data-code')).toHaveText('3-A x B7')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
