import { useEffect, useMemo, useRef, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import NumberField from '../NumberField.jsx'
import { Workbench, download } from '../Workbench.jsx'
import { useHistory } from '../useHistory.js'
import { useImageKeys } from './imageTools.jsx'
import { Comparison, MediaPicker } from './MediaFields.jsx'

const example = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 96" width="384" height="288">
  <title>Terminal</title>
  <!-- Example icon -->
  <g transform="translate(0 0)">
    <rect x="12" y="12" width="104" height="72" rx="6" fill="#102347"/>
    <path fill="#3276ef" d="M12 18a6 6 0 0 1 6-6h92a6 6 0 0 1 6 6v10H12z"/>
    <circle cx="22" cy="20" r="2" fill="white"/>
    <circle cx="30" cy="20" r="2" fill="white"/>
    <circle cx="38" cy="20" r="2" fill="white"/>
    <polyline fill="none" stroke="#ffffff" stroke-width="6" points="37 43 51 55 37 67"/>
    <line x1="60" y1="68" x2="87" y2="68" stroke="#40d69a" stroke-width="6"/>
  </g>
</svg>`
const defaults = { source: example, name: '', precision: 3, multipass: true }
const limit = 2 * 1024 * 1024

function useOptimizedSVG(settings, size) {
  const [result, setResult] = useState(null)
  useEffect(() => {
    if (!size || size > limit) return
    let worker, timeout, url, image
    function failed(error) {
      worker?.terminate()
      clearTimeout(timeout)
      setResult({ settings, error })
    }
    const delay = setTimeout(() => {
      worker = new Worker(new URL('./svgOptimizer.worker.js', import.meta.url), { type: 'module' })
      timeout = setTimeout(() => failed('timeout'), 12000)
      worker.onerror = () => failed('format')
      worker.onmessage = ({ data: { data, error } }) => {
        if (error) return failed(error)
        worker.terminate()
        clearTimeout(timeout)
        // SVG is only ever loaded in an isolated image context, never inserted as markup.
        const blob = new Blob([data], { type: 'image/svg+xml' })
        url = URL.createObjectURL(blob)
        image = new Image()
        image.onerror = () => failed('format')
        image.onload = () => setResult({ settings, blob, data, url, width: image.width || 300, height: image.height || 150 })
        image.src = url
      }
      worker.postMessage(settings)
    }, 230)
    return () => {
      clearTimeout(delay)
      clearTimeout(timeout)
      worker?.terminate()
      if (image) image.onload = image.onerror = null
      if (url) URL.revokeObjectURL(url)
    }
  }, [settings, size])
  if (size > limit) return { error: 'size' }
  return size && result?.settings === settings ? result : {}
}

export default function SvgOptimizer({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const history = useHistory(defaults)
  const { source, name, precision, multipass } = history.value
  const request = useRef(0)
  const typing = useRef(null)
  const [fileError, setFileError] = useState(null)
  const [copyState, setCopyState] = useState('')
  const size = useMemo(() => new Blob([source]).size, [source])
  const result = useOptimizedSVG(history.value, size)
  const label = t('SVG preview', 'SVG önizleme')
  const issue = fileError || result.error
  const ready = Boolean(result.blob && !issue)
  const errors = {
    size: t('Use an SVG up to 2 MiB.', 'En fazla 2 MiB boyutunda SVG kullanın.'),
    format: t('Invalid SVG. Check the markup and remove external references or custom entities.',
      'Geçersiz SVG. Kodu kontrol edip harici bağlantıları ve özel XML varlıklarını kaldırın.'),
    timeout: t('Optimization timed out. Try a simpler SVG.', 'Süre doldu. Daha basit bir SVG deneyin.'),
  }

  useEffect(() => { setCopyState('') }, [history.value])
  useEffect(() => {
    if (!copyState) return
    const timer = setTimeout(() => setCopyState(''), 2500)
    return () => clearTimeout(timer)
  }, [copyState])

  function clearError() {
    request.current++
    setFileError(null)
  }

  async function upload(file) {
    const id = ++request.current
    if (file.size > limit) return setFileError('size')
    try {
      const source = await file.text()
      if (id === request.current) {
        setFileError(null)
        history.update({ source, name: file.name })
      }
    } catch {
      if (id === request.current) setFileError('format')
    }
  }

  function save() {
    if (ready) download(result.blob, (name.replace(/\.svg$/i, '') || 'image') + '-optimized.svg')
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(result.data)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
  }
  useImageKeys({ s: save })

  return <Workbench lang={lang} title={label} className="checker" history={history} onHistoryChange={clearError}
    preview={{ width: result.width || 384, height: result.height || 288 }}
    toolbar={<>
      <button className="btn primary" disabled={!ready} onClick={save}><Download size={16}/>{t('Download SVG', 'SVG indir')}</button>
      <button className="btn" disabled={!ready} onClick={copy}><Copy size={16}/>
        <span aria-live="polite">{copyState === 'copied' ? t('Copied', 'Kopyalandı') : t('Copy SVG', 'SVG kopyala')}</span>
      </button>
      {copyState === 'failed' && <p role="alert" className="error">{t('Cannot access the clipboard. Download the SVG instead.', 'Panoya erişilemedi. SVG dosyasını indirin.')}</p>}
    </>}
    controls={<>
      <MediaPicker t={t} label={t('Upload SVG', 'SVG yükle')} accept=".svg,image/svg+xml" select={upload}
        reset={() => { clearError(); history.update(defaults) }}
        caption={name || (source === example ? t('Sample SVG', 'Örnek SVG') : t('SVG code', 'SVG kodu'))}/>
      <label className="field"><span className="label">{t('SVG source', 'SVG kaynak kodu')}</span>
        <textarea rows={5} value={source} spellCheck="false" autoCapitalize="off" autoCorrect="off" data-tool-history
          aria-invalid={Boolean(result.error)} onFocus={() => { typing.current = Symbol() }}
          onChange={e => {
            clearError()
            if (e.nativeEvent.inputType !== 'insertText') typing.current = Symbol()
            history.update({ source: e.target.value }, typing.current)
          }}/>
      </label>
      {issue && <p role="alert" className="error">{errors[issue]}</p>}
      <NumberField lang={lang} label={t('Decimal precision', 'Ondalık basamak')} value={precision}
        min={0} max={8} onChange={(precision, group) => history.update({ precision }, group)}/>
      <label className="label image-guides"><input type="checkbox" checked={multipass}
        onChange={() => history.update({ multipass: !multipass })}/>{t('Multiple passes', 'Birden çok geçiş')}</label>
      <Comparison t={t} original={size} result={result.blob?.size}/>
      <p className="muted image-help">{t('Scripts and foreignObject elements are removed. Check the preview before saving.',
        'Betikler ve foreignObject öğeleri silinir. Kaydetmeden önce önizlemeyi kontrol edin.')}</p>
    </>}>
    {result.url ? <img src={result.url} className="media-svg" draggable={false} alt={label}/> :
      <span className="media-wait muted" role="status">{issue || !size ? t('Enter SVG code', 'SVG kodu girin') : t('Optimizing…', 'Küçültülüyor…')}</span>}
  </Workbench>
}
