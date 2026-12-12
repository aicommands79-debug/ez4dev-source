import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { canvasBlob, download } from '../Workbench.jsx'
import './imageTools.css'

export function useImageKeys(actions) {
  useEffect(() => {
    function keydown(event) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
      if (event.target.closest('input:not([type=range],[type=checkbox]), select, textarea, [contenteditable]')) return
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

function draw(context, source, columns, rows, width, height, guides = false) {
  context.imageSmoothingEnabled = false
  // Align adjacent edges to the same pixel, even at fractional display zoom.
  for (let row = 0; row < rows; row++) {
    const y = Math.round(row * height / rows)
    const h = Math.round((row + 1) * height / rows) - y
    for (let col = 0; col < columns; col++) {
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
export function ImagePreview({ source, columns = 1, rows = 1, scale = 1, fit = true, guides, label }) {
  const scroll = useRef(null)
  const canvas = useRef(null)

  useLayoutEffect(() => {
    if (!source) return
    const frame = scroll.current
    const surface = canvas.current
    const stage = surface.parentElement
    let width, height

    function render() {
      surface.width = Math.min(frame.clientWidth, width)
      surface.height = Math.min(frame.clientHeight, height)
      const context = surface.getContext('2d')
      context.translate(-Math.round(frame.scrollLeft), -Math.round(frame.scrollTop))
      draw(context, source, columns, rows, width, height, guides)
    }

    function resize() {
      const w = source.width * columns * scale
      const h = source.height * rows * scale
      const zoom = fit ? Math.min(frame.clientWidth / w, frame.clientHeight / h) : 1
      width = Math.max(1, Math.floor(w * zoom))
      height = Math.max(1, Math.floor(h * zoom))
      stage.style.width = width + 'px'
      stage.style.height = height + 'px'
      render()
    }

    const observer = new ResizeObserver(resize)
    observer.observe(frame)
    frame.addEventListener('scroll', render)
    resize()
    return () => {
      observer.disconnect()
      frame.removeEventListener('scroll', render)
    }
  }, [source, columns, rows, scale, fit, guides])

  useLayoutEffect(() => {
    const frame = scroll.current
    frame.scrollLeft = (frame.scrollWidth - frame.clientWidth) / 2
    frame.scrollTop = (frame.scrollHeight - frame.clientHeight) / 2
  }, [source, columns, rows, scale, fit])

  return (
    <div ref={scroll} className="image-scroll">
      <div className="image-stage">
        <canvas ref={canvas} role="img" aria-label={label} />
      </div>
    </div>
  )
}

export function PreviewSize({ fit, setFit, t }) {
  return (
    <div className="segmented" role="group" aria-label={t('Preview size', 'Önizleme boyutu')}>
      <button aria-pressed={fit} className={fit ? 'active' : ''} onClick={() => setFit(true)}>
        {t('Fit', 'Sığdır')}
      </button>
      <button aria-pressed={!fit} className={!fit ? 'active' : ''} onClick={() => setFit(false)}>
        100%
      </button>
    </div>
  )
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
      if (!blob) throw new Error('PNG encoding failed')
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
