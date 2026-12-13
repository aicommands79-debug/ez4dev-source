import { useEffect, useRef, useState } from 'react'
import bezier from 'bezier-easing'
import { Copy, Play, RotateCcw, Square } from 'lucide-react'
import NumberField from '../NumberField.jsx'
import { Workbench } from '../Workbench.jsx'
import { useHistory } from '../useHistory.js'
import './easing.css'

const presets = {
  'ease-in-out': [0.42, 0, 0.58, 1],
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  linear: [0, 0, 1, 1],
  back: [0.34, 1.56, 0.64, 1],
}
const defaults = { points: presets['ease-in-out'], duration: 800 }
const labels = ['X1', 'Y1', 'X2', 'Y2']
const limit = (x, min, max) => Number(Math.max(min, Math.min(x, max)).toFixed(4))

function Coordinate({ lang, label, value, onChange }) {
  const [draft, setDraft] = useState(null)
  const typing = useRef(null)
  const x = label.startsWith('X')
  const min = x ? 0 : -2, max = x ? 1 : 3
  const invalid = draft?.value === value
  const range = lang === 'tr' ? 'Aralık ' : 'Range '
  return <div className="field">
    <label className="label" htmlFor={'curve-' + label}>{label}</label>
    <input id={'curve-' + label} type="number" data-tool-history step={0.0001} min={min} max={max}
      aria-invalid={invalid} aria-describedby={invalid ? 'curve-error-' + label : 'curve-range'}
      value={invalid ? draft.text : value} onFocus={event => { typing.current = Symbol(); event.target.select() }}
      onChange={event => {
        const next = event.target.valueAsNumber
        if (!Number.isFinite(next) || next < min || next > max) {
          setDraft({ text: event.target.value, value })
          return
        }
        setDraft(null)
        onChange(limit(next, min, max), typing.current)
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={event => { if (event.key === 'Enter' || event.key === 'Escape') setDraft(null) }}/>
    {invalid && <span id={'curve-error-' + label} role="alert" className="error">{range}{min} – {max}</span>}
  </div>
}

function Graph({ lang, points, update, position }) {
  const tr = lang === 'tr'
  const chart = useRef(null)
  const drag = useRef(null)
  const [x1, y1, x2, y2] = points
  const min = Math.min(-0.15, y1, y2), max = Math.max(1.15, y1, y2)
  const x = value => 44 + value * 312
  const y = value => 356 - (value - min) / (max - min) * 312
  const p = (a, b) => x(a) + ' ' + y(b)

  function movePoint(index, a, b, group) {
    const next = points.slice()
    next[index] = limit(a, 0, 1)
    next[index + 1] = limit(b, -2, 3)
    update({ points: next }, group)
  }

  function start(event, i) {
    if (event.button !== 0 || !event.isPrimary) return
    event.stopPropagation()
    event.currentTarget.focus({ preventScroll: true })
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      id: event.pointerId, group: Symbol(), left: event.clientX, top: event.clientY,
      a: points[i], b: points[i + 1], range: max - min,
    }
  }

  function move(event, i) {
    const origin = drag.current
    if (origin?.id !== event.pointerId) return
    const unit = chart.current.getBoundingClientRect().width * 0.78
    movePoint(i, origin.a + (event.clientX - origin.left) / unit,
      origin.b - (event.clientY - origin.top) * origin.range / unit, origin.group)
  }

  function key(event, i) {
    const amount = event.shiftKey ? 0.1 : 0.01
    const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')
    const dy = Number(event.key === 'ArrowUp') - Number(event.key === 'ArrowDown')
    if (!dx && !dy) return
    event.preventDefault()
    movePoint(i, points[i] + dx * amount, points[i + 1] + dy * amount)
  }

  return <div ref={chart} className="easing-chart">
    <svg width="100%" height="100%" viewBox="0 0 400 400" role="img"
      aria-label={'cubic-bezier(' + points.join(', ') + ')'}>
      <rect x={x(0)} y={y(1)} width={312} height={y(0) - y(1)} fill="var(--surface)" />
      {[0, 0.25, 0.5, 0.75, 1].map(n =>
        <path key={n} d={'M' + p(0, n) + 'H356M' + p(n, 0) + 'V' + y(1)} stroke="var(--line)" />)}
      <path d={'M' + p(0, 0) + 'L' + p(1, 1)} stroke="var(--muted)" strokeDasharray="4 6" />
      <path d={'M' + p(0, 0) + 'L' + p(x1, y1) + 'M' + p(1, 1) + 'L' + p(x2, y2)}
        stroke="var(--ink)" strokeWidth="1.6" />
      <path d={'M' + p(0, 0) + 'C' + p(x1, y1) + ' ' + p(x2, y2) + ' ' + p(1, 1)}
        stroke="var(--brand)" strokeWidth="4" fill="none" />
      <g fontFamily="var(--mono)" fontSize="16" textAnchor="middle" fill="var(--muted)">
        <text x="200" y="392">{tr ? 'Zaman' : 'Time'}</text>
        <text transform="translate(15 200) rotate(-90)">{tr ? 'İlerleme' : 'Progress'}</text>
      </g>
      {position && <g>
        <path d={'M' + p(position.time, 0) + 'V' + y(position.value) + 'H44'} stroke="var(--ink)" fill="none" />
        <circle cx={x(position.time)} cy={y(position.value)} r="8" fill="var(--ink)" />
      </g>}
    </svg>
    {[0, 2].map((i, index) => <button key={i} className="easing-point"
      style={{ left: x(points[i]) / 4 + '%', top: y(points[i + 1]) / 4 + '%' }}
      aria-label={(tr ? 'Kontrol noktası ' : 'Control point ') + (index + 1) + ', ' + points[i] + ', ' + points[i + 1]}
      aria-describedby="curve-hint" onKeyDown={event => key(event, i)}
      onPointerDown={event => start(event, i)} onPointerMove={event => move(event, i)}
      onLostPointerCapture={() => { drag.current = null }}
      onClick={event => { if (!event.detail) document.getElementById('curve-' + labels[i]).focus() }}>
      <span>{index + 1}</span>
    </button>)}
  </div>
}

export default function Easing({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const history = useHistory(defaults)
  const { points, duration } = history.value
  const [position, setPosition] = useState(null)
  const [feedback, setFeedback] = useState('')
  const frame = useRef(0)
  const css = 'cubic-bezier(' + points.join(', ') + ')'
  const preset = Object.keys(presets).find(key => presets[key].every((v, i) => v === points[i]))
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(''), 3000)
    return () => clearTimeout(timer)
  }, [feedback])

  function stop() {
    cancelAnimationFrame(frame.current)
    setPosition(null)
    setFeedback('')
  }

  function update(patch, group) {
    stop()
    history.update(patch, group)
  }

  function play() {
    if (position) return stop()
    const easing = bezier(...points)
    const start = performance.now()
    function animate(now) {
      const time = Math.max(0, (now - start) / duration)
      if (time >= 1) { setPosition(null); return }
      setPosition({ time, value: easing(time) })
      frame.current = requestAnimationFrame(animate)
    }
    animate(start)
  }

  async function copy() {
    try { await navigator.clipboard.writeText(css); setFeedback('ok') }
    catch { setFeedback('error') }
  }

  const controls = <>
    <label className="field">
      <span className="label">{t('Preset', 'Hazır eğri')}</span>
      <select value={preset || ''} onChange={event => update({ points: presets[event.target.value] })}>
        <option disabled value="">{t('Custom', 'Özel')}</option>
        {Object.keys(presets).map(name => <option key={name} value={name}>{name === 'back' ? t('Overshoot', 'Aşım') : name}</option>)}
      </select>
    </label>
    <div className="grid grid-cols-2 gap-3">
      {labels.map((label, i) => <Coordinate lang={lang} key={label} label={label} value={points[i]} onChange={(value, group) => {
        const next = points.slice()
        next[i] = value
        update({ points: next }, group)
      }} />)}
    </div>
    <p className="text-xs muted" id="curve-range">X ∈ [0, 1] · Y ∈ [−2, 3]</p>
    <NumberField lang={lang} label={t('Duration', 'Süre')} min={50} max={5000} unit="ms" slider
      value={duration} onChange={(value, group) => update({ duration: value }, group)} />
    <code className="easing-code" role="status">{css}</code>
    <div className="flex flex-wrap gap-2 mt-auto">
      <button className="btn" onClick={() => update(defaults)}><RotateCcw size={15}/>{t('Reset', 'Sıfırla')}</button>
      <button className="btn primary grow" onClick={copy}><Copy size={15}/>
        <span aria-live="polite">{feedback === 'ok' ? t('Copied', 'Kopyalandı') : t('Copy CSS', 'CSS kopyala')}</span>
      </button>
    </div>
    {feedback === 'error' && <p role="alert" className="error">{t('Select and copy the CSS manually.', 'CSS değerini seçip elle kopyalayın.')}</p>}
  </>
  const toolbar = <>
    <button className="btn primary" onClick={play}>
      {position ? <Square size={15}/> : <Play size={15}/>}{position ? t('Stop', 'Durdur') : t('Play', 'Oynat')}
    </button>
    <p className="text-xs muted" id="curve-hint">{t('Drag a point or focus it and use the arrow keys.', 'Bir noktayı sürükleyin veya seçip ok tuşlarını kullanın.')}</p>
  </>
  return <Workbench lang={lang} title={t('Easing curve', 'Hız eğrisi')} meta={duration + ' ms'} history={history}
    onHistoryChange={stop} preview={{ width: 400, height: 400 }} controls={controls} toolbar={toolbar}>
    <Graph lang={lang} points={points} update={update} position={position} />
  </Workbench>
}
