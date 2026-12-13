import { useId, useRef, useState } from 'react'

// Keep incomplete input separate from the last usable value for live previews.
export default function NumberField({
  label, value, onChange, min = 1, max, unit, lang, slider = false, disabled = false, stacked = false,
}) {
  const id = useId()
  const [draft, setDraft] = useState(null)
  const typing = useRef(null)
  const dragging = useRef(null)
  const invalid = draft?.value === value
  const tr = lang === 'tr'
  const range = tr ? `${min} ile ${max} arasında bir tam sayı girin.` : `Enter a whole number from ${min} to ${max}.`

  function edit(event) {
    const next = event.target.valueAsNumber
    if (Number.isInteger(next) && next >= min && next <= max) {
      setDraft(null)
      onChange(next, typing.current)
    } else {
      setDraft({ value, text: event.target.value })
    }
  }

  function endTyping() {
    setDraft(null)
    typing.current = null
  }

  return <div className="field">
    <label className={stacked ? 'field' : 'number-line'} htmlFor={id}>
      <span className="label">{label}</span>
      <span className="number-box">
        <input id={id} type="number" inputMode="numeric" min={min} max={max} step="1"
          aria-invalid={invalid} aria-describedby={invalid ? id + '-range' : unit ? id + '-unit' : undefined}
          data-tool-history disabled={disabled} value={invalid ? draft.text : value} title={range}
          onFocus={event => { typing.current = Symbol(); event.currentTarget.select() }}
          onChange={edit} onBlur={endTyping}
          onKeyDown={event => {
            if (event.key === 'Enter' || event.key === 'Escape') {
              endTyping()
              typing.current = Symbol()
            }
          }}/>
        {unit && <span id={id + '-unit'}>{unit}</span>}
      </span>
    </label>
    <span className="error" id={id + '-range'} hidden={!invalid} aria-live="polite">{invalid ? range : ''}</span>
    {slider && <input type="range" aria-label={label} min={min} max={max}
      aria-valuetext={unit ? `${value} ${unit}` : String(value)} disabled={disabled} value={value}
      onPointerDown={() => { dragging.current = Symbol() }}
      onPointerUp={() => { dragging.current = null }}
      onPointerCancel={() => { dragging.current = null }}
      onLostPointerCapture={() => { dragging.current = null }}
      onKeyDown={() => { dragging.current = null }}
      onChange={event => onChange(event.currentTarget.valueAsNumber, dragging.current)}/>}
  </div>
}
