import { HomeCommunity } from './community/routes.jsx'
import { useRef } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ArrowRight, Infinity as InfinityIcon, Search, ShieldCheck, Shuffle, X, Zap } from 'lucide-react'
import { tools, categories } from './toolsRegistry.js'
import { Mascot, PixelIcon } from './PixelArt.jsx'

export const summary = {
  en: 'Fast browser utilities for game and web developers. Built-in tools keep your files on your device.',
  tr: 'Oyun ve web geliştiricileri için hızlı tarayıcı araçları. Yerleşik araçlarda dosyalarınız cihazınızda kalır.',
}

function Directory({ lang, items, featured = false }) {
  const {search} = useLocation()
  const Title = featured ? 'h3' : 'h2'
  return <ul className={'directory' + (featured ? ' featured' : '')}>
    {items.map(tool => {
      const {category, title, description} = tool[lang]
      return <li key={tool.slug}>
        <Link to={'/tool/' + tool.slug} className="tool-row" state={{catalog: search}}>
          <PixelIcon code={tool.code}/>
          <div className="row-code micro"><span>{tool.id}</span><span aria-hidden="true">//</span>{category}</div>
          <Title>{title}</Title>
          <p>{description}</p>
          <span className="row-arrow">{featured && (lang === 'tr' ? 'Aracı aç' : 'Open tool')}<ArrowRight size={17}/></span>
        </Link>
      </li>
    })}
  </ul>
}

// Keep a daily selection across routes. Space picks around the registry to mix categories.
function picks(day) {
  const size = Math.min(3, tools.length)
  return Array.from({length: size}, (_, i) => tools[(day + Math.floor(i * tools.length / size)) % tools.length])
}

export function Home({lang, selection, shuffle}) {
  const tr = lang === 'tr'
  const featured = picks(selection)
  return <main className="home frame" id="main-content" tabIndex={-1}>
    <section className="intro">
      <div>
        <div className="eyebrow micro"><Mascot/>{tr ? 'Tarayıcıda çalışan geliştirici araçları' : 'Client-side developer tools'}</div>
        <h1>{tr ? 'geliştiriciler ' : 'easy for '}<span>{tr ? 'için kolay.' : 'developers.'}</span></h1>
        <p className="lede">{summary[lang]}</p>
        <ul className="stats micro">
          <li><ShieldCheck/>{tr ? '%100 Yerel' : '100% Client-Side'}</li>
          <li><Zap/>{tr ? 'Sıfır Gecikme' : 'Zero Latency'}</li>
          <li><InfinityIcon/>{tr ? 'Hep Ücretsiz' : 'Free Forever'}</li>
        </ul>
        <div className="hero-actions">
          <Link className="action-link" to="/tools">{tr ? 'Tüm araçları keşfet' : 'Browse all tools'}<ArrowRight size={17}/></Link>
          <Link className="text-link" to="/about">{tr ? 'Nasıl çalışır?' : 'How it works'}</Link>
        </div>
      </div>
    </section>
    <aside className="ad-slot">{tr ? 'Reklam' : 'Advertisement'}</aside>
    <section className="suggestions" aria-labelledby="featured-heading">
      <div className="featured-head">
        <h2 id="featured-heading">{tr ? 'Başlangıç için birkaç araç' : 'A few tools to get started'}</h2>
        <div className="flex items-center gap-5">
          <button onClick={shuffle} className="shuffle"><Shuffle size={15}/>{tr ? 'Karıştır' : 'Shuffle'}</button>
          <Link className="text-link" to="/tools">{tr ? tools.length + ' aracın tümü' : 'View all ' + tools.length + ' tools'}<ArrowRight size={16}/></Link>
        </div>
      </div>
      <span role="status" className="sr-only">{featured.map(tool => tool[lang].title).join(', ')}</span>
      <Directory lang={lang} items={featured} featured/>
    </section>
    <HomeCommunity lang={lang}/>
  </main>
}

const normalize = text => text.normalize('NFD').toLowerCase().replace(/\p{M}/gu, '').replaceAll('ı','i')
const filters = Object.keys(categories).filter(key => tools.some(tool => tool.category === key))
const searchIndex = tools.map(({id, slug, keywords, en, tr}) =>
  normalize([id, slug, keywords, ...Object.values(en), ...Object.values(tr)].join(' ')))

export function Catalog({lang}) {
  const tr = lang === 'tr'
  const [params, setParams] = useSearchParams()
  const field = useRef(null)
  const query = params.get('q') ?? ''
  const selected = filters.includes(params.get('category')) ? params.get('category') : ''
  const byName = params.get('sort') === 'name'
  const terms = normalize(query.trim()).split(/\s+/)
  const results = tools.filter((tool, index) => (!selected || tool.category === selected)
    && terms.every(term => searchIndex[index].includes(term)))

  if (byName) results.sort((a, b) => a[lang].title.localeCompare(b[lang].title, lang))

  function change(key, value, replace = false) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace, preventScrollReset: true })
  }

  const label = tr ? 'Araçlarda ara' : 'Search tools'
  return <main className="frame catalog" id="main-content" tabIndex={-1}>
    <h1>{tr ? 'Araçlar' : 'Tools'} <span>{tools.length}</span></h1>
    <p className="lede">{tr ? 'Tüm araçlar tarayıcınızda çalışır. Dosyalarınız cihazınızda kalır.' : 'Every tool runs in your browser. Your files stay on your device.'}</p>
    <div role="search" className="search">
      <Search size={20}/>
      <input ref={field} type="search" autoComplete="off" value={query} aria-label={label}
        placeholder={label + '…'} onChange={event => change('q', event.target.value, !!query)}/>
      {query && <button aria-label={tr ? 'Aramayı temizle' : 'Clear search'}
        onClick={() => {change('q', ''); field.current.focus()}}><X size={19}/></button>}
    </div>
    <div className="filters" role="group" aria-label={tr ? 'Kategori' : 'Category'}>
      {['', ...filters].map(key => <button key={key} aria-pressed={key === selected} onClick={() => change('category', key)}>
        {key ? categories[key][lang] : tr ? 'Tümü' : 'All'}
      </button>)}
    </div>
    <div className="result-line">
      <p className="micro" role="status" aria-atomic="true">{tr
        ? results.length + ' / ' + tools.length + ' araç'
        : 'Showing ' + results.length + ' of ' + tools.length + ' tools'}</p>
      <select aria-label={tr ? 'Sıralama' : 'Sort by'} value={byName ? 'name' : ''}
        onChange={event => change('sort', event.target.value)}>
        <option value="">{tr ? 'Modül sırası' : 'Module order'}</option>
        <option value="name">{tr ? 'Ada göre (A–Z)' : 'Name (A–Z)'}</option>
      </select>
    </div>
    {results.length ? <Directory items={results} lang={lang}/> :
      <section className="no-results">
        <h2>{tr ? 'Eşleşen araç bulunamadı' : 'No tools found'}</h2>
        <p>{tr ? 'Başka bir kelime deneyin veya tüm kategorileri seçin.' : 'Try another keyword or search all categories.'}</p>
        <button className="action-link" onClick={() => {setParams({}); field.current.focus()}}>
          {tr ? 'Filtreleri sıfırla' : 'Reset filters'}
        </button>
      </section>}
  </main>
}
