import NumberField from '../NumberField.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Workbench, useImage } from '../Workbench.jsx'
import { useHistory } from '../useHistory.js'
import { ImagePreview, dimensions, useImageKeys } from './imageTools.jsx'
import { sunset } from './imageDemos.js'
import { contrast, formatColor, luminance, sampleColors } from './colors.js'

function ColorPicker({ label, customLabel, colors, color, onChange }) {
  const gesture = useRef(null)
  return (
    <div className="field">
      <span className="label">{label}</span>
      <span className="palette-select">
        <input type="color" aria-label={customLabel} title={customLabel} value={color}
          onFocus={() => { gesture.current = Symbol() }}
          onClick={() => { gesture.current = Symbol() }}
          onChange={event => onChange(event.target.value.toUpperCase(), gesture.current)}/>
        <select aria-label={label} value={color} onChange={event => onChange(event.target.value)}>
          {(colors.includes(color) ? colors : [color, ...colors]).map(entry => <option key={entry}>{entry}</option>)}
        </select>
      </span>
    </div>
  )
}

function Contrast({ palette, history, t }) {
  const { ink, paper } = history.value
  const colors = [...new Set([...palette, '#FFFFFF', '#000000'])]
  const sorted = [...palette].sort((a, b) => luminance(a) - luminance(b))
  const fg = ink ?? sorted[0]
  const fallback = luminance(fg) > 0.179 ? '#000000' : '#FFFFFF'
  const bg = paper ?? (sorted.length > 1 ? sorted.at(-1) : fallback)
  const ratio = contrast(fg, bg)
  const level = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : t('Fail', 'Yetersiz')
  return (
    <div className="field">
      <div className="palette-pickers">
        <ColorPicker label={t('Text', 'Yazı')} customLabel={t('Custom text color', 'Özel yazı rengi')} colors={colors} color={fg}
          onChange={(next, group) => history.update({ ink: next }, group)} />
        <ColorPicker label={t('Background', 'Arka plan')} customLabel={t('Custom background color', 'Özel arka plan rengi')} colors={colors} color={bg}
          onChange={(next, group) => history.update({ paper: next }, group)} />
      </div>
      <div className="image-line palette-contrast" aria-live="polite">
        <span className="palette-sample" aria-hidden="true" style={{ color: fg, backgroundColor: bg }}>Aa</span>
        <span>
          <strong>{ratio.toFixed(2)}:1</strong>
          <span className="muted image-help">{t('Text contrast', 'Yazı kontrastı')}</span>
        </span>
        <span className="micro">{level}</span>
      </div>
    </div>
  )
}

export default function Palette({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const demo = useMemo(sunset, [])
  const image = useImage(demo, lang)
  const history = useHistory({ count: 6, format: 'HEX', ink: null, paper: null })
  const { count, format } = history.value
  const [copied, setCopied] = useState(null)
  const [manual, setManual] = useState('')
  const timer = useRef(null)
  const colors = useMemo(() => image.source ? sampleColors(image.source) : [], [image.source])
  const palette = colors.slice(0, count)
  const label = t('Source image', 'Kaynak görsel')
  const copyLabel = t('Copy', 'Kopyala')

  useEffect(() => {
    setCopied(null)
    return () => clearTimeout(timer.current)
  }, [colors, count, format])

  async function copy(color) {
    const value = color ? formatColor(color, format) : palette.map(c => formatColor(c, format)).join(', ')
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      setCopied(color || 'all')
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(null), 1800)
    } catch {
      clearTimeout(timer.current)
      setManual(value)
      setCopied('error')
    }
  }

  useImageKeys({ c: () => copy() })
  return (
    <Workbench lang={lang} image={image} title={label} meta={dimensions(image.source)}
      className="checker" history={history}
      preview={{ width: image.source?.width, height: image.source?.height }}
      toolbar={palette.length ? (
        <div className={'palette-swatches ' + (format === 'RGB' ? 'palette-rgb' : '')}>
          {palette.map(color => {
            const value = formatColor(color, format)
            return (
              <button key={color} aria-label={copyLabel + ' ' + value} title={copyLabel + ' ' + value}
                onClick={() => copy(color)}>
                <span className="palette-chip" style={{ backgroundColor: color }} />
                <span>{copied === color ? t('Copied', 'Kopyalandı') : value}</span>
              </button>
            )
          })}
        </div>
      ) : <span className="muted">{t('No visible pixels', 'Görünür piksel yok')}</span>}
      controls={<>
        <NumberField lang={lang} label={t('Maximum colors', 'En fazla renk')} min={2} max={32}
          value={count} onChange={(next, group) => history.update({ count: next }, group)} slider />
        <div className="field">
          <div className="segmented" role="group" aria-label={t('Color format', 'Renk biçimi')}>
            {['HEX', 'RGB'].map(type => (
              <button key={type} className={type === format ? 'active' : ''} aria-pressed={type === format}
                onClick={() => history.update({ format: type })}>
                {type}
              </button>
            ))}
          </div>
          <button className="btn primary" onClick={() => copy()} disabled={!palette.length}>
            {copied === 'all' ? <Check size={16} /> : <Copy size={16} />}
            {copied === 'all' ? t('Copied', 'Kopyalandı') : t('Copy palette', 'Paleti kopyala')}
          </button>
          <span className="sr-only" role="status">
            {copied && copied !== 'error' && (copied === 'all'
              ? t('Palette copied.', 'Palet kopyalandı.')
              : t(`${formatColor(copied, format)} copied.`, `${formatColor(copied, format)} kopyalandı.`))}
          </span>
          {copied === 'error' && <label className="field">
            <span className="error" role="alert">
              {t('Clipboard access denied. Select and copy the value below.',
                 'Pano erişimi engellendi. Aşağıdaki değeri seçip kopyalayın.')}
            </span>
            <textarea readOnly value={manual} onFocus={event => event.target.select()} />
          </label>}
        </div>
        {!!palette.length && <Contrast palette={palette} history={history} t={t} />}
      </>}
    >
      {view => <ImagePreview source={image.source} label={label} view={view} />}
    </Workbench>
  )
}
