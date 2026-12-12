function hex([r, g, b]) {
  return '#' + [r, g, b].map(n => n.toString(16).padStart(2, '0')).join('').toUpperCase()
}

function channels(color) {
  return [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16))
}

export function formatColor(color, format) {
  return format === 'RGB' ? 'rgb(' + channels(color).join(', ') + ')' : color
}

// Keep exact colors on limited-palette sprites. For photographs, group similar
// pixels first so a region with subtle variations still gets represented.
export function sampleColors(source) {
  const canvas = document.createElement('canvas')
  const ratio = Math.min(1, 512 / Math.max(source.width, source.height))
  canvas.width = Math.max(1, Math.round(source.width * ratio))
  canvas.height = Math.max(1, Math.round(source.height * ratio))
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.imageSmoothingEnabled = false
  context.drawImage(source, 0, 0, canvas.width, canvas.height)
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data

  function histogram(quantize) {
    const groups = new Map()
    for (let i = 0; i < pixels.length; i += 4) {
      const alpha = pixels[i + 3]
      if (!alpha) continue
      const r = pixels[i]
      const g = pixels[i + 1]
      const b = pixels[i + 2]
      const key = ((r << 16) | (g << 8) | b) & (quantize ? 0xf8f8f8 : 0xffffff)
      const entry = groups.get(key)
      if (entry) entry.weight += alpha
      else groups.set(key, { rgb: [r, g, b], weight: alpha })
      if (!quantize && groups.size > 256) return histogram(true)
    }
    return Array.from(groups.values()).sort((a, b) => b.weight - a.weight)
  }

  const candidates = histogram(false)
  const palette = []
  for (const threshold of [58, 24, 1]) {
    for (const { rgb } of candidates) {
      const distinct = palette.every(([r, g, b]) =>
        (r - rgb[0]) ** 2 + (g - rgb[1]) ** 2 + (b - rgb[2]) ** 2 >= threshold ** 2)
      if (distinct) palette.push(rgb)
      if (palette.length === 32) break
    }
    if (palette.length === 32 || palette.length === candidates.length) break
  }
  return palette.map(hex)
}

export function luminance(color) {
  const [r, g, b] = channels(color).map(n => {
    const c = n / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(foreground, background) {
  const fg = luminance(foreground)
  const bg = luminance(background)
  return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
}
