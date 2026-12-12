import { useMemo, useState } from 'react'
import { Workbench, useImage } from '../Workbench.jsx'
import { ImagePreview, PreviewSize, PngOutput, dimensions } from './imageTools.jsx'
import { rocket } from './imageDemos.js'

export default function Scaler({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const demo = useMemo(rocket, [])
  const image = useImage(demo, lang)
  const [scale, setScale] = useState(8)
  const [fit, setFit] = useState(false)
  const label = t('Scaled preview', 'Ölçekli önizleme')

  return (
    <Workbench lang={lang} image={image} title={label} meta={dimensions(image.source, scale)}
      className="checker"
      toolbar={
        <div className="image-line">
          <span className="micro muted">{t('Nearest neighbor', 'En yakın komşu')}</span>
          <PreviewSize fit={fit} setFit={setFit} t={t} />
        </div>
      }
      controls={<>
        <div className="field">
          <label className="image-line label" htmlFor="pixel-scale">
            {t('Scale factor', 'Ölçek katsayısı')}
            <output className="image-readout" htmlFor="pixel-scale">{scale}×</output>
          </label>
          <input id="pixel-scale" type="range" min="1" max="16" value={scale}
            onChange={event => setScale(Number(event.target.value))} />
          <div className="segmented image-options">
            {[1, 2, 4, 8, 16].map(n => (
              <button key={n} aria-pressed={scale === n} className={scale === n ? 'active' : ''}
                onClick={() => setScale(n)}>
                {n}×
              </button>
            ))}
          </div>
        </div>
        <div className="image-line">
          <span className="label">{t('Original size', 'Orijinal boyut')}</span>
          <span className="image-size">{dimensions(image.source)}</span>
        </div>
        <PngOutput image={image} scale={scale} suffix={scale + 'x'} t={t} />
      </>}
    >
      <ImagePreview source={image.source} label={label} scale={scale} fit={fit} />
    </Workbench>
  )
}
