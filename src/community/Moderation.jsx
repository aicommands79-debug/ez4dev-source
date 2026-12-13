import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Gate, dateText, errorText } from './shared.jsx'
import { Back, Results, useMutation } from './Publishing.jsx'
import { ToolInfo, toolUrl } from './ToolInfo.jsx'

function ReportedItem({ report, lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const {kind, target, reason} = report
  const types = {
    tool: t('Tool', 'Araç'), topic: t('Topic', 'Konu'),
    reply: t('Reply or comment', 'Yanıt veya yorum'), post: t('Article', 'Yazı'),
  }
  const available = target?.status === 'published'
  let href
  if (available) {
    if (kind === 'tool') href = '/community/tools/' + target.slug
    if (kind === 'post') href = '/blog/' + target.slug
    if (kind === 'topic') href = '/forum/' + target.id
    if (kind === 'reply') href = target.topic_id ? '/forum/' + target.topic_id : '/community/tools/' + target.tool_slug
  }
  return <>
    <h2>{types[kind]}{target?.title && ' · ' + target.title}</h2>
    <time className="c-meta" dateTime={report.created_at}>{dateText(report.created_at, lang)}</time>
    <h3>{t('Reason for reporting', 'Bildirim nedeni')}</h3>
    <p className="ct-preserve">{reason}</p>
    {available ? <>
      <details className="ct-details">
        <summary>{t('Inspect reported content', 'Bildirilen içeriği incele')}</summary>
        {kind === 'tool' ? <ToolInfo tool={target} lang={lang} review/> :
          <p className="ct-preserve">{target.body}</p>}
      </details>
      <Link className="c-link ct-link" to={href}>{t('Open public page', 'Herkese açık sayfayı aç')}</Link>
    </> : <p className="muted">{t('This content is no longer public.', 'Bu içerik artık herkese açık değil.')}</p>}
  </>
}

function Decision({ item, review, lang, complete }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const [decision, setDecision] = useState('')
  const [verified, setVerified] = useState(false)
  const [note, setNote] = useState('')
  const {run, error, busy} = useMutation()
  const approve = decision === 'published'
  const validLinks = !review || (toolUrl(item.url) && item.screenshots.every(toolUrl))
  const actions = {
    published: t('Approve and publish', 'Onayla ve yayımla'),
    rejected: t('Reject submission', 'Gönderiyi reddet'),
    resolved: t('Close report', 'Bildirimi kapat'),
    removed: t('Remove content', 'İçeriği kaldır'),
  }
  const choices = review ? ['published','rejected'] :
    item.target?.status === 'published' ? ['resolved','removed'] : ['resolved']
  const disabled = !decision || busy || (approve && (!verified || !validLinks))

  function submit(event) {
    event.preventDefault()
    if (disabled) return
    const resolve = decision === 'resolved'
    const fields = resolve ? { id: item.id } : {
      kind: review ? 'tool' : item.kind,
      target_id: review ? item.id : item.target_id,
      status: decision,
      ...(approve ? { verified, reviewed_url: item.url } : {}),
    }
    run(resolve ? 'resolve' : 'moderate', { ...fields, note }, () => complete(decision))
  }

  return <form onSubmit={submit} className="c-form ct-decision">
    <label className="field">{t('Decision', 'Karar')}
      <select value={decision} disabled={busy} onChange={e => { setDecision(e.target.value); setVerified(false) }}>
        <option value="">{t('Choose a decision', 'Karar seçin')}</option>
        {choices.map(key => <option key={key} value={key}>{actions[key]}</option>)}
      </select>
    </label>
    {approve && (validLinks ? <label className="ct-verify">
      <input type="checkbox" checked={verified} disabled={busy} onChange={e => setVerified(e.target.checked)}/>
      {t('I verified the destination, screenshot links and permission declarations.',
        'Hedef siteyi, ekran görüntüsü bağlantılarını ve izin beyanlarını doğruladım.')}
    </label> : <p role="alert" className="error">{t('Invalid links prevent publication.', 'Geçersiz bağlantılar yayını engelliyor.')}</p>)}
    {decision === 'removed' && <p className="muted">{t(
      'This hides the content from readers. Close the report separately after removal.',
      'Bu işlem içeriği okuyuculardan gizler. Kaldırdıktan sonra bildirimi ayrıca kapatın.'
    )}</p>}
    <label className="field">{t('Private moderation note (optional)', 'Özel moderasyon notu (isteğe bağlı)')}
      <textarea rows={2} maxLength={1000} value={note} disabled={busy} onChange={e => setNote(e.target.value)}/>
    </label>
    <div className="c-actions">
      <button type="submit" className="btn primary" disabled={disabled}>
        {actions[decision] || t('Confirm decision', 'Kararı onayla')}
      </button>
      {busy && <span role="status">{t('Saving…', 'Kaydediliyor…')}</span>}
    </div>
    {error && <p className="error" role="alert">{errorText(error, lang)}</p>}
  </form>
}

function Queue({lang, review}) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const [notice, setNotice] = useState('')
  const feedback = useRef(null)
  const notices = {
    published: t('Tool published.', 'Araç yayımlandı.'),
    rejected: t('Submission rejected.', 'Gönderi reddedildi.'),
    removed: t('Content removed. The report is still open.', 'İçerik kaldırıldı. Bildirim hâlâ açık.'),
    resolved: t('Report closed.', 'Bildirim kapatıldı.'),
  }
  return <div className="c-reading">
    <nav className="c-actions ct-queue" aria-label={t('Moderation sections', 'Moderasyon bölümleri')}>
      <Link to="/admin" className="btn" aria-current={review ? 'page' : undefined}>{t('Tool reviews', 'Araç incelemeleri')}</Link>
      <Link to="/admin?queue=reports" className="btn" aria-current={!review ? 'page' : undefined}>{t('Reports', 'Bildirimler')}</Link>
      <Link to="/admin/blog" className="btn">{t('Blog editor', 'Blog editörü')}</Link>
    </nav>
    <p className="ct-feedback" ref={feedback} tabIndex={-1} role="status">{notices[notice]}</p>
    <Results lang={lang} action={review ? 'pending' : 'reports'} empty={review
      ? t('No tools are awaiting review.', 'İnceleme bekleyen araç yok.')
      : t('No open reports.', 'Açık bildirim yok.')}>
      {(items, reload) => <ul className="ct-queue-list">
        {items.map(item => <li className="c-panel ct-section" key={item.id}>
          {review ? <>
            <h2>{item.title}</h2>
            <time className="c-meta" dateTime={item.created_at}>{dateText(item.created_at, lang)}</time>
            <ToolInfo tool={item} lang={lang} review/>
          </> : <ReportedItem report={item} lang={lang}/>}
          <Decision lang={lang} item={item} review={review} complete={decision => {
            setNotice(decision)
            feedback.current?.focus()
            reload()
          }}/>
        </li>)}
      </ul>}
    </Results>
  </div>
}

export function Moderation({lang}) {
  const [params] = useSearchParams()
  const review = params.get('queue') !== 'reports'
  return <>
    <Back to="/community">{lang === 'tr' ? 'Topluluk' : 'Community'}</Back>
    <h1>{lang === 'tr' ? 'Yönetim' : 'Moderation'}</h1>
    <Gate lang={lang} admin><Queue key={String(review)} lang={lang} review={review}/></Gate>
  </>
}
