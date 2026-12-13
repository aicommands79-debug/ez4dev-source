import { useMemo } from 'react'
import { ArrowUpDown } from 'lucide-react'
import { diffLines } from 'diff'
import { useHistory } from '../useHistory.js'
import { Choices, DataInput, DataWorkbench, localize, Toggle } from './DataWorkbench.jsx'
import './dataDiff.css'

const original = '{\n  "scene": "forest",\n  "speed": 3,\n  "lives": 2\n}'
const revised = '{\n  "scene": "forest",\n  "speed": 5,\n  "lives": 3,\n  "music": true\n}'

function normalize(source) {
  const value = JSON.parse(source, (_, entry, info) => {
    if (typeof entry === 'number' && !Number.isSafeInteger(entry) && info?.source && JSON.rawJSON) {
      return JSON.rawJSON(info.source)
    }
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return entry
    return Object.fromEntries(Object.keys(entry).sort().map(key => [key, entry[key]]))
  })
  return JSON.stringify(value, null, 2)
}

function compare({ source, revised, json, trim, ignoreCase, changes }) {
  if (source.length + revised.length > 1024 * 1024) return { issue: 'size' }
  if (json) {
    try { source = normalize(source) } catch { return { issue: 'source' } }
    try { revised = normalize(revised) } catch { return { issue: 'revised' } }
  }
  const chunks = diffLines(source, revised, {
    stripTrailingCr: true, ignoreWhitespace: !json && trim, ignoreCase: !json && ignoreCase,
    timeout: 175, maxEditLength: 3000,
  })
  if (!chunks) return { issue: 'size' }
  let added = 0, removed = 0, left = 0, right = 0
  const rows = []
  const lines = []
  for (const chunk of chunks) {
    const sign = chunk.added ? '+' : chunk.removed ? '-' : ' '
    if (chunk.added) added += chunk.count
    if (chunk.removed) removed += chunk.count
    const values = chunk.value.replace(/\n$/, '').split('\n')
    for (const value of values) {
      if (!chunk.added) left++
      if (!chunk.removed) right++
      if (changes && sign === ' ') continue
      lines.push(sign + ' ' + value)
      if (rows.length < 1500) {
        rows.push({ sign, value, left: chunk.added ? '' : left, right: chunk.removed ? '' : right })
      }
    }
  }
  return { rows, added, removed, text: lines.join('\n'), truncated: lines.length > rows.length }
}

export default function Diff({ lang }) {
  const t = localize(lang)
  const history = useHistory({ source: original, revised, json: false, trim: false, ignoreCase: false, changes: false })
  const settings = history.value
  const { json, changes, trim, ignoreCase } = settings
  const result = useMemo(() => compare(settings), [settings])
  const issues = {
    size: t('Comparison too large. Try a shorter section.', 'Karşılaştırma çok büyük. Daha kısa bir bölüm deneyin.'),
    source: t('Invalid JSON in the original text.', 'İlk metindeki JSON geçersiz.'),
    revised: t('Invalid JSON in the revised text.', 'Yeni metindeki JSON geçersiz.'),
  }
  const common = { history, lang, accept: '.txt,.json,.js,.css,.md,.csv,.xml,text/*', rows: 5 }
  const identical = !result.issue && !result.added && !result.removed
  const summary = identical ? t('No changes', 'Fark yok') : '+' + result.added + ' / −' + result.removed
  const controls = <>
    <Choices label={t('Compare as', 'Karşılaştırma biçimi')} value={json} onChange={json => history.update({ json })}
      options={[[false, t('Text', 'Metin')], [true, t('Sorted JSON', 'Sıralı JSON')]]} />
    <DataInput {...common} label={t('Original', 'İlk metin')} example={original} invalid={result.issue === 'source'} />
    <DataInput {...common} label={t('Revised', 'Yeni metin')} name="revised" example={revised} invalid={result.issue === 'revised'} />
    <button className="btn" onClick={() => history.update({ source: settings.revised, revised: settings.source })}>
      <ArrowUpDown size={16}/>{t('Swap texts', 'Metinleri değiştir')}
    </button>
    <div>
      {!json && <>
        <Toggle label={t('Ignore leading and trailing spaces', 'Satır başı ve sonu boşluklarını yoksay')}
          checked={trim} onChange={trim => history.update({ trim })} />
        <Toggle label={t('Ignore case', 'Büyük ve küçük harf farkını yoksay')}
          checked={ignoreCase} onChange={ignoreCase => history.update({ ignoreCase })} />
      </>}
      <Toggle label={t('Show changes only', 'Yalnızca farkları göster')}
        checked={changes} onChange={changes => history.update({ changes })} />
    </div>
  </>
  return <DataWorkbench lang={lang} title={t('Line changes', 'Satır farkları')} history={history}
    meta={!result.issue && summary} controls={controls} filename="changes.txt"
    text={result.text || undefined} error={issues[result.issue]}>
    {identical && <p className="zoom-empty data-note">{t('The texts match with these settings.', 'Bu ayarlara göre metinler aynı.')}</p>}
    <div className="line-changes">
      {result.rows?.map(({ left, right, sign, value }, i) =>
        <div key={i} className="delta-line" data-sign={sign}>
          <span>{left}</span><span>{right}</span><b>{sign}</b><span>{value}</span>
        </div>)}
    </div>
    {result.truncated && <p className="zoom-empty data-note">
      {t('Showing 1,500 lines. Copy or download for the full comparison.', 'İlk 1.500 satır gösteriliyor. Tüm karşılaştırmayı kopyalayın veya indirin.')}
    </p>}
  </DataWorkbench>
}
