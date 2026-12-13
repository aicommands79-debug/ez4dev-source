import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import JSZip from 'jszip'

const button = (page, name) => page.getByRole('button', { name, exact: true })

async function exported(page, action, filename) {
  const pending = page.waitForEvent('download')
  await button(page, action).click()
  const download = await pending
  expect(download.suggestedFilename()).toBe(filename)
  return readFile(await download.path())
}

async function selectFirstFrame(page) {
  await page.locator('.slicer-sheet svg').click({ position: { x: 6, y: 6 } })
  await expect(button(page, 'Play')).toBeVisible()
}

test('slicer previews the selected frame, steps, plays and exports PNG, ZIP and timed GIF', async ({ page }) => {
  await page.goto('./tool/sprite-slicer')
  const indicator = page.locator('.slicer-transport .micro')
  await selectFirstFrame(page)
  await expect(indicator).toHaveText('Frame 01 / 08')
  await page.keyboard.press('Space')
  await expect(button(page, 'Pause')).toBeVisible()
  await expect(indicator).not.toHaveText('Frame 01 / 08')
  await selectFirstFrame(page)
  await expect(indicator).toHaveText('Frame 01 / 08')
  await page.keyboard.press('ArrowLeft')
  await expect(indicator).toHaveText('Frame 08 / 08')
  await button(page, 'Next frame').click()
  await page.keyboard.press('ArrowRight')
  await expect(indicator).toHaveText('Frame 02 / 08')

  await button(page, 'Frame size').click()
  await expect(page.getByLabel('Width (px)')).toHaveValue('32')
  await expect(page.getByLabel('Height (px)')).toHaveValue('32')
  const png = await exported(page, 'Download current frame as PNG', 'sample-2.png')
  expect(png.toString('ascii', 1, 4)).toBe('PNG')
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([32, 32])

  const zip = await JSZip.loadAsync(await exported(page, 'Download ZIP', 'sample.zip'))
  expect(Object.keys(zip.files)).toHaveLength(8)
  expect(await zip.file('frame_002.png').async('nodebuffer')).toEqual(png)

  await page.getByRole('slider').press('End')
  await expect(page.getByRole('slider')).toHaveValue('30')
  const gif = await exported(page, 'Export GIF', 'sample.gif')
  expect(gif.toString('ascii', 0, 6)).toBe('GIF89a')
  expect([gif.readUInt16LE(6), gif.readUInt16LE(8)]).toEqual([32, 32])
  // Every graphic control extension carries one frame delay in hundredths of a second.
  const controls = [...gif.toString('latin1').matchAll(/\x21\xf9\x04[\s\S]{4}\x00\x2c/g)]
  expect(controls).toHaveLength(8)
  expect(controls.reduce((sum, frame) => sum + gif.readUInt16LE(frame.index + 4), 0)).toBe(27)
})

test('slicer respects margins, gutters and transparency, and blocks invalid exports', async ({ page }) => {
  await page.goto('./tool/sprite-slicer')
  const source = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 10
    canvas.height = 5
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = 'red'
    ctx.fillRect(1, 1, 3, 3)
    ctx.fillStyle = 'blue'
    ctx.fillRect(6, 1, 3, 3)
    ctx.clearRect(6, 1, 1, 1)
    return canvas.toDataURL().split(',')[1]
  })
  await page.getByLabel('Choose image').setInputFiles({
    name: 'strip.png', mimeType: 'image/png', buffer: Buffer.from(source, 'base64')
  })
  await expect(button(page, 'Restore sample')).toBeVisible()
  await selectFirstFrame(page)
  await page.getByLabel('Columns').fill('2')
  await page.getByLabel('Rows').fill('1')
  await page.getByLabel('Margin (px)').fill('1')
  await page.getByLabel('Spacing (px)').fill('2')
  await expect(page.locator('.panel-meta')).toHaveText('3 × 3 px · 2 frames')
  await button(page, 'Next frame').click()
  const pixels = await page.getByLabel('Frame preview').evaluate(canvas => {
    const ctx = canvas.getContext('2d')
    return Array.from(ctx.getImageData(0, 0, 2, 1).data)
  })
  expect(pixels).toEqual([0, 0, 0, 0, 0, 0, 255, 255])

  await page.getByLabel('Margin (px)').fill('3')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(button(page, 'Download ZIP')).toBeDisabled()
  await expect(button(page, 'Export GIF')).toBeDisabled()
  await button(page, 'Restore sample').click()
  await expect(page.locator('.panel-meta')).toHaveText('32 × 32 px · 8 frames')
})
