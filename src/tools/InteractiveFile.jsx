import { useRef } from 'react'
import { RotateCcw, Upload } from 'lucide-react'

export default function InteractiveFile({ lang, label, accept, name, open, loading }) {
  const picker = useRef(null)
  const tr = lang === 'tr'
  const reset = tr ? 'Örneğe dön' : 'Restore sample'
  return <div className="field">
    <input hidden type="file" aria-label={label} ref={picker} accept={accept}
      onChange={event => {
        const file = event.target.files[0]
        if (file) open(file)
        event.target.value = ''
      }} />
    <div className="flex gap-2">
      <button className="btn grow" disabled={loading} onClick={() => picker.current.click()}>
        <Upload size={16} />{label}
      </button>
      <button className="btn icon-only" disabled={loading} aria-label={reset} title={reset} onClick={() => open(null)}>
        <RotateCcw size={16} />
      </button>
    </div>
    <span className="muted text-xs file-name" role="status">
      {loading ? (tr ? 'Dosya okunuyor…' : 'Reading file…') : name || (tr ? 'Örnek dosya' : 'Sample file')}
    </span>
  </div>
}
