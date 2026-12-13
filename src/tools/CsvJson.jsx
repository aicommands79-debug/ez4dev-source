import { useMemo } from 'react'
import { ArrowRightToLine } from 'lucide-react'
import Papa from 'papaparse'
import { useHistory } from '../useHistory.js'
import { Choices, DataInput, DataWorkbench, localize, Toggle } from './DataWorkbench.jsx'

const defaults = [
  ['frame', 'width', 'height'],
  ['idle', '32', '32'],
  ['run', '48', '32'],
  ['jump', '32', '48'],
]
const maxCells = 100000

function readTable({ source, separator, headers }) {
  const { data, errors } = Papa.parse(source, { delimiter: separator, skipEmptyLines: true })
  if (errors.length || !data.length) return { issue: 'csv' }
  const first = data[0]
  if (first.length * data.length > maxCells || (headers && first.join('').length * data.length > 4 * 1024 * 1024)) {
    return { issue: 'size' }
  }
  const invalid = data.findIndex(row => row.length !== first.length)
  if (invalid !== -1) return { issue: 'mismatch', index: invalid + 1 }
  if (headers && (first.some(name => !name.trim()) || new Set(first).size !== first.length)) {
    return { issue: 'headers' }
  }
  const rows = headers ? data.slice(1) : data
  const records = headers ? rows.map(row => Object.fromEntries(first.map((key, i) => [key, row[i]]))) : rows
  return { text: JSON.stringify(records, null, 2), count: rows.length }
}

function writeTable({ source, separator, headers, protect }) {
  let records
  try {
    records = JSON.parse(source, (_, value, info) =>
      typeof value === 'number' && info?.source && info.source !== String(value) ? info.source : value)
  } catch {
    return { issue: 'json' }
  }
  if (!Array.isArray(records) || !records.length) return { issue: 'array' }
  const arrays = Array.isArray(records[0])
  if (records.some(row => !row || typeof row !== 'object' || Array.isArray(row) !== arrays)) {
    return { issue: 'array' }
  }
  const fields = arrays ? [] : [...new Set(records.flatMap(row => Object.keys(row)))]
  const width = arrays ? records[0].length : fields.length
  if (!width) return { issue: 'array' }
  if (width * records.length > maxCells) return { issue: 'size' }
  if (arrays && records.some(row => row.length !== width)) return { issue: 'arrays' }
  const rows = arrays ? records : records.map(row =>
    fields.map(field => Object.hasOwn(row, field) ? row[field] : ''))
  if (rows.some(row => row.some(value => typeof value === 'object' && value !== null))) {
    return { issue: 'nested' }
  }
  if (headers && !arrays) rows.unshift(fields)
  // Avoid changing negative numeric literals while still escaping formulas.
  const escapeFormulae = protect && /^(?:[=+@\t\r]|-(?!\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$))/
  const text = Papa.unparse(rows, { delimiter: separator, escapeFormulae })
  return { text, count: records.length, arrays }
}

function convert(settings) {
  if (!settings.source.trim()) return {}
  if (settings.source.length > 1024 * 1024) return { issue: 'size' }
  return settings.toJSON ? readTable(settings) : writeTable(settings)
}

function example(toJSON, separator) {
  return toJSON ? Papa.unparse(defaults, { delimiter: separator, newline: '\n' })
    : readTable({ source: Papa.unparse(defaults), separator: ',', headers: true }).text
}

export default function CsvJson({ lang }) {
  const t = localize(lang)
  const history = useHistory({ source: example(true, ','), toJSON: true, separator: ',', headers: true, protect: true })
  const { source, toJSON, separator, headers, protect } = history.value
  const result = useMemo(() => convert(history.value), [history.value])
  const table = separator === '\t' ? 'TSV' : 'CSV'
  const issues = {
    csv: t('Check CSV quotes and delimiters.', 'CSV tırnaklarını ve ayırıcıları kontrol edin.'),
    mismatch: t('Unexpected field count in row ', 'Sütun sayısı uyuşmuyor. Satır ') + result.index + '.',
    headers: t('Use unique, nonempty column names.', 'Benzersiz ve boş olmayan sütun adları kullanın.'),
    json: t('Check your JSON syntax.', 'JSON sözdizimini kontrol edin.'),
    array: t('Use a nonempty array of objects or rows.', 'Nesneler veya satırlar içeren bir dizi girin.'),
    arrays: t('All arrays must have equal lengths.', 'Tüm satırların uzunluğu eşit olmalı.'),
    nested: t('Flatten nested arrays and objects before converting.', 'Önce iç içe dizileri ve nesneleri düzleştirin.'),
    size: t('Use shorter headers or a smaller table. Maximum 100,000 cells and 1,048,576 characters.', 'Daha kısa başlıklar veya küçük bir tablo deneyin. Sınır 100.000 hücre ve 1.048.576 karakter.'),
  }
  const changeMode = next => {
    if (next === toJSON) return
    history.update({ toJSON: next, source: source === example(toJSON, separator) ? example(next, separator) : source })
  }
  const changeSeparator = next => {
    const demo = toJSON && source === example(true, separator)
    history.update({ separator: next, source: demo ? example(true, next) : source })
  }
  const controls = <>
    <Choices label={t('Conversion', 'Dönüştürme')} options={[[true, table + ' → JSON'], [false, 'JSON → ' + table]]}
      value={toJSON} onChange={changeMode} />
    <DataInput lang={lang} history={history} label={t('Input', 'Girdi') + ' · ' + (toJSON ? table : 'JSON')}
      accept={toJSON ? '.csv,.tsv,.txt' : '.json,.txt'} invalid={!!result.issue} example={example(toJSON, separator)} />
    <label className="field label">{t('Delimiter', 'Ayırıcı')}
      <select data-tool-history value={separator} onChange={e => changeSeparator(e.target.value)}>
        <option value=",">{t('Comma', 'Virgül')} (,)</option>
        <option value=";">{t('Semicolon', 'Noktalı virgül')} (&#59;)</option>
        <option value={'\t'}>{t('Tab', 'Sekme')} (TSV)</option>
        <option value="|">{t('Pipe', 'Dikey çizgi')} (|)</option>
      </select>
    </label>
    <div>
      {result.arrays
        ? <p className="data-note">{t('Row arrays are written as supplied.', 'Satır dizileri olduğu gibi yazılır.')}</p>
        : <Toggle label={toJSON ? t('First row contains headers', 'İlk satırı başlık olarak kullan') : t('Write column names', 'Sütun adlarını yaz')}
          checked={headers} onChange={headers => history.update({ headers })} />}
      {!toJSON && <Toggle label={t('Escape spreadsheet formulas', 'Tablo formüllerini metin yap')}
        checked={protect} onChange={protect => history.update({ protect })} />}
    </div>
    <button className="btn" disabled={!result.text} onClick={() => history.update({ toJSON: !toJSON, source: result.text })}>
      <ArrowRightToLine size={16}/>{t('Use output as input', 'Çıktıyı girdi olarak kullan')}
    </button>
  </>
  return <DataWorkbench lang={lang} title={toJSON ? 'JSON' : table} history={history}
    meta={result.count != null && result.count + t(' rows', ' satır')} controls={controls}
    text={result.text} error={issues[result.issue]}
    mime={toJSON ? 'application/json' : table === 'TSV' ? 'text/tab-separated-values' : 'text/csv'}
    filename={'converted.' + (toJSON ? 'json' : table.toLowerCase())} />
}
