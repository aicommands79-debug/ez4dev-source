import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { Workbench, download } from '../Workbench.jsx'
import { useHistory } from '../useHistory.js'
import { useImageKeys } from './imageTools.jsx'
import { MediaPicker, fileSize, saveJson } from './MediaFields.jsx'

const sample = {
  Make: 'ez4dev', Model: 'Demo 01', DateTimeOriginal: '2025:04:12 14:53:18',
  Orientation: 1, ExifImageWidth: 4032, ExifImageHeight: 3024, ISO: 100,
  FNumber: 2.8, ExposureTime: 0.004, FocalLength: 35, latitude: 41.0082, longitude: 28.9784,
}
const titles = {
  Make: ['Manufacturer', 'Üretici'], Model: ['Camera model', 'Kamera modeli'],
  DateTimeOriginal: ['Capture time', 'Çekim zamanı'], Orientation: ['Orientation', 'Yön'],
  ExifImageWidth: ['Image width', 'Görsel genişliği'], ExifImageHeight: ['Image height', 'Görsel yüksekliği'],
  FocalLength: ['Focal length (mm)', 'Odak uzaklığı (mm)'], FNumber: ['Aperture (ƒ)', 'Diyafram (ƒ)'],
  ExposureTime: ['Exposure time (s)', 'Pozlama süresi (sn)'], LensModel: ['Lens model', 'Lens modeli'],
  latitude: ['GPS latitude', 'GPS enlemi'], longitude: ['GPS longitude', 'GPS boylamı'],
  GPSAltitude: ['GPS altitude (m)', 'GPS yüksekliği (m)'], Software: ['Software', 'Yazılım'],
}
const isGPS = key => /^(gps|latitude|longitude)/i.test(key)
const priority = ['Make', 'Model', 'DateTimeOriginal', 'Orientation', 'latitude', 'longitude']
const rank = key => priority.includes(key) ? priority.indexOf(key) : priority.length

export default function Exif({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const [file, setFile] = useState(null)
  const [tags, setTags] = useState(sample)
  const history = useHistory({query: '', includeGPS: true})
  const { query, includeGPS } = history.value
  const typing = useRef(null)
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const orientations = [
    '', t('Upright', 'Düz'), t('Mirrored', 'Aynalı'), '180°', t('Flipped', 'Dikey yansıma'),
    t('Transpose', 'Transpoz'), '90° ↻', t('Transverse', 'Ters transpoz'), '90° ↺',
  ]

  useEffect(() => {
    if (!file) return
    const worker = new Worker(new URL('./exifReader.worker.js', import.meta.url), { type: 'module' })
    const timer = setTimeout(() => finish(null), 12000)
    function finish(data) {
      clearTimeout(timer)
      worker.terminate()
      setBusy(false)
      setError(!data)
      setTags(data || {})
    }
    worker.onerror = () => finish(null)
    worker.onmessage = e => finish(e.data)
    worker.postMessage(file)
    return () => { clearTimeout(timer); worker.terminate() }
  }, [file])

  function select(next) {
    setFile(next)
    setTags(next ? {} : sample)
    history.reset(() => ({ query: '', includeGPS: next ? includeGPS : true }))
    setError(false)
    setBusy(Boolean(next))
  }

  const containsGPS = Object.keys(tags).some(isGPS)
  const label = key => titles[key] ? t(...titles[key]) : key
  const entries = Object.entries(tags).filter(([key, value]) =>
    (includeGPS || !isGPS(key)) && [key, label(key), value].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
    .sort(([a], [b]) => rank(a) - rank(b))
  const save = () => {
    if (entries.length) download(saveJson(Object.fromEntries(entries)), 'exif.json')
  }
  useImageKeys({ s: save })

  return <Workbench lang={lang} history={history} title={t('Metadata', 'Üst veriler')} preview={{ kind: 'text', initial: 1 }}
    meta={<span role="status">{entries.length + t(' fields', ' alan')}</span>}
    controls={<>
      <MediaPicker t={t} label={t('Choose photo', 'Fotoğraf seç')} select={select}
        accept=".jpg,.jpeg,.png,.tif,.tiff,.heic,.heif,.avif" reset={() => select(null)}
        caption={file ? file.name + ' · ' + fileSize(file.size) : t('Sample metadata · Simulated photo', 'Örnek üst veriler · Temsili fotoğraf')}/>
      <label className="field"><span className="label">{t('Filter fields', 'Alanları filtrele')}</span>
        <input type="search" autoComplete="off" spellCheck="false" data-tool-history value={query} onFocus={() => { typing.current = Symbol() }}
          onChange={e => history.update({query: e.target.value}, typing.current)}
          placeholder={t('Camera, GPS, ISO…', 'Kamera, GPS, ISO…')}/>
      </label>
      <div className="field">
        <label className="label image-guides"><input type="checkbox" data-tool-history disabled={!containsGPS} checked={includeGPS && containsGPS}
          onChange={e => history.update({includeGPS: e.target.checked})}/>{t('Include GPS fields', 'GPS alanlarını dahil et')}</label>
        <p className="muted image-help" role="status">{containsGPS
          ? t('Location data found. Only visible fields are exported. The original file is unchanged.',
            'Konum verisi bulundu. Yalnızca görünen alanlar aktarılır. Orijinal dosya değişmez.')
          : t('No GPS fields detected.', 'GPS alanı bulunamadı.')}</p>
      </div>
      <button className="btn primary" disabled={!entries.length} onClick={save}><Download size={16}/>{t('Download JSON', 'JSON indir')}</button>
      <p className="image-help muted">{t('Reads EXIF from JPEG, PNG, TIFF, HEIC and AVIF locally. No map requests.',
        'JPEG, PNG, TIFF, HEIC ve AVIF içindeki EXIF verilerini cihazınızda okur. Harita isteği göndermez.')}</p>
    </>}>
    {entries.length ? <dl className="media-tags">
      {entries.map(([key, value]) => <div key={key}>
        <dt>{label(key)}{titles[key] && <small>{key}</small>}</dt>
        <dd>{key === 'Orientation' && orientations[value] ? value + ' · ' + orientations[value] : String(value)}</dd>
      </div>)}
    </dl> : <p className={'p-5 ' + (error ? 'error' : 'muted')} role={error ? 'alert' : 'status'}>
      {busy ? t('Reading…', 'Okunuyor…') : error ? t('Cannot read this photo. Try a JPEG.', 'Fotoğraf okunamadı. JPEG deneyin.')
        : Object.keys(tags).length ? t('No visible fields. Check your filters.', 'Görünür alan yok. Filtreleri kontrol edin.')
        : t('No EXIF data found.', 'EXIF verisi bulunamadı.')}
    </p>}
  </Workbench>
}
