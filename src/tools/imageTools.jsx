import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { canvasBlob, download } from '../Workbench.jsx'
import './imageTools.css'

export function useImageKeys(actions) {
  useEffect(() => {
    function keydown(event) {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
      if (!event.target.closest?.('.workbench') || event.target.closest('input, select, textarea, [contenteditable]')) return
      const key = event.key.toLowerCase()
      if (Object.hasOwn(actions, key)) {
        event.preventDefault()
        actions[key]()
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [actions])
}

export function dimensions(source, multiplier = 1) {
  if (!source) return ''
  return source.width * multiplier + ' × ' + source.height * multiplier + ' px'
}

function draw(context, source, columns, rows, width, height, guides = false, view) {
  context.imageSmoothingEnabled = false
  const left = view ? Math.max(0, Math.floor(view.left * columns / width) - 1) : 0
  const top = view ? Math.max(0, Math.floor(view.top * rows / height) - 1) : 0
  const right = view ? Math.min(columns, Math.ceil((view.left + view.width) * columns / width) + 1) : columns
  const bottom = view ? Math.min(rows, Math.ceil((view.top + view.height) * rows / height) + 1) : rows
  // Align adjacent edges to the same pixel, even at fractional display zoom.
  for (let row = top; row < bottom; row++) {
    const y = Math.round(row * height / rows)
    const h = Math.round((row + 1) * height / rows) - y
    for (let col = left; col < right; col++) {
      const x = Math.round(col * width / columns)
      const w = Math.round((col + 1) * width / columns) - x
      if (w && h) context.drawImage(source, x, y, w, h)
    }
  }
  if (guides) {
    context.beginPath()
    for (let i = 1; i < columns; i++) {
      const x = Math.round(i * width / columns) + 0.5
      context.moveTo(x, 0)
      context.lineTo(x, height)
    }
    for (let i = 1; i < rows; i++) {
      const y = Math.round(i * height / rows) + 0.5
      context.moveTo(0, y)
      context.lineTo(width, y)
    }
    context.strokeStyle = '#0f1115'
    context.stroke()
    context.strokeStyle = '#ffffff'
    context.setLineDash([4, 4])
    context.stroke()
  }
}

// Render only the visible rectangle. A full-size bitmap is needed only during export.
export function ImagePreview({ source, columns = 1, rows = 1, guides, label, view }) {
  const canvas = useRef(null)
  const { left, top, width, height, stageWidth, stageHeight } = view
  const visibleWidth = Math.max(1, Math.min(width, stageWidth))
  const visibleHeight = Math.max(1, Math.min(height, stageHeight))

  useLayoutEffect(() => {
    const context = canvas.current.getContext('2d')
    if (!context || !source) return
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.clearRect(0, 0, visibleWidth, visibleHeight)
    context.setLineDash([])
    context.translate(-Math.round(left), -Math.round(top))
    draw(context, source, columns, rows, stageWidth, stageHeight, guides, {
      left, top, width: visibleWidth, height: visibleHeight,
    })
  }, [source, columns, rows, guides, left, top, stageWidth, stageHeight, visibleWidth, visibleHeight])

  return <canvas ref={canvas} role="img" aria-label={label} width={visibleWidth} height={visibleHeight} />
}

export function PngOutput({ image, columns = 1, rows = 1, scale = 1, suffix, t }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const { source } = image
  const width = (source?.width || 0) * columns * scale
  const height = (source?.height || 0) * rows * scale
  const oversized = Math.max(width, height) > 16384 || width * height > 32000000
  const disabled = !source || oversized || busy
  useEffect(() => setError(false), [source, columns, rows, scale])

  async function exportImage() {
    if (disabled) return
    setBusy(true)
    setError(false)
    const output = document.createElement('canvas')
    try {
      output.width = width
      output.height = height
      draw(output.getContext('2d'), source, columns, rows, width, height)
      const blob = await canvasBlob(output)
      download(blob, image.name + '-' + suffix + '.png')
    } catch {
      setError(true)
    } finally {
      output.width = output.height = 0
      setBusy(false)
    }
  }
  useImageKeys({ s: exportImage })

  return (
    <div className="field">
      <div className="image-line">
        <span className="label">{t('Output size', 'Çıktı boyutu')}</span>
        <span className="image-size">{width + ' × ' + height + ' px'}</span>
      </div>
      {oversized && (
        <p role="alert" className="error">
          {t('Reduce the output to 32 MP or less, with each side at most 16,384 px.',
             'Çıktıyı en fazla 32 MP ve her kenarı en fazla 16.384 piksel olacak şekilde küçültün.')}
        </p>
      )}
      {error && (
        <p role="alert" className="error">
          {t('PNG export failed. Try a smaller image.', 'PNG oluşturulamadı. Daha küçük bir görsel deneyin.')}
        </p>
      )}
      <button className="btn primary" disabled={disabled} onClick={exportImage}>
        <Download size={16} /> {busy ? t('Exporting…', 'Hazırlanıyor…') : t('Download PNG', 'PNG indir')}
      </button>
    </div>
  )
}
