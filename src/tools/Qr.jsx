import { useMemo, useRef, useState } from 'react'
import { Download, RotateCcw } from 'lucide-react'
import QRCode from 'qrcode'
import NumberField from '../NumberField.jsx'
import { Workbench, canvasBlob, download } from '../Workbench.jsx'
import { useHistory } from '../useHistory.js'

const defaults = { source: 'https://aicommands79-debug.github.io/ez4dev-source/', level: 'M', quiet: 4, pixels: 10 }

function qrMatrix(source, level) {
  if (!source || source.length > 7089) return null
  try {
    // One segment keeps runtime predictable even for large, mixed Unicode strings.
    const mode = /^\d+$/.test(source) ? 'numeric' : /^[0-9A-Z $%*+./:-]+$/.test(source) ? 'alphanumeric' : 'byte'
    const { modules, version } = QRCode.create([{ data: source, mode }], { errorCorrectionLevel: level })
    const runs = []
    let path = ''
    for (let y = 0; y < modules.size; y++) {
      for (let x = 0; x < modules.size;) {
        if (!modules.get(y, x)) { x++; continue }
        const left = x
        while (x < modules.size && modules.get(y, x)) x++
        runs.push([left, y, x - left])
        path += 'M' + left + ' ' + y + 'h' + (x - left) + 'v1H' + left + 'Z'
      }
    }
    return { size: modules.size, path, version, runs }
  } catch {
    return null
  }
}

export default function Qr({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const history = useHistory(defaults)
  const { source, level, quiet, pixels } = history.value
  const typing = useRef(null)
  const svg = useRef(null)
  const [failed, setFailed] = useState(false)
  const matrix = useMemo(() => qrMatrix(source, level), [source, level])
  const units = (matrix?.size || 21) + 2 * quiet
  const size = units * pixels
  const error = !source ? t('Enter text or a URL.', 'Bir metin veya URL girin.')
    : !matrix ? t('Too much data. Shorten the text or reduce error correction.', 'Veri çok uzun. Metni kısaltın veya hata düzeltme seviyesini azaltın.') : ''

  async function save(format) {
    setFailed(false)
    try {
      if (format === 'svg') {
        const file = svg.current.cloneNode(true)
        file.setAttribute('width', size)
        file.setAttribute('height', size)
        const data = new XMLSerializer().serializeToString(file)
        download(new Blob([data], { type: 'image/svg+xml' }), 'qr.svg')
      } else {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = size
        const ctx = canvas.getContext('2d')
        ctx.imageSmoothingEnabled = false
        ctx.fillStyle = '#fff'
        ctx.fillRect(0, 0, size, size)
        ctx.fillStyle = '#000'
        for (const [x, y, width] of matrix.runs) ctx.fillRect((x + quiet) * pixels, (y + quiet) * pixels, width * pixels, pixels)
        download(await canvasBlob(canvas), 'qr.png')
      }
    } catch {
      setFailed(true)
    }
  }

  const label = t('Error correction', 'Hata düzeltme')
  const controls = <>
    <label className="field">
      <span className="label">{t('Text or URL', 'Metin veya URL')}</span>
      <textarea rows={4} spellCheck="false" autoCapitalize="off" autoCorrect="off" autoComplete="off"
        data-tool-history value={source} aria-invalid={!!error} aria-describedby={error ? 'qr-error' : undefined}
        onFocus={() => { typing.current = Symbol() }}
        onChange={event => history.update({ source: event.target.value }, typing.current)}/>
    </label>
    {error && <span role="alert" id="qr-error" className="error">{error}</span>}
    <div className="field">
      <span className="label">{label}</span>
      <div className="segmented" role="group" aria-label={label}>
        {['L', 'M', 'Q', 'H'].map(key =>
          <button key={key} aria-pressed={level === key} className={level === key ? 'active' : ''}
            onClick={() => history.update({ level: key })}>{key}</button>)}
      </div>
      <span className="muted text-xs">{t('Higher levels add redundancy and reduce capacity.', 'Yüksek seviyeler hata toleransını artırır, kapasiteyi azaltır.')}</span>
    </div>
    <NumberField lang={lang} label={t('Pixels per module', 'Modül başına piksel')} max={16} unit="px" slider
      value={pixels} onChange={(value, group) => history.update({ pixels: value }, group)} />
    <NumberField lang={lang} label={t('Quiet zone', 'Kenar boşluğu')} min={4} max={24} unit={t('modules', 'modül')}
      value={quiet} onChange={(value, group) => history.update({ quiet: value }, group)} />
    <button className="btn mt-auto" onClick={() => { setFailed(false); history.update(defaults) }}>
      <RotateCcw size={15} />{t('Reset', 'Sıfırla')}
    </button>
  </>
  const toolbar = <>
    {['PNG', 'SVG'].map(ext =>
      <button key={ext} disabled={!matrix} className={ext === 'PNG' ? 'btn primary' : 'btn'}
        onClick={() => save(ext.toLowerCase())}><Download size={16}/>{t('Download ' + ext, ext + ' indir')}</button>)}
    {failed && <span role="alert" className="error">{t('Export failed. Try a smaller size.', 'Dışa aktarılamadı. Boyutu küçültün.')}</span>}
  </>
  return <Workbench lang={lang} title={t('QR code', 'QR kodu')} history={history} preview={{ width: size, height: size }}
    meta={<span role="status">{matrix && 'v' + matrix.version + ' · ' + size + ' × ' + size + ' px'}</span>}
    controls={controls} toolbar={toolbar}>
    {matrix ?
      <svg ref={svg} xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox={'0 0 ' + units + ' ' + units}
        role="img" aria-label={t('QR code preview', 'QR kodu önizlemesi')} shapeRendering="crispEdges" style={{ forcedColorAdjust: 'none' }}>
        <rect width={units} height={units} fill="#fff" />
        <path transform={'translate(' + quiet + ' ' + quiet + ')'} d={matrix.path} fill="#000" />
      </svg> : <div className="flex h-full items-center justify-center text-center muted text-sm">{error}</div>}
  </Workbench>
}
