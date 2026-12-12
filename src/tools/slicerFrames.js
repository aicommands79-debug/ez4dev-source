import { canvasBlob } from '../Workbench.jsx'

export function measure(source, settings) {
  const width = source.naturalWidth || source.width
  const height = source.naturalHeight || source.height
  const margin = Number(settings.margin)
  const gap = Number(settings.gap)
  const grid = settings.mode === 'grid'
  const [x, y] = [Number(settings.x), Number(settings.y)]
  if (!x || !y) return { error: 'fit' }
  const innerW = width - margin * 2
  const innerH = height - margin * 2
  const cols = grid ? x : Math.floor((innerW + gap) / (x + gap))
  const rows = grid ? y : Math.floor((innerH + gap) / (y + gap))
  const w = grid ? Math.floor((innerW + gap) / cols) - gap : x
  const h = grid ? Math.floor((innerH + gap) / rows) - gap : y
  if (Math.min(w, h, cols, rows) < 1) return { error: 'fit' }
  const count = rows * cols
  if (count > 4096) return { error: 'count' }
  const dx = w + gap
  const dy = h + gap
  const trimmed = innerW !== cols * dx - gap || innerH !== rows * dy - gap
  return { width, height, w, h, dx, dy, margin, rows, cols, count, trimmed }
}

export function frameAt({ cols, dx, dy, margin }, index) {
  return { x: margin + (index % cols) * dx, y: margin + Math.floor(index / cols) * dy }
}

export function drawFrame(ctx, source, layout, index) {
  const { w, h } = layout
  const { x, y } = frameAt(layout, index)
  const { width, height } = ctx.canvas
  ctx.imageSmoothingEnabled = false
  ctx.clearRect(0, 0, width, height)
  ctx.drawImage(source, x, y, w, h, 0, 0, width, height)
}

// Keep exact RGB values for pixel art, reserving index zero for transparent pixels.
// Only quantize frames that exceed GIF's color limit.
function indexPixels(data, { quantize, applyPalette }) {
  const palette = [[0, 0, 0]]
  const indices = new Uint8Array(data.length / 4)
  const colors = new Map()
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue
    const key = (data[i] << 16) | (data[i+1] << 8) | data[i+2]
    if (!colors.has(key)) {
      if (palette.length === 256) {
        const reduced = quantize(data, 255)
        const pixels = applyPalette(data, reduced)
        for (let j = 0; j < pixels.length; j++) {
          pixels[j] = data[j * 4 + 3] < 128 ? 0 : pixels[j] + 1
        }
        return { palette: [[0, 0, 0], ...reduced], indices: pixels }
      }
      colors.set(key, palette.length)
      palette.push([data[i], data[i + 1], data[i + 2]])
    }
    indices[i / 4] = colors.get(key)
  }
  return { palette, indices }
}

export async function exportSheet(type, source, layout, fps, signal, onProgress) {
  const { w, h, count } = layout
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: type === 'gif' })
  const gifenc = type === 'gif' && await import('gifenc')
  const gif = gifenc && gifenc.GIFEncoder()
  const zip = type === 'zip' && new (await import('jszip')).default()
  const digits = Math.max(3, String(count).length)
  let lastUpdate = performance.now()
  for (let i = 0; i < count; i++) {
    signal.throwIfAborted()
    drawFrame(ctx, source, layout, i)
    if (zip) {
      zip.file(`frame_${String(i + 1).padStart(digits, '0')}.png`, await canvasBlob(canvas))
    } else {
      const { palette, indices } = indexPixels(ctx.getImageData(0, 0, w, h).data, gifenc)
      // Carry rounding across frames. GIF stores time in hundredths of a second.
      const delay = (Math.round((i + 1) * 100 / fps) - Math.round(i * 100 / fps)) * 10
      gif.writeFrame(indices, w, h, { palette, delay, transparent: true, dispose: 2, repeat: 0 })
    }
    if (performance.now() - lastUpdate > 40) {
      onProgress(i + 1)
      await new Promise(resolve => setTimeout(resolve, 0))
      lastUpdate = performance.now()
    }
  }
  if (zip) return zip.generateAsync({ type: 'blob' })
  gif.finish()
  return new Blob([gif.bytesView()], { type: 'image/gif' })
}
