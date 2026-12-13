import { useEffect, useId, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Markdown, State, useRead, write } from './shared.jsx'
import './publishing.css'

export const pageSize = 12

export function number(value, lang) {
  return new Intl.NumberFormat(lang).format(value)
}

export function Back({ to, children }) {
  return <Link to={to} className="back-link inline-flex gap-2 items-center"><ArrowLeft size={15}/>{children}</Link>
}

export function useEntryMetadata(entry, lang) {
  useEffect(() => {
    if (!entry) return
    document.title = entry.title + ' — ez4dev'
    const description = document.querySelector('meta[name=description]')
    if (description && entry.summary) description.content = entry.summary
  }, [entry, lang])
}

export function useMutation() {
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)

  async function run(action, args, success) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError(null)
    try {
      const result = await write(action, args)
      success(result)
    } catch (reason) {
      setError(reason)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  return { run, busy, error }
}

// Fetch one additional record so the next page never depends on a private total count.
export function Results({ lang, action, args, empty, pageKey = 'page', children, jumpTo }) {
  const tr = lang === 'tr'
  const [params, setParams] = useSearchParams()
  const parsed = Number(params.get(pageKey))
  const page = Number.isSafeInteger(parsed) && parsed > 0 && parsed <= 100000 ? parsed : 1
  const request = useRead(action, { ...args, offset: (page - 1) * pageSize, limit: pageSize + 1 })
  const container = useRef(null)
  const focusNext = useRef(false)

  function go(value) {
    const next = new URLSearchParams(params)
    if (value === 1) next.delete(pageKey)
    else next.set(pageKey, value)
    focusNext.current = true
    setParams(next)
  }

  useEffect(() => {
    if (request.loading || !container.current) return
    const item = jumpTo ? document.getElementById(jumpTo) : null
    if (!focusNext.current && !item) return
    const target = item || container.current
    target.focus({ preventScroll: true })
    target.scrollIntoView({ block: 'start' })
    focusNext.current = false
  }, [request.loading, page, jumpTo, request.data])

  return <div ref={container} tabIndex={-1} className="pub-results">
    <State lang={lang} request={request}>{items => <>
      {items.length > 0
        ? children(items.slice(0, pageSize), request.reload)
        : <div role="status" className="c-state">{page === 1 ? empty : tr ? 'Bu sayfada kayıt yok.' : 'No entries on this page.'}</div>}
      {(page > 1 || items.length > pageSize) && <nav className="pub-pages" aria-label={tr ? 'Sayfalar' : 'Pages'}>
        <button type="button" className="btn" disabled={page === 1} onClick={() => go(page - 1)}>
          <ArrowLeft size={15}/>{tr ? 'Önceki' : 'Previous'}
        </button>
        <span className="c-meta" role="status">{tr ? 'Sayfa ' : 'Page '}{number(page, lang)}</span>
        <button type="button" className="btn" disabled={items.length <= pageSize} onClick={() => go(page + 1)}>
          {tr ? 'Sonraki' : 'Next'}<ArrowRight size={15}/>
        </button>
      </nav>}
    </>}</State>
  </div>
}

export function BodyField({ lang, label, value, onChange, limit, rows = 8, required = true }) {
  const [preview, setPreview] = useState(false)
  const tr = lang === 'tr'
  const id = useId()
  return <div className="field pub-editor">
    <label htmlFor={id}>{label}</label>
    <textarea id={id} rows={rows} maxLength={limit} required={required} aria-describedby={id + '-limit'}
      value={value} onChange={event => onChange(event.target.value)} />
    <div className="c-head">
      <span className="c-meta" id={id + '-limit'}>{number(value.length, lang)} / {number(limit, lang)} {tr ? 'karakter' : 'characters'}</span>
      <button type="button" className="btn" aria-expanded={preview} aria-controls={id + '-preview'}
        onClick={() => setPreview(!preview)}>
        {preview ? (tr ? 'Önizlemeyi kapat' : 'Hide preview') : (tr ? 'Markdown önizlemesi' : 'Preview Markdown')}
      </button>
    </div>
    <div id={id + '-preview'} hidden={!preview}>
      {preview && <div className="c-panel">
        {value.trim() ? <Markdown lang={lang} text={value}/> : <p className="muted">{tr ? 'Önizleme için metin girin.' : 'Enter text to preview it.'}</p>}
      </div>}
    </div>
  </div>
}
