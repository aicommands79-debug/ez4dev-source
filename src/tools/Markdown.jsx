import { useMemo, useState } from 'react'
import MarkdownIt from 'markdown-it'
import { useHistory } from '../useHistory.js'
import { Choices, DataInput, DataWorkbench, localize, Toggle } from './DataWorkbench.jsx'
import './dataMarkdown.css'

const example = [
  '# Forest Kit', '',
  'A **16 × 16** tile set for a small platformer.', '',
  '## Animation', '',
  '| Clip | Frames | FPS |', '| --- | ---: | ---: |', '| Idle | 4 | 6 |', '| Walk | 8 | 12 |', '',
  '> Set the texture filter to nearest.', '',
  '~~~js', 'player.play("walk")', '~~~',
].join('\n')

function renderMarkdown(source, breaks) {
  if (!source) return {}
  if (source.length > 128 * 1024) return { failed: true }
  try {
    // Only the escaped source view and the download use ordinary Markdown URLs.
    const md = new MarkdownIt({ html: false, breaks })
    const tokens = md.parse(source, {})
    const html = md.renderer.render(tokens, md.options, {})
    const escape = md.utils.escapeHtml
    const rules = md.renderer.rules
    rules.image = (items, i) => '<span class="md-image">[' + escape(items[i].content || '…') + ']</span>'
    rules.link_open = () => '<span class="md-link">'
    rules.link_close = () => '</span>'
    // Keep document headings inside the workbench's own heading hierarchy.
    rules.heading_open = (items, i) => '<h3 class="md-' + items[i].tag + '">'
    rules.heading_close = () => '</h3>'
    return { html, preview: md.renderer.render(tokens, md.options, {}) }
  } catch {
    return { failed: true }
  }
}

export default function Markdown({ lang }) {
  const t = localize(lang)
  const history = useHistory({ source: example, breaks: false })
  const { source, breaks } = history.value
  const [code, setCode] = useState(false)
  const result = useMemo(() => renderMarkdown(source, breaks), [source, breaks])
  const controls = <>
    <Choices label={t('View', 'Görünüm')} value={code} onChange={setCode}
      options={[[false, t('Preview', 'Önizleme')], [true, 'HTML']]} />
    <DataInput lang={lang} label="Markdown" history={history} rows={13} invalid={!!result.failed}
      accept=".md,.markdown,.txt" example={example} />
    <div className="field">
      <Toggle label={t('Keep single line breaks', 'Tek satır sonlarını koru')}
        checked={breaks} onChange={breaks => history.update({ breaks })} />
      <p className="data-note">{t(
        'Raw HTML is escaped. Links and images are inactive in the preview and preserved in the HTML export.',
        'Ham HTML metin olarak gösterilir. Bağlantılar ve görseller önizlemede devre dışıdır, HTML çıktısında korunur.'
      )}</p>
    </div>
  </>
  return <DataWorkbench lang={lang} title={code ? 'HTML' : t('Document', 'Belge')} history={history}
    meta={source.length + t(' chars', ' karakter')} controls={controls}
    text={result.html} filename="document.html" mime="text/html" copyLabel={t('Copy HTML', 'HTML kopyala')}
    error={result.failed && t('Try a shorter document, up to 131,072 characters.', 'En fazla 131.072 karakterlik bir metin deneyin.')}>
    {!code && result.preview
      ? <article className="data-report md-preview" dangerouslySetInnerHTML={{ __html: result.preview }} />
      : null}
  </DataWorkbench>
}
