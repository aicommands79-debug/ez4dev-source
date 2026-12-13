import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, Play, Repeat, RotateCcw, Square } from 'lucide-react'
import { Workbench, download } from '../Workbench.jsx'
import NumberField from '../NumberField.jsx'
import { useHistory } from '../useHistory.js'
import InteractiveFile from './InteractiveFile.jsx'
import { demoSound, peaks, selectionFrames, trimmedWav } from './trimSound.js'
import './audioTrim.css'

const initial = { start: 0, end: 2000, loop: false }

function Signal({ sound, start, end, adjust, cursor, lang }) {
  const plot = useRef(null)
  const drag = useRef(null)
  const { path, width } = useMemo(() => peaks(sound), [sound])
  const percent = value => value * 100 / sound.duration + '%'
  const labels = lang === 'tr' ? ['Başlangıç', 'Bitiş'] : ['Start', 'End']

  function move(event) {
    if (event.pointerId !== drag.current?.id) return
    const { key, group, origin, value } = drag.current
    const delta = (event.clientX - origin) / plot.current.getBoundingClientRect().width
    const ms = Math.round(value + delta * sound.duration)
    adjust(key === 'start' ? { start: Math.max(0, Math.min(end - 1, ms)) }
      : { end: Math.min(sound.duration, Math.max(start + 1, ms)) }, group)
  }

  return <div className="trim-wave">
    <div ref={plot} className="trim-plot">
      <svg width="100%" height="100%" viewBox={'0 0 ' + width + ' 200'} preserveAspectRatio="none"
        role="img" aria-label={(lang === 'tr' ? 'Ses dalgası, ' : 'Waveform, ') + sound.duration + ' ms'}>
        <path d={'M0 100H' + width} stroke="var(--control-line)" vectorEffect="non-scaling-stroke" />
        <path d={path} fill="none" stroke="var(--brand)" strokeWidth="1.5" />
      </svg>
      <span className="trim-overlay" style={{ left: 0, width: percent(start) }}/>
      <span className="trim-overlay" style={{ right: 0, width: percent(sound.duration - end) }}/>
      {['start', 'end'].map((key, i) => {
        const value = i ? end : start
        return <span key={key} className={'trim-edge trim-' + key} style={{ left: percent(value) }}>
          <span className="trim-handle" role="slider" tabIndex={0}
            aria-label={labels[i]} aria-valuenow={value} aria-valuetext={value + ' ms'}
            aria-valuemin={i ? start + 1 : 0} aria-valuemax={i ? sound.duration : end - 1}
            onKeyDown={event => {
              const min = i ? start + 1 : 0, max = i ? sound.duration : end - 1
              const changes = { ArrowUp: 1, ArrowRight: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 100, PageDown: -100 }
              let next = value
              if (event.key === 'Home') next = min
              else if (event.key === 'End') next = max
              else if (Object.hasOwn(changes, event.key)) next += changes[event.key] * (event.shiftKey ? 10 : 1)
              else return
              event.preventDefault()
              adjust({ [key]: Math.max(min, Math.min(max, next)) })
            }}
            onPointerDown={event => {
              if (event.button !== 0 || !event.isPrimary) return
              event.stopPropagation()
              event.currentTarget.setPointerCapture(event.pointerId)
              drag.current = { id: event.pointerId, origin: event.clientX, value, key, group: Symbol() }
            }}
            onLostPointerCapture={() => { drag.current = null }} onPointerMove={move}>
            <span aria-hidden="true">{i ? ']' : '['}</span>
          </span>
        </span>
      })}
      <i ref={cursor} className="trim-cursor" hidden />
    </div>
    <div className="flex justify-between micro muted">
      {[0, 0.5, 1].map(n => <span key={n}>{+(sound.duration * n / 1000).toFixed(3)} s</span>)}
    </div>
  </div>
}

export default function AudioTrim({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const [sound, setSound] = useState(demoSound)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [playing, setPlaying] = useState(false)
  const history = useHistory(initial)
  const { start, end, loop } = history.value
  const context = useRef(null)
  const node = useRef(null)
  const cursor = useRef(null)
  const frame = useRef(0)
  const sequence = useRef(0)
  const looping = useRef(loop)
  useEffect(() => {
    looping.current = loop
    if (node.current) node.current.loop = loop
  }, [loop])
  const errors = {
    size: t('Choose a file up to 24 MiB and five minutes long.', 'En fazla 24 MiB ve beş dakika uzunluğunda bir dosya seçin.'),
    format: t('Cannot decode this sound. Try a mono or stereo WAV.', 'Ses çözülemedi. Mono veya stereo WAV deneyin.'),
    play: t('Playback failed. You can still export the selection.', 'Ses çalınamadı. Seçimi yine de indirebilirsiniz.'),
    save: t('Export failed. Try a shorter selection.', 'Dışa aktarılamadı. Daha kısa bir bölüm seçin.'),
  }

  function stop() {
    sequence.current++
    if (node.current) {
      node.current.onended = null
      node.current.stop()
      node.current.disconnect()
      node.current = null
    }
    cancelAnimationFrame(frame.current)
    if (cursor.current) cursor.current.hidden = true
    setPlaying(false)
  }
  useEffect(() => () => {
    stop()
    context.current?.close()
    context.current = null
  }, [])

  async function open(file) {
    stop()
    setError('')
    const token = sequence.current
    if (!file) {
      setSound(demoSound())
      history.reset(() => initial)
      return
    }
    if (file.size > 24 * 1024 * 1024) { setError('size'); return }
    setLoading(true)
    try {
      const ctx = context.current ??= new AudioContext()
      const buffer = await ctx.decodeAudioData(await file.arrayBuffer())
      if (token !== sequence.current) return
      if (buffer.duration > 300) { setError('size'); return }
      if (!buffer.length || buffer.numberOfChannels > 2) { setError('format'); return }
      const duration = Math.max(1, Math.round(buffer.duration * 1000))
      const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i))
      setSound({ name: file.name, sampleRate: buffer.sampleRate, channels, duration })
      history.reset(() => ({ ...initial, end: duration }))
    } catch {
      if (token === sequence.current) setError('format')
    } finally {
      setLoading(false)
    }
  }

  function adjust(patch, group) {
    if (loading) return
    stop()
    history.update(patch, group)
  }

  async function play() {
    if (playing) { stop(); return }
    const token = ++sequence.current
    setPlaying(true)
    setError('')
    try {
      const ctx = context.current ??= new AudioContext()
      if (ctx.state !== 'running') await ctx.resume()
      if (token !== sequence.current) return
      const [from, to] = selectionFrames(sound, start, end)
      const buffer = ctx.createBuffer(sound.channels.length, to - from, sound.sampleRate)
      sound.channels.forEach((array, channel) => buffer.copyToChannel(array.subarray(from, to), channel))
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = looping.current
      source.connect(ctx.destination)
      source.onended = stop
      const now = ctx.currentTime
      source.start()
      node.current = source
      function track() {
        if (!cursor.current || token !== sequence.current) return
        const phase = ((ctx.currentTime - now) % buffer.duration) / buffer.duration
        const time = start + phase * (end - start)
        cursor.current.hidden = false
        cursor.current.style.left = time * 100 / sound.duration + '%'
        frame.current = requestAnimationFrame(track)
      }
      track()
    } catch {
      if (token === sequence.current) { stop(); setError('play') }
    }
  }

  function save() {
    try {
      const stem = sound.name.replace(/\.[^.]+$/, '') || 'sample'
      download(trimmedWav(sound, start, end), stem + '-trim.wav')
    } catch { setError('save') }
  }

  const controls = <>
    <InteractiveFile lang={lang} label={t('Open audio', 'Ses aç')} accept="audio/*,.wav,.mp3,.ogg,.flac"
      open={open} loading={loading} name={sound.name} />
    {error && <p role="alert" className="error">{errors[error]}</p>}
    <NumberField lang={lang} label={t('Start', 'Başlangıç')} min={0} max={end - 1} value={start} unit="ms"
      disabled={loading} onChange={(value, group) => adjust({ start: value }, group)} />
    <NumberField lang={lang} label={t('End', 'Bitiş')} min={start + 1} max={sound.duration} value={end} unit="ms"
      disabled={loading} onChange={(value, group) => adjust({ end: value }, group)} />
    <p className="text-xs muted">{t('Drag the brackets on the waveform or enter times in milliseconds.', 'Dalga üzerindeki köşeli ayraçları sürükleyin veya süreleri milisaniye olarak girin.')}</p>
    <div role="status" className="flex flex-wrap gap-2 justify-between text-sm">
      <span>{t('Selection', 'Seçim')}</span>
      <span className="font-mono">{end - start} ms</span>
    </div>
    <p className="micro muted">{sound.sampleRate} Hz · {sound.channels.length === 1 ? 'Mono' : 'Stereo'} · PCM 16</p>
    <div className="flex gap-2 flex-wrap mt-auto">
      <button className="btn" disabled={loading} onClick={() => adjust({ ...initial, end: sound.duration })}>
        <RotateCcw size={15} />{t('Reset', 'Sıfırla')}
      </button>
      <button className="btn primary grow" disabled={loading} onClick={save}>
        <Download size={15} />{t('Download WAV', 'WAV indir')}
      </button>
    </div>
  </>
  const toolbar = <>
    <button className="btn primary" disabled={loading} onClick={play}>
      {playing ? <Square size={15} /> : <Play size={15} />}{playing ? t('Stop', 'Durdur') : t('Play', 'Oynat')}
    </button>
    <button className={loop ? 'btn active' : 'btn'} aria-pressed={loop} disabled={loading} onClick={() => history.update({ loop: !loop })}>
      <Repeat size={15} />{t('Loop', 'Döngü')}
    </button>
  </>
  return <Workbench lang={lang} title={t('Waveform', 'Ses dalgası')} meta={sound.duration + ' ms'}
    history={history} historyDisabled={loading} onHistoryChange={stop} controls={controls} toolbar={toolbar} preview={{ kind: 'waveform' }}>
    <Signal sound={sound} lang={lang} start={start} end={end} cursor={cursor} adjust={adjust} />
  </Workbench>
}
