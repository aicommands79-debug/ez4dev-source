import { useId, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Check, Plus, Search } from 'lucide-react'
import { Author, Gate, Markdown, Report, State, dateText, errorText, useDraft, useRead, useSession } from './shared.jsx'
import { Back, BodyField, Results, number, pageSize, useEntryMetadata, useMutation } from './Publishing.jsx'

const categories = {
  general: { en: 'General', tr: 'Genel' },
  tools: { en: 'Developer tools', tr: 'Geliştirici araçları' },
  web: { en: 'Web development', tr: 'Web geliştirme' },
  games: { en: 'Game development', tr: 'Oyun geliştirme' },
  feedback: { en: 'Site feedback', tr: 'Site geri bildirimi' },
}

function categoryLabel(key, lang) {
  return categories[key]?.[lang] || key
}

function Categories({ lang, all = false }) {
  return <>
    {all && <option value="">{lang === 'tr' ? 'Tüm kategoriler' : 'All categories'}</option>}
    {Object.keys(categories).map(key => <option key={key} value={key}>{categoryLabel(key, lang)}</option>)}
  </>
}

function Accepted({ lang }) {
  return <span className="pub-accepted"><Check size={16}/>{lang === 'tr' ? 'Kabul edilen yanıt' : 'Accepted answer'}</span>
}

export function Forum({ lang }) {
  const tr = lang === 'tr'
  const [params, setParams] = useSearchParams()
  const q = (params.get('q') || '').trim().slice(0, 120)
  const category = Object.hasOwn(categories, params.get('category')) ? params.get('category') : ''
  const sort = params.get('sort') === 'oldest' ? 'oldest' : 'recent'
  const filter = { q, category, sort }

  function apply(patch) {
    const next = new URLSearchParams()
    for (const [key, value] of Object.entries({ ...filter, ...patch })) {
      if (value && !(key === 'sort' && value === 'recent')) next.set(key, value)
    }
    setParams(next)
  }
  return <>
    <div className="c-head">
      <h1>Forum</h1>
      <Link to="/forum/new" className="btn primary"><Plus size={16}/>{tr ? 'Yeni konu' : 'New topic'}</Link>
    </div>
    <form role="search" className="pub-search" onSubmit={event => {
      event.preventDefault()
      apply({ q: new FormData(event.currentTarget).get('q').trim() })
    }}>
      <label className="field">{tr ? 'Konularda ara' : 'Search topics'}
        <input key={q} type="search" name="q" maxLength={120} defaultValue={q}/>
      </label>
      <label className="field">{tr ? 'Kategori' : 'Category'}
        <select value={category} onChange={event => apply({ category: event.target.value })}>
          <Categories lang={lang} all/>
        </select>
      </label>
      <label className="field">{tr ? 'Sıralama' : 'Sort by'}
        <select value={sort} onChange={event => apply({ sort: event.target.value })}>
          <option value="recent">{tr ? 'Son etkinlik' : 'Recent activity'}</option>
          <option value="oldest">{tr ? 'En eski' : 'Oldest first'}</option>
        </select>
      </label>
      <button type="submit" className="btn"><Search size={16}/>{tr ? 'Ara' : 'Search'}</button>
    </form>
    {(q || category) && <button className="btn mb-4" onClick={() => setParams({})}>{tr ? 'Filtreleri temizle' : 'Clear filters'}</button>}
    <Results lang={lang} action="topics" args={filter} empty={q || category
      ? (tr ? 'Eşleşen konu bulunamadı. Başka bir ifade veya kategori deneyin.' : 'No matching topics. Try another search or category.')
      : (tr ? 'Henüz konu yok. İlk tartışmayı başlatabilirsiniz.' : 'No topics yet. Start the first discussion.')}>
      {topics => <ul className="c-list">
        {topics.map(topic => <li className="c-row" key={topic.id}>
          <div className="c-meta">
            <Link className="c-link" to={'/forum?category=' + encodeURIComponent(topic.category)}>{categoryLabel(topic.category, lang)}</Link>
            {topic.accepted_reply_id && <Accepted lang={lang}/>}
          </div>
          <h2><Link className="pub-title" to={'/forum/' + topic.id} state={{ index:params.toString() }}>{topic.title}</Link></h2>
          <div className="c-meta">
            <Author author={topic.author} lang={lang}/>
            <span>{number(topic.reply_count, lang)} {tr ? 'yanıt' : Number(topic.reply_count) === 1 ? 'reply' : 'replies'}</span>
            <span>{tr ? 'Son etkinlik' : 'Last active'} · {dateText(topic.updated_at || topic.created_at, lang)}</span>
          </div>
        </li>)}
      </ul>}
    </Results>
  </>
}

export function NewTopic({ lang }) {
  return <div className="c-reading">
    <Back to="/forum">Forum</Back>
    <h1>{lang === 'tr' ? 'Yeni konu' : 'New topic'}</h1>
    <Gate lang={lang}><Compose lang={lang}/></Gate>
  </div>
}

function Compose({ lang, topic, tool, onSent }) {
  const tr = lang === 'tr'
  const first = !topic && !tool
  const navigate = useNavigate()
  const id = useId()
  const mutation = useMutation()
  const [value, setValue, clear] = useDraft(first ? 'forum-new' : 'reply-' + (topic || tool).id,
    first ? { title: '', category: 'general', body: '' } : { body: '' })
  const [invalid, setInvalid] = useState(false)

  function submit(event) {
    event.preventDefault()
    const args = first ? value : { body: value.body, ...(topic ? { topic_id: topic.id } : { tool_id: tool.id }) }
    if (!value.body.trim() || (first && !value.title.trim())) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    mutation.run(first ? 'create_topic' : 'reply', args, saved => {
      clear()
      if (first) navigate('/forum/' + saved.id, { replace: true })
      else onSent(saved)
    })
  }

  return <form className="c-form c-panel" onSubmit={submit} aria-busy={mutation.busy} aria-describedby={id}>
    {first && <>
      <label className="field">{tr ? 'Konu başlığı' : 'Topic title'}
        <input required maxLength={140} value={value.title} onChange={event => setValue({ ...value, title: event.target.value })}/>
      </label>
      <label className="field">{tr ? 'Kategori' : 'Category'}
        <select required value={value.category} onChange={event => setValue({ ...value, category: event.target.value })}>
          <Categories lang={lang}/>
        </select>
      </label>
    </>}
    <BodyField lang={lang} limit={first ? 20000 : 10000} rows={first ? 10 : 5}
      label={first ? (tr ? 'Konu metni' : 'Topic body') : tool ? (tr ? 'Yorumunuz' : 'Your comment') : (tr ? 'Yanıtınız' : 'Your reply')}
      value={value.body} onChange={body => setValue({ ...value, body })}/>
    <p className="muted text-sm" id={id}>{tr
      ? 'İçerik herkese açık olacak. Göndermeden önce kişisel bilgileri ve API anahtarlarını kaldırın.'
      : 'This will be public. Remove personal information and API keys before posting.'}</p>
    {invalid && <p role="alert" className="error">{tr ? 'Zorunlu alanları boş bırakmayın.' : 'Fill in all required fields.'}</p>}
    {mutation.error && <p role="alert" className="error">{errorText(mutation.error, lang)}</p>}
    <div className="c-actions">
      <button className="btn primary" disabled={mutation.busy} type="submit">
        {mutation.busy ? (tr ? 'Gönderiliyor…' : 'Posting…') : first ? (tr ? 'Konuyu yayımla' : 'Publish topic')
          : tool ? (tr ? 'Yorum gönder' : 'Post comment') : (tr ? 'Yanıt gönder' : 'Post reply')}
      </button>
      {first && <Link to="/forum" className="btn">{tr ? 'İptal' : 'Cancel'}</Link>}
    </div>
  </form>
}

export function Topic({ lang }) {
  const { topic } = useParams()
  const { state } = useLocation()
  const request = useRead('topic', { id: topic })
  useEntryMetadata(request.data, lang)
  const [announcement, setAnnouncement] = useState(null)
  const tr = lang === 'tr'
  return <div className="c-reading">
    <Back to={{ pathname:'/forum', search:state?.index }}>Forum</Back>
    {!request.data && <h1>{tr ? 'Forum konusu' : 'Forum topic'}</h1>}
    <span role="status" className="sr-only">{announcement?.id === topic && (announcement.accepted
      ? (tr ? 'Yanıt kabul edildi.' : 'Answer accepted.') : (tr ? 'Kabul kaldırıldı.' : 'Acceptance removed.'))}</span>
    <State request={request} lang={lang}>{entry => <>
      <article className="pub-entry">
        <h1>{entry.title}</h1>
        <div className="c-meta">
          <Link className="c-link" to={'/forum?category=' + encodeURIComponent(entry.category)}>{categoryLabel(entry.category, lang)}</Link>
          <Author author={entry.author} lang={lang}/>
          <time dateTime={entry.created_at}>{dateText(entry.created_at, lang)}</time>
        </div>
        <Markdown text={entry.body} lang={lang}/>
        <div className="c-actions">
          {entry.accepted_reply_id && <Link className="c-link" to={'?replies=' +
            (Math.floor((entry.accepted_reply_offset || 0) / pageSize) + 1) + '#reply-' + entry.accepted_reply_id}>
            {tr ? 'Kabul edilen yanıta git' : 'Go to accepted answer'}
          </Link>}
          <Report kind="topic" id={entry.id} lang={lang}/>
        </div>
      </article>
      <Replies key={entry.id} lang={lang} topic={entry} onAccepted={accepted => {
        setAnnouncement({ id: entry.id, accepted })
        request.reload()
      }}/>
    </>}</State>
  </div>
}

export function Replies({ lang, topic, tool, onAccepted }) {
  const tr = lang === 'tr'
  const session = useSession()
  const mutation = useMutation()
  const [sent, setSent] = useState(null)
  const { hash } = useLocation()
  const [params, setParams] = useSearchParams()
  const [added, setAdded] = useState(0)
  const target = topic ? { topic_id: topic.id } : { tool_id: tool.id }
  const isOwner = !!session.user && topic?.author_id === session.user.id
  const jumpTo = hash.startsWith('#reply-') ? hash.slice(1) : null

  function afterPost(saved) {
    setSent(saved.id)
    const next = new URLSearchParams(params)
    const count = (topic || tool).reply_count
    if (count != null) next.set('replies', String(Math.floor((Number(count) + added) / pageSize) + 1))
    setAdded(previous => previous + 1)
    setParams(next, { replace: true })
  }

  return <section className="pub-replies">
    <h2>{tool ? (tr ? 'Yorumlar' : 'Comments') : (tr ? 'Yanıtlar' : 'Replies')}</h2>
    <Results lang={lang} action="replies" args={target} pageKey="replies" key={sent}
      jumpTo={jumpTo || (sent ? 'reply-' + sent : null)}
      empty={tool ? (tr ? 'Henüz yorum yok.' : 'No comments yet.') : (tr ? 'Henüz yanıt yok.' : 'No replies yet.')}>
      {items => <ol className="c-list">
        {items.map(reply => {
          const accepted = topic?.accepted_reply_id === reply.id
          return <li className="c-row pub-response" id={'reply-' + reply.id} tabIndex={-1} key={reply.id}>
            <div className="c-meta">
              <h3><Author author={reply.author} lang={lang}/></h3>
              <time dateTime={reply.created_at}>{dateText(reply.created_at, lang)}</time>
              {accepted && <Accepted lang={lang}/>}
            </div>
            <Markdown text={reply.body} lang={lang} level={4}/>
            <div className="c-actions">
              {isOwner && <button type="button" className="btn" disabled={mutation.busy}
                onClick={() => mutation.run('accept', { topic_id: topic.id, reply_id: accepted ? null : reply.id }, () => onAccepted(!accepted))}>
                {accepted ? (tr ? 'Kabulü kaldır' : 'Unaccept answer') : (tr ? 'Yanıtı kabul et' : 'Accept answer')}
              </button>}
              <Report kind="reply" id={reply.id} lang={lang}/>
            </div>
          </li>
        })}
      </ol>}
    </Results>
    {mutation.error && <p className="error" role="alert">{errorText(mutation.error, lang)}</p>}
    <p role="status" className="pub-confirm">{sent && (tool ? (tr ? 'Yorumunuz yayımlandı.' : 'Comment posted.') : (tr ? 'Yanıtınız yayımlandı.' : 'Reply posted.'))}</p>
    <Gate lang={lang}>
      <Compose lang={lang} tool={tool} topic={topic} key={(topic || tool).id} onSent={afterPost}/>
    </Gate>
  </section>
}
