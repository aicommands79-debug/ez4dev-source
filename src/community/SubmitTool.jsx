import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Gate, State, dateText, errorText, useDraft, useRead } from './shared.jsx'
import { Back, Results, useMutation } from './Publishing.jsx'
import { toolUrl } from './ToolInfo.jsx'

const editable = status => status === 'draft' || status === 'rejected'

function Field({ name, title, hint, value, rows, max, error, change }) {
  const id = 'submission-' + name
  const props = {
    id, name, value, maxLength: max, required: name === 'title', 'aria-invalid': !!error,
    'aria-describedby': error ? id + '-error' : hint ? id + '-hint' : undefined,
    onChange: event => change(name, event.target.value),
  }
  return <div className="field">
    <label htmlFor={id}>{title}</label>
    {hint && <span className="muted text-sm" id={id + '-hint'}>{hint}</span>}
    {rows ? <textarea {...props} rows={rows}/> : <input {...props} type={name === 'url' ? 'url' : 'text'}/>}
    {error && <p className="error" role="alert" id={id + '-error'}>{error}</p>}
  </div>
}

function editorData(tool = {}) {
  const { title = '', summary = '', category = '', version = '', license = '', url = '',
    description = '', changelog = '', permissions = [], screenshots = [] } = tool
  return {title, summary, category, version, license, url, description, changelog,
    permissions: permissions.join('\n'), screenshots: screenshots.join('\n')}
}

const lines = value => value.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
const reviewFields = ['title','summary','description','category','version','license','url']

function Editor({ lang, tool, saved }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const [values, change, clear] = useDraft('tool:' + (tool?.id || 'new'), editorData(tool))
  const [invalid, setInvalid] = useState(null)
  const {run, busy, error} = useMutation()
  const messages = {
    missing: t('Complete this field to continue.', 'Devam etmek için bu alanı doldurun.'),
    link: t('Use a public HTTPS address with a domain name and no credentials.', 'Kullanıcı bilgisi içermeyen, alan adına sahip herkese açık bir HTTPS adresi girin.'),
    permissions: t('Use up to 12 lines of 80 characters each.', 'Her biri en fazla 80 karakter olan 12 satır girebilirsiniz.'),
    screenshots: t('Enter up to 6 valid HTTPS links, one per line.', 'Her satıra bir tane olmak üzere en fazla 6 geçerli HTTPS bağlantısı girin.'),
  }

  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const status = event.nativeEvent.submitter?.value === 'pending' ? 'pending' : 'draft'
    function fail(name, code) {
      setInvalid({ name, code })
      form.elements.namedItem(name).focus()
    }
    const fields = Object.fromEntries(Object.entries(values).map(([name, text]) => [name, text.trim()]))
    const missing = (status === 'draft' ? ['title'] : reviewFields).find(field => !fields[field])
    if (missing) return fail(missing, 'missing')
    if (fields.url && !toolUrl(fields.url)) return fail('url', 'link')
    fields.description = values.description
    fields.changelog = values.changelog
    fields.permissions = lines(fields.permissions)
    fields.screenshots = lines(fields.screenshots)
    if (fields.permissions.length > 12 || fields.permissions.some(item => item.length > 80)) {
      return fail('permissions', 'permissions')
    }
    if (fields.screenshots.length > 6 || fields.screenshots.some(url => !toolUrl(url))) {
      return fail('screenshots', 'screenshots')
    }
    setInvalid(null)
    run('save_tool', { ...fields, status, id: tool?.id }, result => {
      clear()
      saved(result.id, status)
    })
  }

  function field(name, title, max, rows, hint) {
    return <Field name={name} title={title} rows={rows} max={max} value={values[name]} hint={hint}
      error={invalid?.name === name ? messages[invalid.code] : null}
      change={(key, text) => {
        change({ ...values, [key]: text })
        if (invalid?.name === key) setInvalid(null)
      }}/>
  }

  return <form className="c-form c-panel" onSubmit={submit} noValidate>
    <h2>{tool ? t('Edit submission', 'Gönderiyi düzenle') : t('New submission', 'Yeni gönderi')}</h2>
    <p className="muted text-sm">{t(
      'A title is enough for a draft. Complete the details and declare any requested permissions before review. A moderator verifies the external link before publication.',
      'Taslak için başlık yeterlidir. İncelemeden önce bilgileri tamamlayın ve istenen izinleri belirtin. Yayından önce bir moderatör dış bağlantıyı doğrular.'
    )}</p>
    <fieldset className="c-form" disabled={busy}>
      {field('title', t('Title', 'Başlık'), 140)}
      {field('summary', t('Summary', 'Özet'), 300, 2)}
      {field('description', t('Description', 'Açıklama'), 12000, 6)}
      <div className="ct-fields">
        {field('category', t('Category', 'Kategori'), 48)}
        {field('version', t('Version', 'Sürüm'), 48)}
      </div>
      {field('license', t('License', 'Lisans'), 80)}
      {field('url', t('Tool URL (HTTPS)', 'Araç bağlantısı (HTTPS)'), 2048)}
      {field('permissions', t('Browser permissions', 'Tarayıcı izinleri'), 972, 3, t(
        'One permission and its purpose per line, up to 12. Leave empty if none are needed.',
        'Her satıra bir izin ve kullanım amacı yazın. En fazla 12 izin ekleyin. İzin gerekmiyorsa boş bırakın.'
      ))}
      {field('screenshots', t('Screenshot links (optional)', 'Ekran görüntüsü bağlantıları (isteğe bağlı)'), 12294, 3, t(
        'Up to six HTTPS links, one per line. Readers can open them in another tab.',
        'Her satıra bir tane olmak üzere en fazla altı HTTPS bağlantısı girin. Okuyucular bunları başka sekmede açabilir.'
      ))}
      {field('changelog', t('Changelog (optional)', 'Değişiklikler (isteğe bağlı)'), 4000, 3)}
      <div className="c-actions">
        <button className="btn" type="submit" value="draft">{t('Save draft', 'Taslağı kaydet')}</button>
        <button className="btn primary" type="submit" value="pending">{t('Send for review', 'İncelemeye gönder')}</button>
      </div>
    </fieldset>
    {busy && <p role="status">{t('Saving…', 'Kaydediliyor…')}</p>}
    {error && <p className="error" role="alert">{errorText(error, lang)}</p>}
  </form>
}

function Submissions({lang}) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const [params, setParams] = useSearchParams()
  const id = params.get('id')
  const [notice, setNotice] = useState('')
  const feedback = useRef(null)
  const [revision, setRevision] = useState(0)
  const request = useRead('mine', {id}, !!id)
  const states = {
    draft: t('Draft · Only you can open this draft.', 'Taslak · Bu taslağı yalnızca siz açabilirsiniz.'),
    pending: t('Under review · Editing is paused until a decision.', 'İncelemede · Karar verilene kadar düzenleme kapalı.'),
    rejected: t('Rejected · Edit your submission and send it for review again.', 'Reddedildi · Gönderiyi düzenleyip tekrar incelemeye gönderebilirsiniz.'),
    published: t('Published · Use the report action on the tool page to request removal.', 'Yayında · Kaldırma talebi için araç sayfasındaki bildirme seçeneğini kullanın.'),
    removed: t('Removed · This tool is no longer public.', 'Kaldırıldı · Bu araç artık herkese açık değil.'),
  }

  function saved(savedId, status) {
    setNotice(status)
    setRevision(value => value + 1)
    setParams(status === 'draft' ? {id: savedId} : {}, {replace:true})
    if (id && id === savedId) request.reload()
    feedback.current?.focus()
  }

  return <>
    <p tabIndex={-1} role="status" ref={feedback} className="ct-feedback">
      {notice === 'draft' && t('Draft saved.', 'Taslak kaydedildi.')}
      {notice === 'pending' && t('Submission received. It will stay private during review.', 'Gönderi alındı. İnceleme sırasında herkese kapalı kalacak.')}
    </p>
    <div className="ct-split">
      <div>
        {id ? <>
          <Link className="c-link ct-link" to="/submit-tool" onClick={() => setNotice('')}>{t('Start a new submission', 'Yeni gönderi oluştur')}</Link>
          <State request={request} lang={lang}>{rows => rows.length && editable(rows[0].status)
            ? <Editor key={id} tool={rows[0]} lang={lang} saved={saved}/>
            : <p className="c-state" role="status">{rows.length ? states[rows[0].status] : t('Submission unavailable.', 'Gönderiye ulaşılamıyor.')}</p>}
          </State>
        </> : <Editor lang={lang} saved={saved}/>}
      </div>
      <section className="ct-section" aria-labelledby="my-tools">
        <h2 id="my-tools">{t('My submissions', 'Gönderilerim')}</h2>
        <Results key={revision} lang={lang} action="mine" empty={t('No submissions yet.', 'Henüz gönderiniz yok.')}>
          {rows => <ul className="c-list">
            {rows.map(item => <li className="c-row ct-summary" key={item.id}>
              <h3>{item.title}</h3>
              <time className="c-meta" dateTime={item.created_at}>{dateText(item.created_at, lang)}</time>
              <p>{states[item.status]}</p>
              {editable(item.status) && <Link className="c-link ct-link" to={'?id=' + item.id}
                onClick={() => { setNotice(''); window.scrollTo(0, 0) }}>{t('Edit', 'Düzenle')}</Link>}
              {item.status === 'published' && <Link className="c-link ct-link" to={'/community/tools/' + encodeURIComponent(item.slug)}>
                {t('View tool', 'Aracı aç')}
              </Link>}
            </li>)}
          </ul>}
        </Results>
      </section>
    </div>
  </>
}

export function SubmitTool({lang}) {
  const tr = lang === 'tr'
  return <>
    <Back to="/community">{tr ? 'Topluluk' : 'Community'}</Back>
    <h1>{tr ? 'Araç gönder' : 'Submit a tool'}</h1>
    <Gate lang={lang}><Submissions lang={lang}/></Gate>
  </>
}
