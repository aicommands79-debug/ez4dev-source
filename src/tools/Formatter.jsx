import NumberField from '../NumberField.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, ArrowRightToLine, Check, Copy, Download, RotateCcw, Trash2 } from 'lucide-react'
import { Workbench, download } from '../Workbench.jsx'
import { decodeBase64, encodeBase64, serializeJSON } from './textTransforms.js'
import './formatter.css'

const example = '{"name":"ez4dev","version":1,"settings":{"theme":"daylight","local":true},"formats":["PNG","GIF","WAV"]}'
const inverse = { format: 'minify', minify: 'format', encode: 'decode', decode: 'encode' }

function convert(source, mode, indent) {
  if (!source) return {}
  try {
    if (mode === 'encode') return { text: encodeBase64(source) }
    if (mode === 'decode') return { text: decodeBase64(source) }
    return { text: serializeJSON(source, mode === 'format' ? indent : '') }
  } catch (error) {
    if (error instanceof RangeError) return { error: 'size' }
    if (mode === 'decode') return { error: error instanceof TypeError ? 'utf8' : 'base64' }
    const [, line, column] = error.message.match(/line (\d+) column (\d+)/i) ?? []
    return { error: 'json', line, column }
  }
}

function HighlightedJSON({ text }) {
  const tokens = /("(?:[^"\\]|\\.)*"(?=\s*:)|"(?:[^"\\]|\\.)*"|true|false|null|[-+\deE.]+)/g
  return text.split(tokens).map((token, i, all) => {
    if (i % 2 === 0) return token
    const isKey = /^\s*:/.test(all[i + 1])
    const color = isKey ? 'var(--brand)' : token.startsWith('"') ? 'var(--ink)' : 'var(--literal)'
    return <span key={i} style={{ color }}>{token}</span>
  })
}

function Output({ text, json, label }) {
  const lines = text.split('\n', 1001)
  if (text.length > 50000 || lines.length > 1000) {
    return <pre className="fmt-output" tabIndex={0} aria-label={label}>{text}</pre>
  }
  return (
    <pre className="fmt-output fmt-numbered" tabIndex={0} aria-label={label}>
      {lines.map((line, i) => (
        <span className="fmt-line" key={i} data-index={i + 1}>
          {json ? <HighlightedJSON text={line} /> : line}{i === lines.length - 1 ? '' : '\n'}
        </span>
      ))}
    </pre>
  )
}

export default function Formatter({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const [source, setSource] = useState(example)
  const [mode, setMode] = useState('format')
  const [spaces, setSpaces] = useState(2)
  const [tabs, setTabs] = useState(false)
  const indent = tabs ? '\t' : ' '.repeat(spaces)
  const [copyStatus, setCopyStatus] = useState('')
  const input = useRef(null)
  const json = mode === 'format' || mode === 'minify'
  const result = useMemo(() => convert(source, mode, indent), [source, mode, indent])
  const valid = Boolean(result.text)
  const output = result.text ?? ''
  const bytes = useMemo(() => new TextEncoder().encode(output).length, [output])
  const errors = {
    json: t('Invalid JSON. Check quotes, commas and brackets.', 'Geçersiz JSON. Tırnakları, virgülleri ve parantezleri kontrol edin.'),
    utf8: t('Decoded data is not valid UTF-8 text.', 'Çözülen veri geçerli bir UTF-8 metni değil.'),
    base64: t('Invalid Base64. Check the characters and padding.', 'Geçersiz Base64. Karakterleri ve dolgu işaretlerini kontrol edin.'),
    size: t('Output too large. Try a smaller input or less indentation.', 'Çıktı çok büyük. Daha kısa bir metin veya daha az girinti deneyin.'),
  }

  useEffect(() => { setCopyStatus('') }, [result])
  useEffect(() => {
    if (!copyStatus) return
    const timer = setTimeout(() => setCopyStatus(''), 2000)
    return () => clearTimeout(timer)
  }, [copyStatus])

  async function copyOutput() {
    if (!valid) return
    try {
      await navigator.clipboard.writeText(output)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('failed')
    }
  }

  function save() {
    if (!valid) return
    const type = json ? 'application/json' : 'text/plain'
    const filename = mode + (json ? '.json' : '.txt')
    download(new Blob([output], { type: type + ';charset=utf-8' }), filename)
  }

  useEffect(() => {
    function onKey(event) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.defaultPrevented) return
      if (event.key === 'Enter') {
        event.preventDefault()
        if (!event.repeat) copyOutput()
      } else if (event.key.toLowerCase() === 's') {
        event.preventDefault()
        if (!event.repeat) save()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const controls = (
    <>
      <div className="field">
        <span className="label">{t('Operation', 'İşlem')}</span>
        <div className="fmt-modes">
          <span className="micro muted">JSON</span>
          <div className="segmented">
            {['format', 'minify'].map(key => (
              <button key={key} className={mode === key ? 'active' : ''} aria-pressed={mode === key} onClick={() => setMode(key)}>
                {key === 'format' ? t('Format', 'Biçimlendir') : t('Minify', 'Küçült')}
              </button>
            ))}
          </div>
          <span className="micro muted">Base64</span>
          <div className="segmented">
            {['encode', 'decode'].map(key => (
              <button key={key} className={mode === key ? 'active' : ''} aria-pressed={mode === key} onClick={() => setMode(key)}>
                {key === 'encode' ? t('Encode', 'Kodla') : t('Decode', 'Çöz')}
              </button>
            ))}
          </div>
        </div>
      </div>
      {mode === 'format' && (
        <div className="field">
          <NumberField label={t('Indentation', 'Girinti')} max={16} value={spaces} disabled={tabs}
            unit={t('spaces', 'boşluk')} onChange={setSpaces} />
          <div className="segmented fmt-indent">
            {[['  ', t('2 spaces', '2 boşluk')], ['    ', t('4 spaces', '4 boşluk')], ['\t', t('Tab', 'Sekme')]].map(([value, label]) => (
              <button key={value} className={indent === value ? 'active' : ''} aria-pressed={indent === value} onClick={() => {
                setTabs(value === '\t')
                if (value !== '\t') setSpaces(value.length)
              }}>
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="field grow">
        <div className="flex items-center justify-between">
          <label htmlFor="formatter-source" className="label">{t('Input', 'Girdi')}</label>
          <button className="fmt-clear" onClick={() => {
            setSource(source ? '' : mode === 'decode' ? encodeBase64(example) : example)
            input.current.focus()
          }}>
            {source ? <><Trash2 size={13} />{t('Clear', 'Temizle')}</> : <><RotateCcw size={13} />{t('Example', 'Örnek')}</>}
          </button>
        </div>
        <textarea id="formatter-source" ref={input} className="fmt-input" value={source}
          spellCheck="false" autoCapitalize="off" autoCorrect="off" autoComplete="off"
          aria-invalid={Boolean(result.error)} aria-describedby={result.error ? 'format-issue' : undefined}
          placeholder={json ? t('Paste JSON here…', 'JSON yapıştırın…') : mode === 'encode' ? t('Enter UTF-8 text…', 'UTF-8 metin girin…') : t('Paste Base64 here…', 'Base64 yapıştırın…')}
          onChange={event => setSource(event.target.value)} />
      </div>
      <button className="btn" disabled={!valid} onClick={() => {
        setSource(output)
        setMode(inverse[mode])
        input.current.focus()
      }}>
        <ArrowRightToLine size={15} />
        {t('Use output as input', 'Çıktıyı girdi olarak kullan')}
      </button>
    </>
  )
  const toolbar = (
    <>
      <button className="btn primary" disabled={!valid} onClick={copyOutput}>
        {copyStatus === 'copied' ? <Check size={16} /> : <Copy size={16} />}
        <span aria-live="polite">{copyStatus === 'copied' ? t('Copied', 'Kopyalandı') : t('Copy output', 'Çıktıyı kopyala')}</span>
      </button>
      <button className="btn" disabled={!valid} onClick={save}>
        <Download size={16} />{t('Download', 'İndir')}
      </button>
      {copyStatus === 'failed' && (
        <span className="error w-full" role="alert">{t('No clipboard access. Select and copy the result manually.', 'Pano erişimi yok. Sonucu seçip elle kopyalayın.')}</span>
      )}
    </>
  )
  return (
    <Workbench lang={lang} title={t('Output', 'Çıktı')} meta={(json ? 'JSON' : mode === 'encode' ? 'Base64' : 'UTF-8') + ' · ' + bytes + ' B'} controls={controls} toolbar={toolbar}>
      {result.error ? (
        <div role="alert" id="format-issue" className="fmt-error">
          <AlertCircle size={22} />
          <p>{errors[result.error]}</p>
          {result.line && <span className="micro">{t('Line', 'Satır')} {result.line} · {t('Column', 'Sütun')} {result.column}</span>}
        </div>
      ) : valid ? (
        <Output text={output} json={json} label={t('Output text', 'Çıktı metni')} />
      ) : (
        <span className="muted text-sm">{t('Enter text to see the result.', 'Sonucu görmek için metin girin.')}</span>
      )}
    </Workbench>
  )
}
