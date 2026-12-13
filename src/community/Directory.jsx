import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, Search } from 'lucide-react'
import { Report, State, useRead } from './shared.jsx'
import { Replies } from './Forum.jsx'
import { Back, Results, useEntryMetadata } from './Publishing.jsx'
import { Byline, ToolInfo } from './ToolInfo.jsx'

export { SubmitTool } from './SubmitTool.jsx'

export function Community({ lang }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const [params, setParams] = useSearchParams()
  const q = (params.get('q') || '').slice(0, 120)
  const category = (params.get('category') || '').slice(0, 48)
  const sort = params.get('sort') === 'oldest' ? 'oldest' : 'recent'

  function update(changes) {
    const next = { q, category, sort: sort === 'recent' ? '' : sort, ...changes }
    setParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value)))
  }

  return <>
    <div className="c-head">
      <h1>{t('Community', 'Topluluk')}</h1>
      <div className="c-actions">
        <Link className="btn" to="/forum">{t('Forum discussions', 'Forum konuları')}</Link>
        <Link className="btn primary" to="/submit-tool">{t('Submit a tool', 'Araç gönder')}</Link>
      </div>
    </div>
    <p className="muted ct-intro">{t(
      'Find tools shared by developers or ask a question in the forum. Community tools run on external sites.',
      'Geliştiricilerin paylaştığı araçları keşfedin veya forumda soru sorun. Topluluk araçları harici sitelerde çalışır.'
    )}</p>
    <section className="ct-section" aria-labelledby="ct-title">
      <h2 id="ct-title">{t('Published tools', 'Yayımlanan araçlar')}</h2>
      <form role="search" className="ct-search" onSubmit={event => {
        event.preventDefault()
        update({ q: event.currentTarget.elements.query.value.trim() })
      }}>
        <input key={q} defaultValue={q} maxLength={120} type="search" name="query" autoComplete="off"
          aria-label={t('Search community tools', 'Topluluk araçlarında ara')}
          placeholder={t('Search community tools', 'Topluluk araçlarında ara') + '…'}/>
        <button className="btn" type="submit"><Search size={16}/>{t('Search', 'Ara')}</button>
        <select value={sort} aria-label={t('Sort by publication date', 'Yayın tarihine göre sırala')}
          onChange={e => update({ sort: e.target.value === 'recent' ? '' : e.target.value })}>
          <option value="recent">{t('Newest first', 'Önce en yeni')}</option>
          <option value="oldest">{t('Oldest first', 'Önce en eski')}</option>
        </select>
      </form>
      {(q || category) && <div className="c-actions">
        {category && <span className="c-meta">{t('Category', 'Kategori')} · {category}</span>}
        <button className="btn" onClick={() => setParams({})}>{t('Clear filters', 'Filtreleri temizle')}</button>
      </div>}
      <Results lang={lang} action="tools" args={{q,category,sort}} empty={q || category
        ? t('No matching tools. Try another search or clear the filters.', 'Eşleşen araç yok. Başka bir arama yapın veya filtreleri temizleyin.')
        : t('No community tools have been published yet.', 'Henüz topluluk aracı yayımlanmadı.')}>
        {rows => <ul className="c-list">
          {rows.map(tool => <li key={tool.id} className="c-row ct-summary">
            <h3><Link className="ct-title-link" state={{directory: params.toString()}}
              to={'/community/tools/' + encodeURIComponent(tool.slug)}>{tool.title}<ArrowRight size={17}/></Link></h3>
            <p>{tool.summary}</p>
            <div className="c-actions">
              <Byline tool={tool} lang={lang}/>
              <button className="ct-category" onClick={() => update({ category: tool.category })}>
                {tool.category}
              </button>
            </div>
          </li>)}
        </ul>}
      </Results>
    </section>
  </>
}

export function CommunityTool({ lang }) {
  const tr = lang === 'tr'
  const { slug } = useParams()
  const { state } = useLocation()
  const request = useRead('tool', { slug })
  useEntryMetadata(request.data, lang)
  return <div className="c-reading">
    <Back to={{pathname:'/community', search: state?.directory}}>
      {tr ? 'Topluluk araçları' : 'Community tools'}
    </Back>
    {!request.data && <h1>{tr ? 'Topluluk aracı' : 'Community tool'}</h1>}
    <State lang={lang} request={request}>{tool => <>
      <article className="ct-section">
        <h1>{tool.title}</h1>
        <ToolInfo lang={lang} tool={tool}/>
        <Report key={tool.id} kind="tool" id={tool.id} lang={lang}/>
      </article>
      <Replies key={tool.id} lang={lang} tool={tool}/>
    </>}</State>
  </div>
}
