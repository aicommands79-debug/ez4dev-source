import { useLayoutEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { Workbench, download } from '../Workbench.jsx'
import { useHistory } from '../useHistory.js'
import InteractiveFile from './InteractiveFile.jsx'
import { inspectMap, sampleMap } from './tiledMap.js'

const defaults = { selected: 'all', grid: true }

function MapView({ map, selected, grid, width, height, label }) {
  const canvas = useRef(null)
  useLayoutEffect(() => {
    const ctx = canvas.current.getContext('2d')
    const sx = width / map.width, sy = height / map.height
    const layers = selected === 'all' ? map.layers : [map.layers[Number(selected)]]
    function draw() {
      const style = getComputedStyle(canvas.current)
      const color = key => style.getPropertyValue('--' + key)
      const shades = ['pixel-pale', 'pixel-mid', 'surface', 'pixel-edge', 'muted'].map(color)
      const error = color('error')
      ctx.imageSmoothingEnabled = false
      ctx.fillStyle = color('well')
      ctx.fillRect(0, 0, width, height)
      for (const { chunks } of layers) {
        for (const { x, y, width: cols, ids } of chunks) {
          ids.forEach((gid, i) => {
            if (!gid) return
            const cx = x - map.left + i % cols, cy = y - map.top + Math.floor(i / cols)
            ctx.fillStyle = gid < 0 ? error : shades[(gid - 1) % shades.length]
            ctx.fillRect(Math.floor(cx * sx), Math.floor(cy * sy), Math.ceil(sx), Math.ceil(sy))
          })
        }
      }
      if (grid && Math.min(sx, sy) > 4) {
        ctx.fillStyle = color('muted')
        ctx.globalAlpha = 0.4
        for (let x = 0; x <= map.width; x++) ctx.fillRect(Math.floor(x * sx), 0, 1, height)
        for (let y = 0; y <= map.height; y++) ctx.fillRect(0, Math.floor(y * sy), width, 1)
        ctx.globalAlpha = 1
      }
      for (const layer of layers) {
        for (const obj of layer.objects) {
          const x = (obj.x - map.left) * sx, y = (obj.y0 - map.top) * sy
          const w = Math.max(4, obj.w * sx), h = Math.max(4, obj.h * sy)
          ctx.fillStyle = obj.gid < 0 ? error : color('green')
          ctx.fillRect(x, y, w, h)
          ctx.strokeStyle = color('ink')
          ctx.lineWidth = 2
          ctx.strokeRect(x, y, w, h)
        }
      }
    }
    draw()
    const observer = new MutationObserver(draw)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [map, selected, grid, width, height])
  return <canvas ref={canvas} width={width} height={height} role="img" aria-label={label}
    style={{ position: 'absolute', width: '100%', height: '100%' }} />
}

export default function Tiled({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const history = useHistory(defaults)
  const { selected, grid } = history.value
  const [map, setMap] = useState(() => inspectMap(sampleMap))
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const size = Math.min(32, 2048 / Math.max(map.width, map.height))
  const width = Math.max(1, Math.round(map.width * size)), height = Math.max(1, Math.round(map.height * size))
  const layers = selected === 'all' ? map.layers : [map.layers[Number(selected)]]
  const issues = layers.flatMap(layer => layer.issues.map(issue => ({ ...issue, layer: layer.name })))
  const objects = layers.flatMap(layer => layer.objects)
  const invalid = layers.reduce((n, layer) => n + layer.invalid, 0)
  const errors = {
    format: t('Choose a valid Tiled JSON map (.tmj or .json).', 'Geçerli bir Tiled JSON haritası seçin (.tmj veya .json).'),
    length: t('Tile data length does not match the grid.', 'Karo verisi uzunluğu ızgarayla eşleşmiyor.'),
    size: t('Limit exceeded. Use up to 8 MiB, 1 million cells, 512 layers and 10,000 objects.', 'Sınır aşıldı. En fazla 8 MiB, 1 milyon hücre, 512 katman ve 10.000 nesne kullanın.'),
    encoding: t('Export the tile layer as an array or uncompressed Base64.', 'Karo katmanını dizi veya sıkıştırılmamış Base64 olarak dışa aktarın.'),
  }
  const types = {
    tilelayer: t('Tiles', 'Karolar'), objectgroup: t('Objects', 'Nesneler'), imagelayer: t('Image', 'Görsel'),
  }

  async function open(file) {
    setError('')
    if (file?.size > 8 * 1024 * 1024) { setError('size'); return }
    setLoading(true)
    try {
      const next = file ? JSON.parse((await file.text()).replace(/^\uFEFF/, '')) : sampleMap
      setMap(inspectMap(next))
      setName(file?.name || '')
      history.reset(() => defaults)
    } catch (err) {
      setError(Object.hasOwn(errors, err.message) ? err.message : 'format')
    } finally {
      setLoading(false)
    }
  }

  function report() {
    const { layers: data, ...details } = map
    const summary = { ...details, layers: data.map(({ chunks, ...rest }) => rest) }
    download(new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' }), 'tiled-report.json')
  }

  const controls = <>
    <InteractiveFile lang={lang} label={t('Open map', 'Harita aç')} name={name} loading={loading} accept=".tmj,.json" open={open} />
    {error && <p className="error" role="alert">{errors[error]}</p>}
    <label className="field">
      <span className="label">{t('Layer', 'Katman')}</span>
      <select value={selected} data-tool-history onChange={event => history.update({ selected: event.target.value })}>
        <option value="all">{t('All layers', 'Tüm katmanlar')} ({map.layers.length})</option>
        {map.layers.map((layer, i) => <option key={i} value={i}>{layer.name} · {types[layer.type]}</option>)}
      </select>
    </label>
    <div className="field text-sm" role="status">
      <span>{t('Tile size', 'Karo boyutu')} · {map.tilewidth} × {map.tileheight} px</span>
      <span>{t('Tile references', 'Karo başvuruları')} · {layers.reduce((n, layer) => n + layer.used + layer.invalid, 0)}</span>
      <span>{t('Objects', 'Nesneler')} · {objects.length}</span>
      <span className={invalid ? 'error' : ''}>{t('Invalid GIDs', 'Geçersiz GID')} · {invalid}</span>
    </div>
    {map.unverified && <p className="muted text-xs">{t('External tilesets are not loaded. Missing tile counts limit GID checks.', 'Harici karo kümeleri yüklenmez. Karo sayısı eksikse GID denetimi sınırlıdır.')}</p>}
    {(invalid > 0 || objects.length > 0) && <div className="field text-xs">
      {invalid > 0 && <details open>
        <summary className="py-3 cursor-pointer label">{t('First 20 issues', 'İlk 20 sorun')}</summary>
        <ul className="max-h-28 overflow-auto file-name" tabIndex={0}>
          {issues.slice(0, 20).map(({ layer, x, y, gid }, i) => <li key={i}>{layer} · GID {gid} · ({x}, {y})</li>)}
        </ul>
      </details>}
      {objects.length > 0 && <details>
        <summary className="py-3 cursor-pointer label">{t('Object positions', 'Nesne konumları')}</summary>
        <ul className="max-h-28 overflow-auto file-name" tabIndex={0}>
          {objects.slice(0, 100).map(({ x, y, name }, i) => <li key={i}>{name} · ({+x.toFixed(2)}, {+y.toFixed(2)})</li>)}
          {objects.length > 100 && <li>{t('See all objects in the report.', 'Tüm nesneler raporda yer alır.')}</li>}
        </ul>
      </details>}
    </div>}
    <button className="btn primary mt-auto" onClick={report} disabled={loading}>
      <Download size={16}/>{t('Download JSON report', 'JSON raporunu indir')}
    </button>
  </>
  const toolbar = <>
    <button className={'btn' + (grid ? ' active' : '')} aria-pressed={grid} disabled={size <= 4}
      onClick={() => history.update({ grid: !grid })}>{t('Grid', 'Izgara')}</button>
    <span className="muted text-xs">{t('Schematic view in tile coordinates. Green marks objects, red marks invalid GIDs.', 'Karo koordinatlarında şematik görünüm. Yeşil nesneleri, kırmızı geçersiz GID değerlerini gösterir.')}</span>
  </>
  return <Workbench lang={lang} title={t('Map preview', 'Harita')} meta={map.width + ' × ' + map.height}
    history={history} preview={{ width, height }} controls={controls} toolbar={toolbar}>
    <MapView map={map} width={width} height={height} selected={selected} grid={grid}
      label={t('Tile map', 'Karo haritası') + ' · ' + map.width + ' × ' + map.height + ' · ' + layers.length + ' ' + t('layers', 'katman')} />
  </Workbench>
}
