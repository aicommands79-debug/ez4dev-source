import NumberField from '../NumberField.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpFromLine, Coins, Download, Flame, Play, RotateCcw, Square, Zap } from 'lucide-react'
import { Workbench, download } from '../Workbench.jsx'
import { useHistory } from '../useHistory.js'
import { presets, sampleRate, synthesize, wavFile } from './retro.js'
import './audio.css'

const effects = [
  ['jump', 'Jump', 'Zıplama', ArrowUpFromLine],
  ['laser', 'Laser', 'Lazer', Zap],
  ['coin', 'Coin', 'Altın', Coins],
  ['explosion', 'Explosion', 'Patlama', Flame],
]
const waves = [
  ['square', 'Square', 'Kare', 'M1 13V3H8V13H16V3H23'],
  ['triangle', 'Triangle', 'Üçgen', 'M1 12L6 3L12 13L18 3L23 12'],
  ['saw', 'Saw', 'Testere', 'M1 13L11 3V13L22 3V13'],
  ['noise', 'Noise', 'Gürültü', 'M1 10L3 5L5 12L8 2L10 10L12 6L14 14L17 4L19 12L21 3L23 8'],
]

function Waveform({ samples, playing, duration, label }) {
  // Keep peaks when reducing the sample buffer to the width of the plot.
  const path = useMemo(() => {
    const width = 1400
    let data = 'M0 128'
    for (let x = 0; x < width; x++) {
      const start = Math.floor(x * samples.length / width)
      const end = Math.floor((x + 1) * samples.length / width)
      let min = samples[start], max = min
      for (let j = start + 1; j < end; j++) {
        min = Math.min(min, samples[j])
        max = Math.max(max, samples[j])
      }
      data += 'H' + x + 'V' + (256 - min) + 'V' + (256 - max) + 'V' + (256 - samples[end - 1])
    }
    return data
  }, [samples])
  return (
    <div className="sfx-plot" role="img" aria-label={label}>
      <div className="sfx-chart">
        <svg width="100%" height="100%" viewBox="0 0 1400 256" preserveAspectRatio="none">
          {Array.from({ length: 15 }, (_, i) => (
            <path key={i} d={'M' + ((i + 1) * 87.5) + ' 0V256'} stroke="var(--line)" vectorEffect="non-scaling-stroke" />
          ))}
          {Array.from({ length: 7 }, (_, i) => (
            <path key={i} d={'M0 ' + (i + 1) * 32 + 'H1400'} stroke={i === 3 ? 'var(--muted)' : 'var(--line)'} vectorEffect="non-scaling-stroke" />
          ))}
          <path d={path} fill="none" stroke="var(--brand)" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
        </svg>
        {playing > 0 && <i key={playing} className="sfx-cursor" style={{ animationDuration: duration + 'ms' }} />}
      </div>
      <div className="sfx-ticks micro muted">
        {[0, 1, 2, 3, 4].map(i => <span key={i}>{duration / 4 * i} ms</span>)}
      </div>
    </div>
  )
}

export default function Audio({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const history = useHistory({ preset: 'jump', ...presets.jump })
  const config = history.value
  const { preset } = config
  const [playing, setPlaying] = useState(0)
  const [failed, setFailed] = useState(false)
  const context = useRef(null)
  const source = useRef(null)
  const sequence = useRef(0)
  const samples = useMemo(() => synthesize(preset, config), [preset, config])

  useEffect(() => () => {
    sequence.current++
    if (source.current) {
      source.current.onended = null
      source.current.stop()
    }
    context.current?.close()
    context.current = null
  }, [])

  function stop() {
    sequence.current++
    if (source.current) {
      source.current.onended = null
      source.current.stop()
      source.current.disconnect()
      source.current = null
    }
    setPlaying(0)
  }

  async function play(data) {
    stop()
    setFailed(false)
    const id = sequence.current
    try {
      const ctx = context.current ??= new AudioContext()
      if (ctx.state !== 'running') await ctx.resume()
      if (id !== sequence.current) return
      const buffer = ctx.createBuffer(1, data.length, sampleRate)
      const channel = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) channel[i] = (data[i] - 128) / 128
      const node = ctx.createBufferSource()
      node.buffer = buffer
      node.connect(ctx.destination)
      node.onended = () => {
        node.disconnect()
        if (id === sequence.current) {
          setPlaying(0)
          source.current = null
        }
      }
      node.start()
      source.current = node
      setPlaying(id)
    } catch {
      if (id === sequence.current) setFailed(true)
    }
  }

  function selectPreset(name) {
    history.update({ preset: name, ...presets[name] })
    play(synthesize(name, presets[name]))
  }

  function adjust(settings, group) {
    stop()
    history.update(settings, group)
  }

  function toggle() {
    if (playing) stop()
    else play(samples)
  }

  useEffect(() => {
    function onKey(event) {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return
      if (!event.target.closest?.('.workbench') || event.target.closest('textarea, select, summary, [contenteditable], input')) return
      if (event.code === 'Space') {
        if (event.target.closest('button:focus-visible, a:focus-visible')) return
        event.preventDefault()
        toggle()
      } else if (/^[1-4]$/.test(event.key)) {
        event.preventDefault()
        selectPreset(effects[Number(event.key) - 1][0])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const controls = (
    <>
      <div className="field">
        <span className="label">{t('Preset', 'Hazır efekt')}</span>
        <div className="sfx-presets" role="group" aria-label={t('Sound presets', 'Hazır sesler')}>
          {effects.map(([name, en, tr, Icon], i) => (
            <button key={name} className={'btn' + (preset === name ? ' active' : '')} aria-pressed={preset === name} onClick={() => selectPreset(name)}>
              <Icon size={16} /> {t(en, tr)} <span className="micro" aria-hidden="true">{i + 1}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="label">{t('Waveform', 'Dalga biçimi')}</span>
        <div className="segmented sfx-waves" role="group" aria-label={t('Waveform', 'Dalga biçimi')}>
          {waves.map(([wave, en, tr, line]) => (
            <button key={wave} className={config.wave === wave ? 'active' : ''} aria-pressed={config.wave === wave} onClick={() => adjust({ wave })}>
              <svg aria-hidden="true" width="24" height="16" viewBox="0 0 24 16">
                <path d={line} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
              {t(en, tr)}
            </button>
          ))}
        </div>
      </div>
      {[
        ['pitch', t('Pitch', 'Frekans'), 80, 2000, ' Hz'],
        ['duration', t('Duration', 'Süre'), 40, 1500, ' ms'],
        ['volume', t('Volume', 'Ses düzeyi'), 0, 100, '%'],
      ].map(([key, label, min, max, unit]) => (
        <NumberField key={key} lang={lang} label={label} min={min} max={max} unit={unit.trim()} slider
          value={config[key]} onChange={(next, group) => adjust({ [key]: next }, group)} />
      ))}
      <div className="flex gap-2 mt-auto">
        <button className="btn" onClick={() => adjust(presets[preset])}>
          <RotateCcw size={15} />{t('Reset', 'Sıfırla')}
        </button>
        <button className="btn primary grow" onClick={() => download(wavFile(samples), preset + '.wav')}>
          <Download size={15} />{t('Download WAV', 'WAV indir')}
        </button>
      </div>
    </>
  )
  const toolbar = (
    <>
      <button className="btn primary sfx-play" onClick={toggle}>
        {playing ? <Square size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
        {playing ? t('Stop', 'Durdur') : t('Play', 'Oynat')}
      </button>
      <span className="micro muted sfx-space">{t('Space', 'Boşluk')}</span>
      <span className="micro ml-auto muted">{((samples.length + 44) / 1000).toFixed(1)} KB · WAV</span>
      {failed && <p role="alert" className="error w-full">{t('Playback unavailable. You can still download the WAV.', 'Ses çalınamadı. WAV dosyasını yine de indirebilirsiniz.')}</p>}
    </>
  )
  return (
    <Workbench lang={lang} title={t('Waveform preview', 'Dalga önizlemesi')} meta="44.1 kHz · 8-bit PCM · Mono"
      history={history} onHistoryChange={stop} preview={{ kind: 'waveform' }} controls={controls} toolbar={toolbar}>
      <Waveform samples={samples} playing={playing} duration={config.duration}
        label={t(`Waveform of a ${config.duration} ms sound`, `${config.duration} ms sesin dalga biçimi`)} />
    </Workbench>
  )
}
