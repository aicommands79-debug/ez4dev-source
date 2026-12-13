import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

const button = (page, name) => page.getByRole('button', { name, exact: true })
async function save(page, name) {
  const [file] = await Promise.all([page.waitForEvent('download'), button(page, name).click()])
  return readFile(await file.path())
}

test('Easing curves support numeric edits, arrows, dragging, undo and playback', async ({ page }) => {
  await page.goto('./tool/easing-editor')
  const x = page.getByRole('spinbutton', { name: 'X1' })
  await x.fill('0.3')
  const curve = page.locator('.easing-code')
  await expect(curve).toHaveText('cubic-bezier(0.3, 0, 0.58, 1)')
  const point = page.getByRole('button', { name: /Control point 1/ })
  await point.press('ArrowRight')
  await expect(x).toHaveValue('0.31')
  await point.scrollIntoViewIfNeeded()
  const bounds = await point.boundingBox()
  await page.mouse.move(bounds.x + 22, bounds.y + 22)
  await page.mouse.down()
  await page.mouse.move(bounds.x + 74, bounds.y, { steps: 4 })
  await page.mouse.up()
  await expect(x).not.toHaveValue('0.31')
  await button(page, 'Undo').click()
  await expect(x).toHaveValue('0.31')
  await page.getByRole('spinbutton', { name: 'Duration' }).fill('3000')
  await button(page, 'Play').click()
  await button(page, 'Stop').click()
  await expect(button(page, 'Play')).toBeVisible()
})

test('Trimmer plays loop and exports exact millisecond selection as PCM16 WAV', async ({ page }) => {
  await page.goto('./tool/audio-trimmer')
  await page.getByRole('spinbutton', { name: 'Start' }).fill('500')
  await page.getByRole('spinbutton', { name: 'End' }).fill('1500')
  await button(page, 'Loop').click()
  await expect(button(page, 'Loop')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Play').click()
  await button(page, 'Stop').click()
  const wav = await save(page, 'Download WAV')
  expect(wav.toString('ascii', 0, 4)).toBe('RIFF')
  expect(wav.readUInt16LE(34)).toBe(16)
  expect(wav.readUInt32LE(40)).toBe(2 * 44100)
  const picker = page.locator('input[type=file]')
  await picker.setInputFiles({ name: 'loop.wav', mimeType: 'audio/wav', buffer: wav })
  await expect(page.getByText('loop.wav')).toBeVisible()
  await expect(page.getByRole('spinbutton', { name: 'End' })).toHaveValue('1000')
  await page.getByRole('slider', { name: 'Start' }).press('ArrowRight')
  await expect(page.getByRole('spinbutton', { name: 'Start' })).toHaveValue('1')
})

test('Tiled inspector checks nested chunks, ignores flip bits and locates invalid GIDs', async ({ page }) => {
  await page.goto('./tool/tiled-inspector')
  const picker = page.locator('input[type=file]')
  const map = {
    width: 0, height: 0, tilewidth: 16, tileheight: 16,
    tilesets: [{ firstgid: 1, tilecount: 2 }],
    layers: [{ type: 'group', name: 'World', layers: [
      { type: 'tilelayer', name: 'Floor', chunks: [{ x: -2, y: -1, width: 2, height: 1, data: [0x80000002, 3] }] },
      { type: 'objectgroup', name: 'Actors', objects: [{ x: 0, y: 0, id: 1, name: 'Player' }] },
    ] }],
  }
  await picker.setInputFiles({ name: 'map.tmj', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(map)) })
  await expect(page.getByText('Invalid GIDs · 1')).toBeVisible()
  await expect(page.getByText('World / Floor · GID 3 · (-1, -1)')).toBeVisible()
  await page.getByRole('combobox', { name: 'Layer', exact: true }).selectOption('1')
  await expect(page.getByText('Invalid GIDs · 0')).toBeVisible()
  await page.getByText('Object positions', { exact: true }).click()
  await expect(page.getByText('Player · (0, 0)')).toBeVisible()
  const report = JSON.parse((await save(page, 'Download JSON report')).toString())
  expect(report.invalid).toBe(1)
  expect(report.layers[0].used).toBe(1)
  await picker.setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(page.getByRole('alert')).toContainText('valid Tiled JSON map')
})

test('QR generator validates content and exports scaled PNG and SVG on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('./tool/qr-generator')
  const field = page.getByRole('textbox', { name: 'Text or URL' })
  await field.fill('')
  await expect(button(page, 'Download PNG')).toBeDisabled()
  await field.fill('İstanbul')
  await page.getByRole('spinbutton', { name: 'Pixels per module' }).fill('8')
  const png = await save(page, 'Download PNG')
  expect(png.toString('ascii', 1, 4)).toBe('PNG')
  expect(png.readUInt32BE(16)).toBe((21 + 8) * 8)
  expect(png.readUInt32BE(20)).toBe(png.readUInt32BE(16))
  const svg = (await save(page, 'Download SVG')).toString()
  expect(svg).toContain('width="232"')
  expect(svg).toContain('<path')
  expect(await page.evaluate(text => new DOMParser().parseFromString(text, 'image/svg+xml').documentElement.tagName, svg)).toBe('svg')
  await field.fill('a'.repeat(4000))
  await expect(page.getByRole('alert')).toContainText('Too much data')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
