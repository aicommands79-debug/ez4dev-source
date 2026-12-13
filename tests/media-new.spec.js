import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

const button = (page, name) => page.getByRole('button', { name, exact: true })
async function download(page, label) {
  const next = page.waitForEvent('download')
  await button(page, label).click()
  return readFile(await (await next).path())
}

async function raster(page, mimeType = 'image/png') {
  const body = await page.evaluate(type => {
    const canvas = document.createElement('canvas')
    canvas.width = 12
    canvas.height = 8
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ff5600'
    ctx.fillRect(0, 0, 12, 8)
    return canvas.toDataURL(type).split(',')[1]
  }, mimeType)
  return { name: mimeType === 'image/png' ? 'tile.png' : 'tile.jpg', mimeType, buffer: Buffer.from(body, 'base64') }
}

test('Atlas keeps duplicate file names distinct and exports matching frame coordinates', async ({ page }) => {
  await page.goto('./tool/sprite-atlas')
  const file = await raster(page)
  await page.locator('input[type=file]').setInputFiles([file, file])
  await expect(page.getByText('tile-2.png')).toBeVisible()
  await page.getByRole('spinbutton', { name: 'Padding per side' }).fill('4')
  await page.getByRole('checkbox', { name: 'Power-of-two dimensions' }).check()
  const { frames, meta } = JSON.parse(await download(page, 'Download JSON'))
  expect(Object.keys(frames).sort()).toEqual(['tile-2.png', 'tile.png'])
  expect(meta.padding).toBe(4)
  const png = await download(page, 'Download PNG')
  expect(png.readUInt32BE(16)).toBe(meta.size.w)
  expect(png.readUInt32BE(20)).toBe(meta.size.h)
  for (const dimension of Object.values(meta.size)) expect(Number.isInteger(Math.log2(dimension))).toBeTruthy()
  for (const { frame } of Object.values(frames)) {
    expect([frame.w, frame.h]).toEqual([12, 8])
    expect(frame.x).toBeGreaterThanOrEqual(4)
    expect(frame.y).toBeGreaterThanOrEqual(4)
  }
})

test('Converter preserves the aspect ratio and writes real PNG, JPEG and AVIF', async ({ page }) => {
  await page.goto('./tool/image-converter')
  await page.locator('input[type=file]').setInputFiles(await raster(page))
  await expect(page.getByRole('spinbutton', { name: 'Width' })).toHaveValue('12')
  await page.getByRole('spinbutton', { name: 'Width' }).fill('48')
  await expect(page.getByRole('spinbutton', { name: 'Height' })).toHaveValue('32')
  await button(page, 'PNG').click()
  const png = await download(page, 'Download PNG')
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([48, 32])
  await button(page, 'JPEG').click()
  const jpeg = await download(page, 'Download JPEG')
  expect(jpeg.readUInt16BE(0)).toBe(0xffd8)
  await button(page, 'AVIF').click()
  await expect(button(page, 'Download AVIF')).toBeEnabled({ timeout: 12000 })
  const avif = await download(page, 'Download AVIF')
  expect(avif.toString('ascii', 4, 12)).toBe('ftypavif')
})

test('Converter uses WASM if the browser silently returns PNG instead of WebP', async ({ page }) => {
  await page.addInitScript(() => {
    const native = HTMLCanvasElement.prototype.toBlob
    HTMLCanvasElement.prototype.toBlob = function (done, type, quality) {
      native.call(this, done, type === 'image/webp' ? 'image/png' : type, quality)
    }
  })
  await page.goto('./tool/image-converter')
  await expect(button(page, 'Download WebP')).toBeEnabled({ timeout: 12000 })
  const webp = await download(page, 'Download WebP')
  expect(webp.toString('ascii', 8, 12)).toBe('WEBP')
})

test('SVG optimization isolates markup, blocks remote references and supports undo', async ({ page }) => {
  await page.goto('./tool/svg-optimizer')
  const editor = page.getByRole('textbox', { name: 'SVG source' })
  await editor.fill('<svg viewBox="0 0 24 24" onload="alert(1)"><script>alert(1)</script><rect width="8" height="9" fill="red"/></svg>')
  await expect(button(page, 'Download SVG')).toBeEnabled({ timeout: 10000 })
  const svg = (await download(page, 'Download SVG')).toString()
  expect(svg).toContain('viewBox')
  expect(svg).not.toMatch(/script|alert|onload/)
  await editor.fill('<svg><image href="https://example.invalid/resource.png"/></svg>')
  await expect(page.getByRole('alert')).toContainText('Invalid SVG')
  await expect(button(page, 'Download SVG')).toBeDisabled()
  await button(page, 'Undo').click()
  await expect(button(page, 'Download SVG')).toBeEnabled()
})

// A little-endian TIFF block containing orientation 6 and two GPS coordinates.
function addExif(jpeg) {
  const tiff = Buffer.alloc(140)
  tiff.write('II')
  tiff.writeUInt16LE(42, 2)
  tiff.writeUInt32LE(8, 4)
  function entry(offset, tag, type, count, value) {
    tiff.writeUInt16LE(tag, offset)
    tiff.writeUInt16LE(type, offset + 2)
    tiff.writeUInt32LE(count, offset + 4)
    tiff.writeUInt32LE(value, offset + 8)
  }
  tiff.writeUInt16LE(2, 8)
  entry(10, 274, 3, 1, 6)
  entry(22, 34853, 4, 1, 38)
  tiff.writeUInt16LE(4, 38)
  entry(40, 1, 2, 2, 78)
  entry(52, 2, 5, 3, 92)
  entry(64, 3, 2, 2, 69)
  entry(76, 4, 5, 3, 116)
  ;[41, 15, 0, 29, 30, 0].forEach((value, i) => {
    tiff.writeUInt32LE(value, 92 + i * 8)
    tiff.writeUInt32LE(1, 96 + i * 8)
  })
  const header = Buffer.from([0xff, 0xe1, 0, tiff.length + 8, 69, 120, 105, 102, 0, 0])
  return Buffer.concat([jpeg.subarray(0, 2), header, tiff, jpeg.subarray(2)])
}

test('EXIF parses a JPEG, excludes GPS on request and reports files without EXIF', async ({ page }) => {
  await page.goto('./tool/exif-reader')
  const file = await raster(page, 'image/jpeg')
  const picker = page.locator('input[type=file]')
  await picker.setInputFiles({ ...file, buffer: addExif(file.buffer) })
  await expect(page.getByText('41.25', { exact: true })).toBeVisible()
  await expect(page.getByText('29.5', { exact: true })).toBeVisible()
  await page.getByRole('checkbox', { name: 'Include GPS fields' }).uncheck()
  const result = JSON.parse(await download(page, 'Download JSON'))
  expect(result).toMatchObject({ Orientation: 6 })
  expect(Object.keys(result).some(name => /gps|latitude|longitude/i.test(name))).toBe(false)
  await picker.setInputFiles(file)
  await expect(page.getByText('No EXIF data found.')).toBeVisible()
})
