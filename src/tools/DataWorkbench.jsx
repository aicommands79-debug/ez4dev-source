import { useEffect, useId, useRef, useState } from 'react'
import { Check, Copy, Download, RotateCcw, Trash2, Upload } from 'lucide-react'
import { download, Workbench } from '../Workbench.jsx'
import './dataWorkbench.css'

export const localize = lang => (en, tr) => lang === 'tr' ? tr : en
const previewLimit = 131072

export function Choices({ label, options, value, onChange }) {
  return <div className="field">
    <span className="label">{label}</span>
    <div className="segmented data-choices" role="group" aria-label={label}>
      {options.map(([key, name]) =>
        <button type="button" key={key} aria-pressed={key === value} className={key === value ? 'active' : ''}
          onClick={() => onChange(key)}>{name}</button>)}
    </div>
  </div>
}

export function Toggle({ label, checked, onChange }) {
  return <label className="data-toggle label">
    <input type="checkbox" data-tool-history checked={checked} onChange={e => onChange(e.target.checked)} />
    {label}
  </label>
}

export function DataInput({
  lang, history, label, name = 'source', example, accept, rows = 7, placeholder, invalid = false,
}) {
  const t = localize(lang)
  const id = useId()
  const input = useRef(null)
  const file = useRef(null)
  const reading = useRef(null)
  const typing = useRef(null)
  const [failed, setFailed] = useState(false)
  const value = history.value[name]

  function change(text, group) {
    setFailed(false)
    reading.current = null
    history.update({ [name]: text }, group)
  }
  function edit(event) {
    const now = performance.now()
    const type = event.nativeEvent.inputType
    const previous = typing.current
    const group = ['insertText', 'deleteContentBackward', 'deleteContentForward'].includes(type)
      && previous?.type === type && now - previous.time < 700 ? previous.group : Symbol()
    typing.current = { time: now, type, group }
    change(event.target.value, group)
  }
  async function load(event) {
    const selected = event.target.files[0]
    event.target.value = ''
    if (!selected) return
    reading.current = selected
    try {
      if (selected.size > 1024 * 1024) throw new RangeError()
      const text = new TextDecoder('utf-8', { fatal: true }).decode(await selected.arrayBuffer())
      if (reading.current === selected) change(text)
    } catch {
      if (reading.current === selected) setFailed(true)
    }
  }

  const props = {
    id, ref: input, value, onChange: edit, placeholder, 'aria-invalid': invalid, 'data-tool-history': true,
    onBlur: () => { typing.current = null }, spellCheck: false, autoCapitalize: 'off', autoCorrect: 'off',
    autoComplete: 'off',
  }
  const upload = t('Open file', 'Dosya aç') + ' · ' + label
  const clear = t('Clear', 'Temizle') + ' · ' + label
  const restore = t('Load example', 'Örneği yükle') + ' · ' + label
  return <div className={rows ? 'field grow' : 'field'}>
    <div className="data-input-head">
      <label className="label" htmlFor={id}>{label}</label>
      {accept && <>
        <input hidden type="file" ref={file} aria-label={upload} accept={accept} onChange={load} />
        <button type="button" title={upload} aria-label={upload} onClick={() => file.current.click()}><Upload size={16}/></button>
      </>}
      {example !== undefined && <button type="button" title={value ? clear : restore} aria-label={value ? clear : restore}
        onClick={() => {
          change(value ? '' : example)
          input.current?.focus()
        }}>
        {value ? <Trash2 size={16}/> : <RotateCcw size={16}/>}
      </button>}
    </div>
    {rows ? <textarea {...props} rows={rows} className="data-textarea" /> : <input {...props} type="text" />}
    {failed && <p className="error" role="alert">{t('Choose a UTF-8 file up to 1 MiB.', 'En fazla 1 MiB boyutunda bir UTF-8 dosyası seçin.')}</p>}
  </div>
}

export function DataWorkbench({
  lang, title, meta, controls, history, text, filename, mime = 'text/plain', copyLabel, error, busy, children,
}) {
  const t = localize(lang)
  const [status, setStatus] = useState('')
  const valid = text != null && !error && !busy
  useEffect(() => setStatus(''), [text])
  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => setStatus(''), 2400)
    return () => clearTimeout(timer)
  }, [status])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('copied')
    } catch {
      setStatus('error')
    }
  }
  function save() {
    download(new Blob([text], { type: mime + ';charset=utf-8' }), filename)
  }
  useEffect(() => {
    function handle(event) {
      if (!valid || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.defaultPrevented ||
          event.isComposing || !event.target.closest?.('.workbench')) return
      const key = event.key.toLowerCase()
      if (key !== 's' && key !== 'enter') return
      event.preventDefault()
      if (event.repeat) return
      if (key === 's') save()
      else copy()
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  })
  const toolbar = <>
    <button className="btn primary" onClick={copy} disabled={!valid}>
      {status === 'copied' ? <Check size={16}/> : <Copy size={16}/>}
      <span aria-live="polite">{status === 'copied' ? t('Copied', 'Kopyalandı') : copyLabel ?? t('Copy output', 'Çıktıyı kopyala')}</span>
    </button>
    <button className="btn" onClick={save} disabled={!valid}>
      <Download size={16}/> {t('Download', 'İndir')} .{filename.split('.').at(-1)}
    </button>
    {status === 'error' && <p role="alert" className="error w-full">
      {t('Clipboard unavailable. Select the text and copy it manually.', 'Panoya erişilemiyor. Metni seçip elle kopyalayın.')}
    </p>}
  </>
  return <Workbench lang={lang} title={title} meta={<span role="status">{meta}</span>} controls={controls}
    preview={{ kind: 'text', initial: 1 }} toolbar={toolbar} history={history} className="data-preview">
    {error ? <p className="zoom-empty error" role="alert">{error}</p>
      : busy ? <p className="zoom-empty muted" role="status">{t('Processing…', 'İşleniyor…')}</p>
      : children ?? (valid
        ? <>
            {text.length > previewLimit && <p className="data-note zoom-empty">
              {t('Showing a partial preview. Copy or download for the full text.', 'Önizleme kısaltıldı. Tam metni kopyalayın veya indirin.')}
            </p>}
            <pre className="data-code">{text.slice(0, previewLimit)}</pre>
          </>
        : <p className="zoom-empty muted">{t('Enter text to see the result.', 'Sonucu görmek için metin girin.')}</p>)}
  </Workbench>
}
