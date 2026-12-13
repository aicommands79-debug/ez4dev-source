import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

const button = (page, name) => page.getByRole('button', { name, exact: true })

async function download(page, filename, trigger) {
  const pending = page.waitForEvent('download')
  await trigger()
  const file = await pending
  expect(file.suggestedFilename()).toBe(filename)
  expect(await file.failure()).toBeNull()
  return readFile(await file.path())
}

test('Play the synth, switch presets and save the adjusted sound as 8-bit mono WAV', async ({ page }) => {
  await page.goto('./tool/retro-sfx')
  const duration = page.getByRole('slider', { name: 'Duration' })
  await duration.fill('1500')
  await button(page, 'Play').click()
  await expect(button(page, 'Stop')).toBeVisible()
  await page.keyboard.press('Space')
  await expect(button(page, 'Play')).toBeVisible()

  for (const [index, name] of ['Jump', 'Laser', 'Coin', 'Explosion'].entries()) {
    await page.keyboard.press(String(index + 1))
    await expect(button(page, name)).toHaveAttribute('aria-pressed', 'true')
  }

  await button(page, 'Triangle').click()
  await page.getByRole('slider', { name: 'Pitch' }).fill('440')
  await page.getByRole('slider', { name: 'Volume' }).fill('65')
  await duration.fill('110')
  const wav = await download(page, 'explosion.wav', () => button(page, 'Download WAV').click())
  const samples = 4851 // 110 ms at 44.1 kHz, plus one pad byte in the RIFF chunk
  expect(wav.toString('ascii', 0, 4)).toBe('RIFF')
  expect(wav.readUInt32LE(4)).toBe(wav.length - 8)
  expect(wav.toString('ascii', 8, 16)).toBe('WAVEfmt ')
  expect(wav.readUInt16LE(20)).toBe(1)
  expect(wav.readUInt16LE(22)).toBe(1)
  expect(wav.readUInt32LE(24)).toBe(44100)
  expect(wav.readUInt16LE(34)).toBe(8)
  expect(wav.toString('ascii', 36, 40)).toBe('data')
  expect(wav.readUInt32LE(40)).toBe(samples)
  expect(wav.length).toBe(44 + samples + 1)
  expect(wav.subarray(44, 44 + samples).some(value => value !== 128)).toBe(true)
  await button(page, 'Reset').click()
  await expect(duration).toHaveValue('720')
  await expect(button(page, 'Noise')).toHaveAttribute('aria-pressed', 'true')
})

test('Format and minify JSON without rounding integers or changing escaped text', async ({ page }) => {
  await page.goto('./tool/json-base64')
  const input = page.getByRole('textbox', { name: 'Input' })
  const output = page.getByLabel('Output text')
  const compact = '{"id":9007199254740993,"values":[true,"a : b, \\"quote\\""]}'
  await input.fill(compact)
  await button(page, 'Tab').click()
  const pretty = '{\n\t"id": 9007199254740993,\n\t"values": [\n\t\ttrue,\n\t\t"a : b, \\"quote\\""\n\t]\n}'
  expect(await output.textContent()).toBe(pretty)
  await button(page, 'Use output as input').click()
  await expect(input).toHaveValue(pretty)
  expect(await output.textContent()).toBe(compact)
  const json = await download(page, 'minify.json', () => page.keyboard.press('Control+s'))
  expect(json.toString()).toBe(compact)
  await input.fill('{"bad":}')
  await expect(page.getByRole('alert')).toContainText('Invalid JSON')
  await expect(button(page, 'Download')).toBeDisabled()
  await expect(button(page, 'Copy output')).toBeDisabled()
})

test('Round-trip UTF-8 through Base64, save text and report malformed data', async ({ page }) => {
  await page.goto('./tool/json-base64')
  const input = page.getByRole('textbox', { name: 'Input' })
  const output = page.getByLabel('Output text')
  const text = 'Türkçe 🎨\n雪'
  await button(page, 'Encode').click()
  await input.fill(text)
  expect(await output.textContent()).toBe(Buffer.from(text).toString('base64'))
  await button(page, 'Use output as input').click()
  await expect(button(page, 'Decode')).toHaveAttribute('aria-pressed', 'true')
  expect(await output.textContent()).toBe(text)
  const saved = await download(page, 'decode.txt', () => button(page, 'Download').click())
  expect(saved.toString()).toBe(text)
  await input.fill('?!*')
  await expect(page.getByRole('alert')).toContainText('Invalid Base64')
  await input.fill('/w==')
  await expect(page.getByRole('alert')).toContainText('UTF-8')
  await button(page, 'Clear').click()
  await expect(input).toHaveValue('')
  await expect(page.getByRole('alert')).toHaveCount(0)
})
