import { useEffect, useState } from 'react'
import { useHistory } from '../useHistory.js'
import { Choices, DataInput, DataWorkbench, localize } from './DataWorkbench.jsx'
import './dataRegex.css'

const example = {
  pattern: '(?<key>[a-z]+)=(?<value>\\d+)',
  flags: 'g',
  source: 'player x=64 y=80 hp=100\nenemy  x=42 y=12 hp=50',
  replacement: '$<key>: $<value>',
}

function useRegex(settings) {
  const [result, setResult] = useState({})
  useEffect(() => {
    if (!settings.pattern) return
    let worker, timeout
    function stop() {
      clearTimeout(timeout)
      worker?.terminate()
    }
    function finish(data) {
      stop()
      setResult({ settings, ...data })
    }
    const debounce = setTimeout(() => {
      try {
        worker = new Worker(new URL('./dataRegex.worker.js', import.meta.url), { type: 'module' })
        worker.onmessage = event => finish(event.data)
        worker.onerror = () => finish({ issue: 'worker' })
        worker.postMessage(settings)
        timeout = setTimeout(() => finish({ issue: 'timeout' }), 1500)
      } catch {
        finish({ issue: 'worker' })
      }
    }, 120)
    return () => { clearTimeout(debounce); stop() }
  }, [settings])
  if (!settings.pattern) return {}
  return result.settings === settings ? result : { pending: true }
}

function MatchList({ t, source, matches }) {
  const visible = matches.slice(0, 100)
  const highlighted = []
  let cursor = 0
  for (const { index, text } of visible) {
    highlighted.push(source.slice(cursor, index), <mark key={index}>{text || '∅'}</mark>)
    cursor = index + text.length
  }
  return <div className="data-report data-regex">
    <pre>{highlighted}{source.slice(cursor)}</pre>
    {!matches.length && <p className="muted">{t('No matches.', 'Eşleşme yok.')}</p>}
    {matches.length > visible.length && <p className="muted">{t(
      'Showing the first 100 matches. Download JSON for all results.',
      'İlk 100 eşleşme gösteriliyor. Tüm sonuçlar için JSON indirin.'
    )}</p>}
    <ol>{visible.map(({ index, text, groups, named }, i) =>
      <li key={index}>
        <p className="muted">#{i + 1} · {t('Index', 'Dizin')} {index}</p>
        <pre>{text || t('Empty match', 'Boş eşleşme')}</pre>
        {groups.map((value, n) => <pre key={n}><b>${n + 1}</b> {value ?? '—'}</pre>)}
        {Object.entries(named || {}).map(([key, value]) => <pre key={key}><b>{'$<' + key + '>'}</b> {value ?? '—'}</pre>)}
      </li>)}</ol>
  </div>
}

export default function Regex({ lang }) {
  const t = localize(lang)
  const history = useHistory(example)
  const { flags, source } = history.value
  const [replace, setReplace] = useState(false)
  const { matches, replaced, issue, pending } = useRegex(history.value)
  const options = [
    ['g', t('Global', 'Tümü')], ['i', t('Ignore case', 'Harf boyutunu yoksay')],
    ['m', t('Multiline', 'Çok satır')], ['s', t('Dot matches newlines', 'Nokta satır sonuyla eşleşir')],
    ['u', 'Unicode'], ['y', t('Sticky', 'Yapışkan')],
  ]
  const issues = {
    timeout: t('Time limit exceeded. Simplify the pattern.', 'Süre aşıldı. Deseni sadeleştirin.'),
    pattern: t('Invalid JavaScript pattern. Check escapes, groups and flags.', 'Geçersiz JavaScript deseni. Kaçışları, grupları ve bayrakları kontrol edin.'),
    count: t('Too many matches or groups. Try fewer than 5,000 matches.', 'Çok fazla eşleşme veya grup var. 5.000’den az eşleşme deneyin.'),
    size: t('Input or captures too large. Shorten the pattern, text or replacement.', 'Girdi veya gruplar çok büyük. Deseni, metni veya yeni değeri kısaltın.'),
    worker: t('Could not start the worker. Reload and try again.', 'İşlem başlatılamadı. Sayfayı yenileyip tekrar deneyin.'),
  }
  const controls = <>
    <DataInput lang={lang} label={t('Pattern', 'Desen')} history={history} rows={0} name="pattern"
      placeholder="(\\w+)" invalid={issue === 'pattern' || issue === 'timeout'} example={example.pattern} />
    <fieldset className="field data-flags">
      <legend className="label">{t('Flags', 'Bayraklar')}</legend>
      <div className="data-flag-grid">
        {options.map(([flag, label]) => {
          const active = flags.includes(flag)
          return <button className={'btn' + (active ? ' active' : '')} key={flag} title={label}
            aria-label={flag + ' · ' + label} aria-pressed={active}
            onClick={() => history.update({ flags: active ? flags.replace(flag, '') : flags + flag })}>{flag}</button>
        })}
      </div>
      <span className="data-note">{options.filter(([flag]) => flags.includes(flag)).map(([, label]) => label).join(' · ') ||
        t('First match only', 'Yalnızca ilk eşleşme')}</span>
    </fieldset>
    <DataInput lang={lang} label={t('Test text', 'Test metni')} history={history} rows={4}
      accept=".txt,.json,.csv,.md,text/*" example={example.source} />
    <Choices label={t('Result', 'Sonuç')} value={replace} onChange={setReplace}
      options={[[false, t('Matches', 'Eşleşmeler')], [true, t('Replace', 'Değiştir')]]} />
    {replace && <DataInput lang={lang} label={t('Replacement', 'Yeni değer')} history={history}
      rows={2} name="replacement" example={example.replacement} />}
  </>
  const text = replace ? replaced : JSON.stringify(matches, null, 2)
  return <DataWorkbench lang={lang} history={history} controls={controls}
    title={replace ? t('New text', 'Yeni metin') : t('Matches', 'Eşleşmeler')}
    meta={matches && matches.length + t(' found', ' sonuç')}
    filename={replace ? 'replaced.txt' : 'matches.json'} mime={replace ? 'text/plain' : 'application/json'}
    copyLabel={replace ? t('Copy text', 'Metni kopyala') : t('Copy JSON', 'JSON kopyala')}
    busy={pending} text={text}
    error={issues[issue] || (replace && replaced === null && t('Replacement too large.', 'Yeni metin çok büyük.'))}>
    {!history.value.pattern ? <p className="zoom-empty muted">{t('Enter a pattern.', 'Desen girin.')}</p>
      : !replace && matches ? <MatchList t={t} source={source} matches={matches} />
      : text === '' ? <p className="zoom-empty muted">{t('Result is empty.', 'Sonuç boş.')}</p> : null}
  </DataWorkbench>
}
