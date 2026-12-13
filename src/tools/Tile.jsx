import NumberField from '../NumberField.jsx'
import { useMemo } from 'react'
import { useHistory } from '../useHistory.js'
import { Workbench, useImage } from '../Workbench.jsx'
import { ImagePreview, PngOutput, dimensions, useImageKeys } from './imageTools.jsx'
import { river } from './imageDemos.js'

export default function Tile({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const demo = useMemo(river, [])
  const image = useImage(demo, lang)
  const history = useHistory({ columns: 3, rows: 3, guides: false })
  const { columns, rows, guides } = history.value
  const { source } = image
  const label = t('Tile preview', 'Döşeme önizlemesi')
  useImageKeys({ g: () => history.update(value => ({ guides: !value.guides })) })

  return (
    <Workbench lang={lang} image={image} title={label} meta={columns + ' × ' + rows}
      className="checker" history={history}
      preview={{ width: source && source.width * columns || 1, height: source && source.height * rows || 1 }}
      controls={<>
        <div className="field">
          <span className="label" id="repeat-label">{t('Grid size', 'Izgara boyutu')} <span className="muted font-normal">· 1–128</span></span>
          <div className="grid grid-cols-2 gap-3">
            <NumberField lang={lang} label={t('Columns', 'Sütun')} value={columns} max={128}
              onChange={(next, group) => history.update({ columns: next }, group)} stacked />
            <NumberField lang={lang} label={t('Rows', 'Satır')} value={rows} max={128}
              onChange={(next, group) => history.update({ rows: next }, group)} stacked />
          </div>
          <div className="segmented image-options" role="group" aria-labelledby="repeat-label">
            {[2, 3, 5, 7].map(n => (
              <button key={n} aria-pressed={columns === n && rows === n} className={columns === n && rows === n ? 'active' : ''}
                onClick={() => history.update({ columns: n, rows: n })}>
                {n} × {n}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label className="label image-guides">
            <input type="checkbox" checked={guides} onChange={event => history.update({ guides: event.target.checked })} />
            {t('Show seam guides', 'Birleşim çizgilerini göster')}
          </label>
          <p className="muted image-help">
            {t('Inspect edges at 100%. Guides stay out of the exported PNG.',
               'Kenarları %100 boyutta inceleyin. Çizgiler PNG dosyasına eklenmez.')}
          </p>
        </div>
        <div className="image-line">
          <span className="label">{t('Tile size', 'Karo boyutu')}</span>
          <span className="image-size">{dimensions(source)}</span>
        </div>
        <PngOutput image={image} columns={columns} rows={rows} suffix={columns + 'x' + rows} t={t} />
      </>}
    >
      {view => <ImagePreview source={source} label={label} columns={columns} rows={rows} guides={guides} view={view} />}
    </Workbench>
  )
}
