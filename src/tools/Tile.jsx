import { useMemo, useState } from 'react'
import { Workbench, useImage } from '../Workbench.jsx'
import { ImagePreview, PreviewSize, PngOutput, dimensions, useImageKeys } from './imageTools.jsx'
import { river } from './imageDemos.js'

export default function Tile({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const demo = useMemo(river, [])
  const image = useImage(demo, lang)
  const [copies, setCopies] = useState(3)
  const [guides, setGuides] = useState(false)
  const [fit, setFit] = useState(true)
  const label = t('Tile preview', 'Döşeme önizlemesi')
  useImageKeys({ g: () => setGuides(value => !value) })

  return (
    <Workbench lang={lang} image={image} title={label} meta={copies + ' × ' + copies}
      className="checker"
      toolbar={
        <div className="image-line">
          <span className="micro muted">{t('Tile', 'Karo')} · {dimensions(image.source)}</span>
          <PreviewSize fit={fit} setFit={setFit} t={t} />
        </div>
      }
      controls={<>
        <div className="field">
          <span className="label" id="repeat-label">{t('Grid size', 'Izgara boyutu')}</span>
          <div className="segmented image-options" role="group" aria-labelledby="repeat-label">
            {[3, 5].map(n => (
              <button key={n} aria-pressed={copies === n} className={copies === n ? 'active' : ''}
                onClick={() => setCopies(n)}>
                {n} × {n}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label className="label image-guides">
            <input type="checkbox" checked={guides} onChange={event => setGuides(event.target.checked)} />
            {t('Show seam guides', 'Birleşim çizgilerini göster')}
          </label>
          <p className="muted image-help">
            {t('Inspect edges at 100%. Guides stay out of the exported PNG.',
               'Kenarları %100 boyutta inceleyin. Çizgiler PNG dosyasına eklenmez.')}
          </p>
        </div>
        <PngOutput image={image} copies={copies} suffix={copies + 'x' + copies} t={t} />
      </>}
    >
      <ImagePreview source={image.source} label={label} copies={copies} fit={fit} guides={guides} />
    </Workbench>
  )
}
