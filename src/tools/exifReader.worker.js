import { parse } from 'exifr'

self.onmessage = async ({ data: file }) => {
  try {
    // Keep capture times as written by the camera. They may lack a timezone.
    const tags = await parse(file, { reviveValues: false, translateValues: false, ihdr: false, jfif: false })
    const fields = Object.entries(tags || {}).filter(([, value]) =>
      typeof value === 'string' || Number.isFinite(value) ||
      (Array.isArray(value) && value.length <= 64 && value.every(Number.isFinite)))
    self.postMessage(Object.fromEntries(fields))
  } catch {
    self.postMessage(null)
  }
}
