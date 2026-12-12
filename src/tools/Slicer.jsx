import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Download, Pause, Play, StepBack, StepForward } from 'lucide-react'
import { Workbench, useImage, download, canvasBlob } from '../Workbench.jsx'
import { drawFrame, frameAt, measure, exportSheet } from './slicerFrames.js'
import { makeDemoSheet } from './slicerDemo.js'
import './slicer.css'

function Sheet({ source, layout, index, select, t }) {
  const canvas = useRef(null)
  const width = source.naturalWidth || source.width
  const height = source.naturalHeight || source.height
  useLayoutEffect(() => {
    const ctx = canvas.current.getContext('2d')
    ctx.imageSmoothingEnabled = false
    ctx.clearRect(0, 0, width, height)
    ctx.drawImage(source, 0, 0)
  }, [source, width, height])

  const lines = useMemo(() => {
    if (layout.error) return ''
    const { w, h, dx, dy, margin, cols, rows } = layout
    const endX = margin + (cols - 1) * dx + w
    const endY = margin + (rows - 1) * dy + h
    const paths = []
    for (let x = margin; x < endX; x += dx) {
      paths.push(`M${x} ${margin}V${endY}`)
      if (dx !== w) paths.push(`M${x + w} ${margin}V${endY}`)
    }
    for (let y = margin; y < endY; y += dy) {
      paths.push(`M${margin} ${y}H${endX}`)
      if (dy !== h) paths.push(`M${margin} ${y + h}H${endX}`)
    }
    paths.push(`M${endX} ${margin}V${endY}H${margin}`)
    return paths.join('')
  }, [layout])

  function chooseFrame(event) {
    if (layout.error) return
    const { left, top, width: boxW, height: boxH } = event.currentTarget.getBoundingClientRect()
    const { margin, cols, rows, dx, dy, w, h } = layout
    const x = (event.clientX - left) / boxW * width - margin
    const y = (event.clientY - top) / boxH * height - margin
    const col = Math.floor(x / dx)
    const row = Math.floor(y / dy)
    if (x >= 0 && y >= 0 && col < cols && row < rows && x % dx < w && y % dy < h) {
      select(row * cols + col)
    }
  }

  return (
    <div className="slicer-fit">
      <div className="slicer-sheet" style={{ width: `min(100cqw, ${100 * width / height}cqh)` }}>
        <canvas ref={canvas} width={width} height={height}
          aria-label={t('Sprite sheet', 'Sprite sayfası')} />
        {!layout.error && (
          <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true"
            onClick={chooseFrame} shapeRendering="crispEdges">
            <path d={lines} fill="none" stroke="var(--muted)" opacity=".68" vectorEffect="non-scaling-stroke"/>
            <rect {...frameAt(layout, index)} width={layout.w} height={layout.h}
              fill="var(--brand)" fillOpacity=".07" stroke="var(--brand)" strokeWidth="2"
              vectorEffect="non-scaling-stroke"/>
          </svg>
        )}
      </div>
    </div>
  )
}

function Playback({ source, layout, index, playing, toggle, step, save, busy, t }) {
  const canvas = useRef(null)
  const { w = 1, h = 1, count = 0 } = layout
  const ratio = Math.min(1, 512 / Math.max(w, h))

  useLayoutEffect(() => {
    if (count) drawFrame(canvas.current.getContext('2d'), source, layout, index)
  }, [source, layout, index, count])

  const handleKey = useEffectEvent(event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
        event.target.closest?.('input, textarea, select, [contenteditable], [role="menu"]')) return
    if (event.code === 'Space' && !event.target.closest?.('button, a, summary')) {
      event.preventDefault()
      if (!event.repeat) toggle()
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      step(event.key === 'ArrowRight' ? 1 : -1)
    }
  })
  useEffect(() => {
    if (count < 2) return
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [count])

  const action = playing ? t('Pause', 'Duraklat') : t('Play', 'Oynat')
  const digits = Math.max(2, String(count).length)
  return (
    <div className="slicer-preview">
      <div className="slicer-frame checker">
        {count > 0 && <canvas ref={canvas} width={Math.max(1, Math.round(w * ratio))}
          height={Math.max(1, Math.round(h * ratio))} aria-label={t('Frame preview', 'Kare önizlemesi')}/>}
      </div>
      <div className="slicer-transport">
        <div className="micro muted">
          {t('Frame', 'Kare')} {String(count ? index + 1 : 0).padStart(digits, '0')} / {String(count).padStart(digits, '0')}
        </div>
        <div className="flex gap-1.5">
          <button className="btn icon-only" disabled={count < 2} onClick={() => step(-1)}
            aria-label={t('Previous frame', 'Önceki kare')}><StepBack size={16}/></button>
          <button className="btn primary icon-only" disabled={count < 2} onClick={toggle} aria-label={action}>
            {playing ? <Pause fill="currentColor" size={16}/> : <Play fill="currentColor" size={16}/>}
          </button>
          <button className="btn icon-only" disabled={count < 2} onClick={() => step(1)}
            aria-label={t('Next frame', 'Sonraki kare')}><StepForward size={16}/></button>
        </div>
      </div>
      <button className="btn slicer-save" title={t('Download current frame', 'Geçerli kareyi indir')}
        aria-label={t('Download current frame as PNG', 'Geçerli kareyi PNG olarak indir')}
        disabled={busy || !count} onClick={save}><Download size={15}/> PNG</button>
    </div>
  )
}

function initialSettings(source, sample) {
  const width = source?.naturalWidth || source?.width
  const height = source?.naturalHeight || source?.height
  // Single strips of square frames are common. Keep other uploads whole until configured.
  const x = sample ? 4 : width % height === 0 && width / height <= 64 ? width / height : 1
  const y = sample ? 2 : height % width === 0 && height / width <= 64 ? height / width : 1
  return { mode: 'grid', x, y, margin: 0, gap: 0 }
}

export default function Slicer({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const [demo] = useState(makeDemoSheet)
  const image = useImage(demo, lang)
  const { source, name } = image
  const [settings, setSettings] = useState(() => initialSettings(source, source === demo))
  const [fps, setFps] = useState(8)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [progress, setProgress] = useState(null)
  const [failed, setFailed] = useState(false)
  const job = useRef(null)

  useLayoutEffect(() => {
    setSettings(initialSettings(source, source === demo))
    setIndex(0)
    setProgress(null)
    setFailed(false)
    return () => job.current?.abort()
  }, [source, demo])

  const layout = useMemo(() => source && measure(source, settings), [source, settings])
  const count = layout?.count || 0
  const current = index < count ? index : 0
  const valid = count > 0
  const busy = progress !== null

  useEffect(() => {
    if (!playing || count < 2) return
    const timer = setInterval(() => setIndex(i => (i + 1) % count), 1000 / fps)
    return () => clearInterval(timer)
  }, [playing, fps, count])

  function select(i) {
    setPlaying(false)
    setIndex(i)
  }

  function update(patch) {
    setSettings({ ...settings, ...patch })
    if (!patch.mode || !valid) setIndex(0)
    setFailed(false)
  }

  function setMode(mode) {
    if (mode === settings.mode) return
    const size = mode === 'size'
    update({ mode, x: (size ? layout?.w : layout?.cols) || 1, y: (size ? layout?.h : layout?.rows) || 1 })
  }

  function numberField(key, label, min = 0) {
    return (
      <label className="field">
        <span className="label">{label}</span>
        <input type="number" min={min} max={65535} disabled={busy} value={settings[key]}
          onChange={e => {
            const { value } = e.target
            update({ [key]: value === '' ? '' : Math.min(65535, Math.max(min, Math.trunc(Number(value)))) })
          }}
          onBlur={() => settings[key] === '' && update({ [key]: min })}/>
      </label>
    )
  }

  async function save(type) {
    if (!valid || (job.current && !job.current.signal.aborted)) return
    const controller = new AbortController()
    job.current = controller
    const { signal } = controller
    setProgress(0)
    setFailed(false)
    try {
      if (type === 'png') {
        select(current)
        const canvas = document.createElement('canvas')
        canvas.width = layout.w
        canvas.height = layout.h
        drawFrame(canvas.getContext('2d'), source, layout, current)
        const blob = await canvasBlob(canvas)
        if (!signal.aborted) download(blob, `${name}-${current + 1}.png`)
      } else {
        const blob = await exportSheet(type, source, layout, fps, signal, setProgress)
        if (!signal.aborted) download(blob, `${name}.${type}`)
      }
    } catch {
      if (!signal.aborted) setFailed(true)
    } finally {
      if (!signal.aborted) {
        job.current = null
        setProgress(null)
      }
    }
  }

  const size = settings.mode === 'size'
  const controls = (
    <>
      <div className="segmented">
        <button className={!size ? 'active' : ''} disabled={busy} aria-pressed={!size} onClick={() => setMode('grid')}>
          {t('Grid', 'Izgara')}
        </button>
        <button className={size ? 'active' : ''} disabled={busy} aria-pressed={size} onClick={() => setMode('size')}>
          {t('Frame size', 'Kare boyutu')}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {numberField('x', size ? t('Width (px)', 'Genişlik (px)') : t('Columns', 'Sütun'), 1)}
        {numberField('y', size ? t('Height (px)', 'Yükseklik (px)') : t('Rows', 'Satır'), 1)}
        {numberField('margin', t('Margin (px)', 'Kenar (px)'))}
        {numberField('gap', t('Spacing (px)', 'Aralık (px)'))}
      </div>
      {layout?.error && <p className="error" role="alert">
        {layout.error === 'fit' ? t('No complete frames fit. Check your dimensions.', 'Tam kare sığmıyor. Boyutları kontrol edin.')
          : t('Use a maximum of 4,096 frames.', 'En fazla 4.096 kare kullanın.')}
      </p>}
      {layout?.trimmed && <p className="muted text-xs">
        {t('Only complete frames are exported. Extra edge pixels are ignored.', 'Yalnızca tam kareler alınır. Kenardaki fazla pikseller atlanır.')}
      </p>}
      <label className="field">
        <span className="flex items-center justify-between">
          <span className="label">{t('Playback speed', 'Oynatma hızı')}</span>
          <span className="micro">{fps} FPS</span>
        </span>
        <input type="range" min="1" max="30" disabled={busy} value={fps} onChange={e => setFps(Number(e.target.value))}/>
      </label>
      <div className="slicer-export grid grid-cols-2 gap-2">
        <button className="btn primary" disabled={!valid || busy} onClick={() => save('zip')}>
          <Download size={16}/> {t('Download ZIP', 'ZIP indir')}
        </button>
        <button className="btn" disabled={!valid || busy} onClick={() => save('gif')}>
          <Download size={16}/> {t('Export GIF', 'GIF indir')}
        </button>
      </div>
      {busy && <div className="micro muted" role="status">{t('Exporting', 'Dışa aktarılıyor')} {progress} / {count}</div>}
      {failed && <p role="alert" className="error">{t('Export failed. Try a smaller sheet.', 'İşlem başarısız. Daha küçük bir görsel deneyin.')}</p>}
    </>
  )

  return (
    <Workbench lang={lang} image={image} className="checker"
      title={t('Sprite sheet', 'Sprite sayfası')}
      meta={valid ? `${layout.w} × ${layout.h} px · ${count} ${t(count === 1 ? 'frame' : 'frames', 'kare')}` : ''}
      controls={controls}
      toolbar={source && <Playback source={source} layout={layout} index={current} busy={busy}
        playing={playing && count > 1} toggle={() => setPlaying(on => !on)} step={dir => select((current + dir + count) % count)}
        save={() => save('png')} t={t}/>}>
      {source && <Sheet source={source} layout={layout} index={current} select={select} t={t}/>}
    </Workbench>
  )
}
