import { useState } from 'react'

// Keep incomplete input separate from the last usable value for live previews.
export default function NumberField({label, value, onChange, min = 1, max, unit, slider = false, disabled = false, stacked = false}) {
  const [draft, setDraft] = useState(null)
  const valid = draft === null || (/^[0-9]+$/.test(draft) && Number(draft) >= min && Number(draft) <= max)

  function edit(event) {
    const raw = event.target.value
    setDraft(raw)
    if (/^[0-9]+$/.test(raw) && Number(raw) >= min && Number(raw) <= max) onChange(Number(raw))
  }

  return <div className="field">
    <label className={stacked ? 'field' : 'number-line'}>
      <span className="label">{label}</span>
      <span className="number-box">
        <input type="number" inputMode="numeric" min={min} max={max} step="1"
          aria-label={label} aria-invalid={!valid} disabled={disabled} value={draft ?? value}
          title={min + ' – ' + max} onFocus={e => e.target.select()} onChange={edit}
          onBlur={() => setDraft(null)}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur() }}/>
        {unit && <span>{unit}</span>}
      </span>
    </label>
    {!valid && <span className="error" role="alert">{min} – {max}</span>}
    {slider && <input type="range" aria-label={label} min={min} max={max}
      aria-valuetext={value + (unit || '')} disabled={disabled} value={value}
      onChange={event => onChange(event.target.valueAsNumber)}/>}
  </div>
}
