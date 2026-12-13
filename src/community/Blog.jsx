import { useId, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { Author, Gate, Markdown, Report, State, dateText, errorText, useDraft, useRead, useSession } from './shared.jsx'
import { Back, BodyField, Results, useEntryMetadata, useMutation } from './Publishing.jsx'

const states = {
  draft: { en: 'Draft', tr: 'Taslak' },
  scheduled: { en: 'Scheduled', tr: 'Planlandı' },
  published: { en: 'Published', tr: 'Yayımlandı' },
  removed: { en: 'Removed', tr: 'Kaldırıldı' },
}

function Byline({ post, lang }) {
  return <div className="c-meta">
    <Author author={post.author} lang={lang}/>
    <time dateTime={post.published_at}>{dateText(post.published_at, lang)}</time>
    {post.tags.map(tag => <Link key={tag} className="c-link" to={'/blog?tag=' + encodeURIComponent(tag)}>#{tag}</Link>)}
  </div>
}

export function Blog({ lang }) {
  const tr = lang === 'tr'
  const { admin } = useSession()
  const [params] = useSearchParams()
  const tag = (params.get('tag') || '').trim().slice(0, 48)
  return <div className="c-reading">
    <div className="c-head">
      <h1>Blog</h1>
      {admin && <Link to="/admin/blog" className="btn">{tr ? 'Yazıları yönet' : 'Manage articles'}</Link>}
    </div>
    {tag && <div className="c-actions mb-4">
      <span className="c-meta">#{tag}</span>
      <Link to="/blog" className="btn">{tr ? 'Tüm yazılar' : 'All articles'}</Link>
    </div>}
    <Results lang={lang} action="posts" args={{ lang, category: tag }} empty={tag
      ? (tr ? 'Bu etikete sahip yazı yok.' : 'No articles with this tag.')
      : (tr ? 'Henüz Türkçe yazı yayımlanmadı.' : 'No articles have been published in English yet.')}>
      {posts => <ul className="c-list">
        {posts.map(post => <li className="c-row" key={post.id}>
          <h2><Link className="pub-title" to={'/blog/' + encodeURIComponent(post.slug)}
            state={{ index:params.toString() }}>{post.title}</Link></h2>
          <p>{post.summary}</p>
          <Byline post={post} lang={lang}/>
        </li>)}
      </ul>}
    </Results>
  </div>
}

export function Article({ lang }) {
  const { slug } = useParams()
  const { state } = useLocation()
  const { admin } = useSession()
  const request = useRead('post', { slug })
  useEntryMetadata(request.data, lang)
  return <div className="c-reading">
    <Back to={{ pathname: '/blog', search: state?.index }}>Blog</Back>
    {!request.data && <h1>{lang === 'tr' ? 'Blog yazısı' : 'Blog article'}</h1>}
    <State lang={lang} request={request}>{post => <article className="pub-entry">
      <h1 lang={post.lang}>{post.title}</h1>
      <p lang={post.lang} className="pub-summary">{post.summary}</p>
      <Byline post={post} lang={lang}/>
      <div lang={post.lang}><Markdown lang={lang} text={post.body}/></div>
      <div className="c-actions">
        <Report key={post.id} kind="post" id={post.id} lang={lang}/>
        {admin && <Link className="c-link" to={'/admin/blog?id=' + post.id}>{lang === 'tr' ? 'Yazıyı düzenle' : 'Edit article'}</Link>}
      </div>
    </article>}</State>
  </div>
}

function localTime(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  return new Date(date.valueOf() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

function EditForm({ lang, post }) {
  const tr = lang === 'tr'
  const id = useId()
  const navigate = useNavigate()
  const mutation = useMutation()
  const [issue, setIssue] = useState(null)
  const [fields, setFields, clear] = useDraft('editor-' + (post?.id || 'new'), {
    title: post?.title ?? '', body: post?.body ?? '', summary: post?.summary ?? '',
    tags: post?.tags.join(', ') ?? '', lang: post?.lang || lang, status: post?.status || 'draft',
    when: post?.status === 'scheduled' ? localTime(post.published_at) : '',
  })
  function change(key) {
    return {
      value: fields[key],
      onChange: event => { setIssue(null); setFields({ ...fields, [key]: event.target.value }) },
    }
  }

  const errors = {
    tags: tr ? 'En fazla 12 etiket girin. Her etiket en fazla 48 karakter olabilir.' : 'Use up to 12 tags, at most 48 characters each.',
    when: tr ? 'İleri bir tarih ve saat seçin.' : 'Choose a future date and time.',
    required: tr ? 'Zorunlu alanları boş bırakmayın.' : 'Fill in all required fields.',
  }
  const actions = {
    draft: tr ? 'Taslağı kaydet' : 'Save draft',
    scheduled: tr ? 'Yayını planla' : 'Schedule article',
    published: tr ? 'Şimdi yayımla' : 'Publish now',
  }
  const draft = fields.status === 'draft'
  const schedule = fields.status === 'scheduled'
  function submit(event) {
    event.preventDefault()
    const { title, body, lang: language, summary, status, when } = fields
    const tags = [...new Set(fields.tags.split(',').map(tag => tag.trim()).filter(Boolean))]
    if (!title.trim() || (!draft && !(summary.trim() && body.trim()))) return setIssue('required')
    if (tags.length > 12 || tags.some(tag => tag.length > 48)) return setIssue('tags')
    const date = new Date(when)
    if (schedule && !(date > new Date())) return setIssue('when')
    setIssue(null)
    mutation.run('save_post', {
      ...(post && { id:post.id }), title, body, summary, tags, lang:language, status,
      ...(schedule && { published_at:date.toISOString() }),
    }, () => {
      clear()
      navigate('/admin/blog', { replace:true, state:{ saved:status } })
    })
  }
  return <form className="c-form c-panel" onSubmit={submit} aria-busy={mutation.busy}>
    <label className="field">{tr ? 'Yazı dili' : 'Article language'}
      <select {...change('lang')}>
        <option value="en">{tr ? 'İngilizce' : 'English'}</option>
        <option value="tr">{tr ? 'Türkçe' : 'Turkish'}</option>
      </select>
    </label>
    <label className="field">{tr ? 'Başlık' : 'Title'}<input required maxLength={140} {...change('title')}/></label>
    <label className="field">{tr ? 'Özet' : 'Summary'}<textarea required={!draft} rows={3} maxLength={300} {...change('summary')}/></label>
    <BodyField lang={lang} label={tr ? 'Yazı metni' : 'Article body'} rows={14} limit={100000} required={!draft}
      value={fields.body} onChange={body => { setIssue(null); setFields({ ...fields, body }) }}/>
    <p className="muted text-sm">{tr
      ? 'Kaynaklara, araçlara veya forum konularına Markdown bağlantılarıyla atıf yapın.'
      : 'Use Markdown links for sources, related tools and forum topics.'}</p>
    <label className="field">{tr ? 'Etiketler (virgülle ayırın)' : 'Tags (comma separated)'}
      <input maxLength={600} {...change('tags')}/>
    </label>
    <label className="field">{tr ? 'Yayın durumu' : 'Publication status'}
      <select {...change('status')}>
        {Object.keys(actions).map(key => <option key={key} value={key}>{actions[key]}</option>)}
      </select>
    </label>
    {schedule && <label className="field">{tr ? 'Yayın zamanı' : 'Publication time'}
      <input type="datetime-local" required aria-describedby={id} {...change('when')}/>
      <span className="c-meta" id={id}>{tr ? 'Yerel saat' : 'Local time'} · {Intl.DateTimeFormat().resolvedOptions().timeZone}</span>
    </label>}
    {post?.status === 'published' && fields.status !== 'published' && <p role="status">
      {tr ? 'Bu değişiklik yazıyı yayından kaldırır.' : 'This change takes the article off the public blog.'}
    </p>}
    {issue && <p role="alert" className="error">{errors[issue]}</p>}
    {mutation.error && <p role="alert" className="error">{errorText(mutation.error,lang)}</p>}
    <div className="c-actions">
      <button type="submit" className="btn primary" disabled={mutation.busy}>
        {mutation.busy ? (tr ? 'Kaydediliyor…' : 'Saving…') : actions[fields.status]}
      </button>
      <Link to="/admin/blog" className="btn">{tr ? 'Geri dön' : 'Back to articles'}</Link>
    </div>
  </form>
}

function EditorContent({ lang }) {
  const tr = lang === 'tr'
  const [params] = useSearchParams()
  const { state } = useLocation()
  const id = params.get('id')
  const request = useRead('editor', { id }, !!id)
  if (id) return <State request={request} lang={lang}>{rows => {
    const row = rows.find(entry => entry.id === id)
    return row && row.status !== 'removed'
      ? <EditForm key={row.id} lang={lang} post={row}/>
      : <div className="c-state" role="status">{errorText('not_found', lang)}</div>
  }}</State>
  if (params.has('new')) return <EditForm lang={lang}/>
  const saved = states[state?.saved]?.[lang]
  return <>
    <div className="c-head mb-4">
      <Link to="/admin/blog?new=1" className="btn primary"><Plus size={16}/>{tr ? 'Yeni yazı' : 'New article'}</Link>
      {saved && <span role="status">{tr ? 'Yazı kaydedildi' : 'Article saved'} · {saved}</span>}
    </div>
    <Results lang={lang} action="editor" args={{}} empty={tr ? 'Henüz yazı yok.' : 'No articles yet.'}>
      {posts => <ul className="c-list">
        {posts.map(post => <li key={post.id} className="c-row">
          <h2 lang={post.lang}>{post.title}</h2>
          <div className="c-meta">
            <span>{post.lang.toUpperCase()} · {states[post.status]?.[lang]}</span>
            {post.published_at && <time dateTime={post.published_at}>{new Date(post.published_at).toLocaleString(lang)}</time>}
            <Author author={post.author} lang={lang}/>
          </div>
          <div className="c-actions">
            {post.status !== 'removed' && <Link to={'/admin/blog?id=' + post.id} className="btn">{tr ? 'Düzenle' : 'Edit'}</Link>}
            {post.status === 'published' && <Link className="c-link" to={'/blog/' + encodeURIComponent(post.slug)}>
              {tr ? 'Yazıyı aç' : 'Read article'}
            </Link>}
          </div>
        </li>)}
      </ul>}
    </Results>
  </>
}

export function Editor({ lang }) {
  const [params] = useSearchParams()
  const tr = lang === 'tr'
  const editing = params.has('id') || params.has('new')
  return <div className="c-reading">
    <Back to={editing ? '/admin/blog' : '/admin'}>{editing ? (tr ? 'Yazılar' : 'Articles') : (tr ? 'Yönetim' : 'Moderation')}</Back>
    <h1>{editing ? (tr ? 'Yazı editörü' : 'Article editor') : (tr ? 'Blog yönetimi' : 'Manage articles')}</h1>
    <Gate lang={lang} admin><EditorContent lang={lang}/></Gate>
  </div>
}
