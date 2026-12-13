import NumberField from '../NumberField.jsx'
import { useMemo } from 'react'
import { useHistory } from '../useHistory.js'
import { Workbench, useImage } from '../Workbench.jsx'
import { ImagePreview, PngOutput, dimensions } from './imageTools.jsx'
import { rocket } from './imageDemos.js'

export default function Scaler({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const demo = useMemo(rocket, [])
  const image = useImage(demo, lang)
  const history = useHistory({ scale: 8 })
  const { scale } = history.value
  const { source } = image
  const label = t('Scaled preview', 'Ölçekli önizleme')

  return (
    <Workbench lang={lang} image={image} title={label} meta={dimensions(source, scale)}
      className="checker" history={history}
      preview={{ width: source && source.width * scale || 1, height: source && source.height * scale || 1, initial: 1 }}
      controls={<>
        <div className="field">
          <NumberField lang={lang} label={t('Scale factor', 'Ölçek katsayısı')} value={scale}
            onChange={(next, group) => history.update({ scale: next }, group)} max={128} unit="×" slider />
          <div className="segmented image-options" role="group" aria-label={t('Scale presets', 'Hazır ölçekler')}>
            {[1, 2, 4, 8, 16].map(n => (
              <button key={n} aria-pressed={scale === n} className={scale === n ? 'active' : ''}
                onClick={() => history.update({ scale: n })}>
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
      {view => <ImagePreview source={source} label={label} view={view} />}
    </Workbench>
  )
}
