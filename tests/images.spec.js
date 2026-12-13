import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

const pixels = [
  [255, 0, 0, 255], [0, 255, 0, 255],
  [0, 0, 255, 255], [0, 0, 0, 0],
]

async function uploadSprite(page, slug) {
  await page.goto('./tool/' + slug, { waitUntil: 'domcontentloaded' })
  const png = await page.evaluate(colors => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 2
    const rgba = new Uint8ClampedArray(colors.flat())
    canvas.getContext('2d').putImageData(new ImageData(rgba, 2, 2), 0, 0)
    return canvas.toDataURL('image/png').split(',')[1]
  }, pixels)
  await page.locator('input[type=file]').setInputFiles({
    name: 'sprite.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png, 'base64'),
  })
  await expect(page.getByText('sprite', { exact: true })).toBeVisible()
}

async function readPng(page, trigger, filename) {
  const pending = page.waitForEvent('download')
  await trigger()
  const download = await pending
  expect(download.suggestedFilename()).toBe(filename)
  const png = await readFile(await download.path())
  expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10])
  return page.evaluate(async data => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + data
    await image.decode()
    const canvas = document.createElement('canvas')
    const width = canvas.width = image.width
    const height = canvas.height = image.height
    const context = canvas.getContext('2d')
    context.drawImage(image, 0, 0)
    return { width, height, rgba: [...context.getImageData(0, 0, width, height).data] }
  }, png.toString('base64'))
}

test('Scaler preserves every nearest-neighbor block and transparent pixel at 16×', async ({ page }) => {
  await uploadSprite(page, 'pixel-art-scaler')
  await page.getByRole('button', { name: '16×', exact: true }).click()
  await expect(page.getByText('32 × 32 px').first()).toBeVisible()
  const output = await readPng(page, () => page.keyboard.press('s'), 'sprite-16x.png')
  expect([output.width, output.height]).toEqual([32, 32])
  const expected = Array.from({ length: 32 * 32 }, (_, i) => {
    const col = Math.floor((i % 32) / 16)
    const row = Math.floor(i / (32 * 16))
    return pixels[row * 2 + col]
  })
  expect(output.rgba).toEqual(expected.flat())
})

test('Tile tester repeats a 5×5 grid and keeps preview guides out of the PNG', async ({ page }) => {
  await uploadSprite(page, 'tile-tester')
  await expect(page.getByText('6 × 6 px', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: '5 × 5', exact: true }).click()
  await page.keyboard.press('g')
  await expect(page.getByRole('checkbox', { name: 'Show seam guides' })).toBeChecked()
  const output = await readPng(page, () => page.getByRole('button', { name: 'Download PNG' }).click(), 'sprite-5x5.png')
  expect([output.width, output.height]).toEqual([10, 10])
  const expected = Array.from({ length: 100 }, (_, i) => pixels[(Math.floor(i / 10) % 2) * 2 + i % 2])
  expect(output.rgba).toEqual(expected.flat())
})

test('Palette skips transparent pixels, converts HEX to RGB, and computes contrast', async ({ page }) => {
  await uploadSprite(page, 'color-palette')
  const swatches = page.getByRole('button', { name: /^Copy (#|rgb)/ })
  await expect(swatches).toHaveText(['#FF0000', '#00FF00', '#0000FF'])
  await page.getByRole('button', { name: 'RGB', exact: true }).click()
  await expect(swatches).toHaveText(['rgb(255, 0, 0)', 'rgb(0, 255, 0)', 'rgb(0, 0, 255)'])
  const text = page.getByRole('combobox', { name: 'Text', exact: true })
  const background = page.getByRole('combobox', { name: 'Background' })
  await text.selectOption('#000000')
  await background.selectOption('#FFFFFF')
  await expect(page.getByText('21.00:1', { exact: true })).toBeVisible()
  await expect(page.getByText('AAA', { exact: true })).toBeVisible()
  await background.selectOption('#000000')
  await expect(page.getByText('1.00:1', { exact: true })).toBeVisible()
  await expect(page.getByText('Fail', { exact: true })).toBeVisible()
})
