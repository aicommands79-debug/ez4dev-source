import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Download, X } from 'lucide-react'
import potpack from 'potpack'
import { canvasBlob, download, Workbench } from '../Workbench.jsx'
import NumberField from '../NumberField.jsx'
import { useHistory } from '../useHistory.js'
import { rocket, river, sunset } from './imageDemos.js'
import { dimensions, useImageKeys } from './imageTools.jsx'
import { MediaPicker, openRaster, saveJson } from './MediaFields.jsx'

const pixelLimit = 16 * 1024 * 1024
const nextPower = n => 2 ** Math.ceil(Math.log2(n))

function pack(sprites, padding, powerOfTwo) {
  const boxes = sprites.map(({ name, image }) => ({
    name, image, w: image.width + 2 * padding, h: image.height + 2 * padding,
  }))
  const { w, h } = potpack(boxes)
  const width = powerOfTwo ? nextPower(w) : w
  const height = powerOfTwo ? nextPower(h) : h
  const frames = Object.fromEntries(boxes.map(({ name, image, x, y }) => [
    name, { frame: { x: x + padding, y: y + padding, w: image.width, h: image.height } },
  ]))
  const meta = { image: 'atlas.png', size: { w: width, h: height }, padding }
  return { width, height, json: { frames, meta }, valid: width * height <= pixelLimit && Math.max(width, height) <= 8192 }
}

export default function Atlas({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const sample = useMemo(() => [
    { name: 'rocket.png', image: rocket() },
    { name: 'river.png', image: river() },
    { name: 'sunset.png', image: sunset() },
  ], [])
  const [sprites, setSprites] = useState(sample)
  const [failure, setFailure] = useState(null)
  const [busy, setBusy] = useState(false)
  const canvas = useRef(null)
  const job = useRef(0)
  const history = useHistory({ padding: 2, powerOfTwo: false })
  const { padding, powerOfTwo } = history.value
  const layout = useMemo(() => pack(sprites, padding, powerOfTwo), [sprites, padding, powerOfTwo])
  const { valid, width, height, json } = layout
  const label = t('Atlas preview', 'Atlas önizleme')
  const errors = {
    limit: t('Use up to 256 sprites and 16 MP in total.', 'En fazla 256 sprite ve toplam 16 MP kullanın.'),
    format: t('Unreadable file. Try PNG, JPEG or WebP.', 'Dosya okunamadı. PNG, JPEG veya WebP deneyin.'),
    png: t('PNG export failed. Try fewer images.', 'PNG oluşturulamadı. Daha az görsel deneyin.'),
  }

  useEffect(() => () => { job.current++ }, [])
  useLayoutEffect(() => {
    if (!valid) return
    const context = canvas.current.getContext('2d')
    context.imageSmoothingEnabled = false
    context.clearRect(0, 0, width, height)
    for (const { name, image } of sprites) {
      const { frame } = json.frames[name]
      context.drawImage(image, frame.x, frame.y)
    }
  }, [sprites, width, height, valid, json])

  function replace(next) {
    job.current++
    setSprites(next)
    setBusy(false)
    setFailure(null)
  }

  async function add(files) {
    const request = ++job.current
    const next = sprites === sample ? [] : [...sprites]
    const names = new Set(next.map(sprite => sprite.name))
    let pixels = next.reduce((sum, { image }) => sum + image.width * image.height, 0)
    setBusy(true)
    setFailure(null)
    try {
      if (files.length + next.length > 256) throw new Error('limit')
      for (const file of files) {
        const image = await openRaster(file)
        if (request !== job.current) return
        pixels += image.width * image.height
        if (pixels > pixelLimit) throw new Error('limit')
        let name = file.name
        for (let suffix = 2; names.has(name); suffix++) {
          name = file.name.replace(/(?=\.[^.]+$)|$/, '-' + suffix)
        }
        names.add(name)
        next.push({ name, image })
      }
      replace(next)
    } catch (error) {
      if (request !== job.current) return
      setBusy(false)
      setFailure(error.message === 'limit' ? 'limit' : 'format')
    }
  }

  async function png() {
    if (busy || !valid) return
    try {
      download(await canvasBlob(canvas.current), 'atlas.png')
    } catch {
      setFailure('png')
    }
  }
  useImageKeys({ s: png })

  return <Workbench lang={lang} title={label} meta={dimensions(layout)} history={history}
    preview={{ width, height }} className="checker"
    toolbar={<>
      <button className="btn primary" disabled={!valid || busy} onClick={png}><Download size={16}/>{t('Download PNG', 'PNG indir')}</button>
      <button className="btn" disabled={!valid || busy} onClick={() => download(saveJson(json), 'atlas.json')}>
        <Download size={16}/>{t('Download JSON', 'JSON indir')}
      </button>
    </>}
    controls={<>
      <MediaPicker t={t} label={t('Add sprites', 'Sprite ekle')} multiple select={add} reset={() => replace(sample)}
        caption={busy ? t('Loading…', 'Yükleniyor…') : sprites === sample
          ? t('Sample sprites · Drop files here', 'Örnek sprite’lar · Dosyaları buraya bırakın')
          : sprites.length + t(' sprites · Add more or remove below', ' sprite · Ekleyin veya aşağıdan kaldırın')}/>
      {failure && <p className="error" role="alert">{errors[failure]}</p>}
      <NumberField lang={lang} label={t('Padding per side', 'Kenar boşluğu')} unit="px" slider
        value={padding} min={0} max={64} onChange={(padding, group) => history.update({ padding }, group)}/>
      <label className="label image-guides"><input type="checkbox" checked={powerOfTwo}
        onChange={() => history.update({ powerOfTwo: !powerOfTwo })}/>{t('Power-of-two dimensions', 'İkinin kuvveti boyutlar')}</label>
      {!valid && <p className="error" role="alert">{t('Reduce padding or sprites. Maximum 16 MP, 8,192 px per side.',
        'Boşluğu veya sprite sayısını azaltın. En fazla 16 MP ve kenar başına 8.192 piksel.')}</p>}
      <div className="field">
        <h3 className="label">{t('Frames', 'Kareler')} ({sprites.length})</h3>
        <ul className="media-sprites" aria-label={t('Frame list', 'Kare listesi')} tabIndex={0}>
          {sprites.map(({ name, image }) => <li key={name}>
            <span className="file-name">{name}</span><span className="image-size">{dimensions(image)}</span>
            {sprites !== sample && <button className="btn icon-only" aria-label={t('Remove ', 'Kaldır ') + name}
              onClick={() => replace(sprites.length === 1 ? sample : sprites.filter(s => s.name !== name))}><X size={16}/></button>}
          </li>)}
        </ul>
      </div>
    </>}>
    {valid && <canvas ref={canvas} className="media-atlas" role="img" aria-label={label} width={width} height={height}/>}
  </Workbench>
}
