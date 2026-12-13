import { useEffect, useMemo, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import NumberField from '../NumberField.jsx'
import { Workbench, canvasBlob, download } from '../Workbench.jsx'
import { useHistory } from '../useHistory.js'
import { sunset } from './imageDemos.js'
import { ImagePreview, dimensions, useImageKeys } from './imageTools.jsx'
import { Comparison, openRaster } from './MediaFields.jsx'

const formats = { png: 'PNG', jpeg: 'JPEG', webp: 'WebP', avif: 'AVIF' }

function useEncodedImage(source, settings) {
  const [result, setResult] = useState(null)
  const { width, height, format, quality } = settings
  const oversized = width * height > 16777216
  useEffect(() => {
    if (oversized) return
    let cancelled = false
    let worker, timeout
    const done = next => {
      clearTimeout(timeout)
      worker?.terminate()
      if (!cancelled) setResult({ source, settings, ...next })
    }
    async function complete(blob) {
      if (cancelled) return
      if (!blob || blob.type !== 'image/' + format) return done({ error: 'encode' })
      try {
        const preview = await openRaster(blob)
        done({ preview, blob })
      } catch {
        done({ blob, error: 'preview' })
      }
    }
    const timer = setTimeout(async () => {
      const canvas = document.createElement('canvas')
      try {
        canvas.width = width
        canvas.height = height
        const context = canvas.getContext('2d')
        context.imageSmoothingEnabled = false
        if (format === 'jpeg') {
          context.fillStyle = '#fff'
          context.fillRect(0, 0, width, height)
        }
        context.drawImage(source, 0, 0, width, height)
        if (format !== 'avif') {
          const native = await new Promise(resolve => canvas.toBlob(resolve, 'image/' + format, quality / 100))
          if (cancelled) return
          if (format !== 'webp' || native?.type === 'image/webp') return complete(native)
        }
        // Some mobile browsers silently return PNG for a WebP request.
        if (format === 'avif' || format === 'webp') {
          const pixels = context.getImageData(0, 0, width, height).data.buffer
          worker = new Worker(new URL('./imageEncoder.worker.js', import.meta.url), { type: 'module' })
          worker.onmessage = e => complete(e.data)
          worker.onerror = () => done({ error: 'encode' })
          timeout = setTimeout(() => done({ error: 'encode' }), 90000)
          worker.postMessage({ pixels, width, height, quality, format }, [pixels])
        }
      } catch {
        done({ error: 'encode' })
      } finally {
        canvas.width = canvas.height = 0
      }
    }, 180)
    return () => {
      cancelled = true
      clearTimeout(timer)
      clearTimeout(timeout)
      worker?.terminate()
    }
  }, [source, settings, width, height, format, quality, oversized])
  if (oversized) return { error: 'size' }
  return result?.source === source && result.settings === settings ? result : {}
}

function fit(source) {
  const ratio = Math.min(1, 8192 / Math.max(source.width, source.height), Math.sqrt(16777216 / (source.width * source.height)))
  return { width: Math.max(1, Math.floor(source.width * ratio)), height: Math.max(1, Math.floor(source.height * ratio)) }
}

export default function Converter({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const sample = useMemo(() => ({ source: sunset(), sample: true, name: 'sample' }), [])
  const [input, setInput] = useState(sample)
  const [sampleSize, setSampleSize] = useState(null)
  const [original, setOriginal] = useState(false)
  const [status, setStatus] = useState('')
  const request = useRef(0)
  const history = useHistory({ format: 'webp', quality: 82, ...fit(sample.source) })
  const { width, height, format, quality } = history.value
  const { source, name } = input
  const { blob, preview, error } = useEncodedImage(source, history.value)
  const disabled = !blob || Boolean(status)
  const label = t('Image preview', 'Görsel önizleme')
  const errors = {
    format: t('Cannot open this image. Try PNG, JPEG or WebP.', 'Görsel açılamadı. PNG, JPEG veya WebP deneyin.'),
    size: t('Choose an output of at most 16 MP.', 'En fazla 16 MP çıktı seçin.'),
    input: t('Choose an image up to 64 MP.', 'En fazla 64 MP görsel seçin.'),
    encode: t('Cannot encode this format. Try a smaller size or another format.',
      'Bu biçim kodlanamadı. Daha küçük bir boyut veya başka biçim deneyin.'),
    preview: t('Preview unavailable in this browser. The file is ready to download.',
      'Bu tarayıcıda önizleme yok. Dosya indirilmeye hazır.'),
  }
  useEffect(() => {
    canvasBlob(sample.source).then(blob => setSampleSize(blob.size)).catch(() => {})
    return () => { request.current++ }
  }, [sample])

  async function select(file) {
    const id = ++request.current
    setStatus('loading')
    try {
      const next = file ? {
        source: await openRaster(file), name: file.name.replace(/\.[^.]+$/, ''), bytes: file.size,
      } : sample
      if (request.current !== id) return
      if (next.source.width * next.source.height > 67108864) return setStatus('input')
      setStatus('')
      setOriginal(false)
      history.reset(previous => ({ ...previous, ...fit(next.source) }))
      setInput(next)
    } catch {
      if (request.current === id) setStatus('format')
    }
  }

  const save = () => {
    if (!disabled) download(blob, name + '.' + (format === 'jpeg' ? 'jpg' : format))
  }
  useImageKeys({ s: save })
  const shown = original ? source : preview
  const active = original ? source : { width, height }
  return <Workbench lang={lang} title={label} meta={dimensions(active)} className="checker"
    history={history} image={{ ...input, select, error: errors[status] }}
    preview={{ width: active.width, height: active.height }}
    toolbar={<div className="segmented media-switch" role="group" aria-label={t('Compare previews', 'Önizlemeleri karşılaştır')}>
      {[true, false].map(mode => <button key={String(mode)} className={original === mode ? 'active' : ''}
        aria-pressed={original === mode} onClick={() => setOriginal(mode)}>
        {mode ? t('Original', 'Orijinal') : t('Converted', 'Dönüştürülen')}</button>)}
    </div>}
    controls={<>
      <div className="field">
        <div className="label">{t('Output format', 'Çıktı biçimi')}</div>
        <div className="segmented" role="group" aria-label={t('Output format', 'Çıktı biçimi')}>
          {Object.entries(formats).map(([key, title]) => <button key={key} className={key === format ? 'active' : ''}
            aria-pressed={key === format} onClick={() => { setOriginal(false); history.update({ format: key }) }}>{title}</button>)}
        </div>
        {format === 'jpeg' && <p className="muted image-help">{t('Transparent areas become white.', 'Saydam bölgeler beyaz olur.')}</p>}
      </div>
      <div className="field">
        <NumberField lang={lang} label={t('Width', 'Genişlik')} unit="px" value={width}
          max={Math.min(8192, Math.max(1, Math.floor(8192 * source.width / source.height)))}
          onChange={(width, group) => history.update({ width, height: Math.max(1, Math.round(width * source.height / source.width)) }, group)}/>
        <NumberField lang={lang} label={t('Height', 'Yükseklik')} unit="px" value={height}
          max={Math.min(8192, Math.max(1, Math.floor(8192 * source.height / source.width)))}
          onChange={(height, group) => history.update({ height, width: Math.max(1, Math.round(height * source.width / source.height)) }, group)}/>
        <span className="muted image-help">{t('Aspect ratio locked · Source ', 'En boy oranı sabit · Kaynak ')}{dimensions(source)}</span>
      </div>
      {format !== 'png' && <NumberField lang={lang} label={t('Quality', 'Kalite')} unit="%" value={quality}
        max={100} slider onChange={(quality, group) => history.update({ quality }, group)}/>}
      {status === 'loading' && <p className="muted image-help" role="status">{t('Loading image…', 'Görsel yükleniyor…')}</p>}
      <Comparison t={t} original={input.bytes ?? sampleSize} result={blob?.size}/>
      {error && <p role="alert" className="error">{errors[error]}</p>}
      <button className="btn primary" onClick={save} disabled={disabled}>
        <Download size={16}/>{t('Download ' + formats[format], formats[format] + ' indir')}
      </button>
    </>}>
    {view => shown ? <ImagePreview source={shown} label={label} view={view}/> :
      <span role="status" className="media-wait muted">{error ? t('No preview', 'Önizleme yok') : t('Converting…', 'Dönüştürülüyor…')}</span>}
  </Workbench>
}
