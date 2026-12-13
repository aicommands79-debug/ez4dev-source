import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ChevronDown, Grid2X2, Infinity as InfinityIcon, Menu, Moon, MousePointer2, ShieldCheck, Sun, X, Zap } from 'lucide-react'
import { tools } from './toolsRegistry.js'
import { Mascot, PixelIcon } from './PixelArt.jsx'
import { Guide, InfoPage } from './Docs.jsx'


const summary = {
  en: 'Fast, zero-server browser utilities built for game & web developers. Your files never leave your device.',
  tr: 'Oyun ve web geliştiricileri için tarayıcıda çalışan hızlı, sunucusuz araçlar. Dosyalarınız cihazınızdan asla ayrılmaz.',
}

function Navbar({ lang, setLang, theme, setTheme }) {
  const [menu, setMenu] = useState('')
  const nav = useRef(null)
  const trigger = useRef(null)
  const location = useLocation()
  const tr = lang === 'tr'
  const dark = theme === 'dark'
  const themeLabel = tr ? (dark ? 'Açık temaya geç' : 'Koyu temaya geç') : (dark ? 'Switch to light mode' : 'Switch to dark mode')

  useEffect(() => { setMenu('') }, [location])
  useEffect(() => {
    if (!menu) return
    function closeOutside(e) { if (!nav.current.contains(e.target)) setMenu('') }
    function escape(e) {
      if (e.key === 'Escape') {
        setMenu('')
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
      document.removeEventListener('keydown', escape)
    }
  }, [menu])

  function dropdown(id, label) {
    const open = menu === id
    return <div className={'nav-section nav-' + id}>
      <button className="nav-trigger" aria-expanded={open} aria-label={label} aria-controls={open ? `nav-${id}` : undefined}
        onClick={e => {
          trigger.current = e.currentTarget
          setMenu(open ? '' : id)
        }}>
        {id === 'mobile' ? (open ? <X size={20}/> : <Menu size={20}/>) : <>{label}<ChevronDown size={14}/></>}
      </button>
      {open && <div className="dropdown" id={`nav-${id}`} onClick={() => setMenu('')}>
        {id !== 'other' && tools.map(tool =>
          <Link key={tool.slug} to={'/tool/' + tool.slug}><span className="micro text-brand">{tool.id}</span>{tool[lang].title}</Link>)}
        {id !== 'tools' && <>
          <Link to="/about">{tr ? 'Hakkında' : 'About'}</Link>
          <Link to="/privacy">{tr ? 'Gizlilik' : 'Privacy'}</Link>
        </>}
      </div>}
    </div>
  }
  return <header className="site-header">
    <div className="topbar">
      <Link to="/" aria-label="ez4dev" className="logo"><span aria-hidden="true">&gt;_</span>ez4dev</Link>
      <nav ref={nav} className="flex items-center" aria-label={tr ? 'Gezinme' : 'Navigation'}>
        {dropdown('tools', tr ? 'Araçlar' : 'Tools')}
        {dropdown('other', tr ? 'Diğer' : 'Other')}
        {dropdown('mobile', tr ? 'Menü' : 'Menu')}
      </nav>
      <div className="header-controls flex items-center ml-auto">
        <div className="languages" role="group" aria-label={tr ? 'Dil' : 'Language'}>
          {['en','tr'].map(code => <button key={code} lang={code} title={code === 'en' ? 'English' : 'Türkçe'} aria-pressed={code === lang}
            onClick={() => setLang(code)}>{code.toUpperCase()}</button>)}
        </div>
        <button type="button" className="theme-button" onClick={() => setTheme(dark ? 'light' : 'dark')}
          title={themeLabel} aria-label={themeLabel}>{dark ? <Moon size={18}/> : <Sun size={19}/>}</button>
      </div>
    </div>
  </header>
}

function Introduction({ lang }) {
  const tr = lang === 'tr'
  return <div className="intro swap">
    <Mascot />
    <h1>{tr ? 'geliştiriciler' : 'easy for'} <span>{tr ? 'için kolay.' : 'developers.'}</span></h1>
    <p className="lede">{summary[lang]}</p>
    <ul className="stats">
      <li><ShieldCheck className="text-green"/>{tr ? '%100 Yerel' : '100% Client-Side'}</li>
      <li><Zap/>{tr ? 'Sıfır Gecikme' : 'Zero Latency'}</li>
      <li><InfinityIcon/>{tr ? 'Hep Ücretsiz' : 'Free Forever'}</li>
    </ul>
  </div>
}

function Preview({ tool, lang }) {
  const {title, description, features, input, output} = tool[lang]
  const tr = lang === 'tr'
  return <div className="preview swap">
    <div className="flex items-center gap-5">
      <div className="schematic"><PixelIcon code={tool.code} /></div>
      <div className="micro text-brand">{tool.id} // {tool.code}</div>
    </div>
    <h1>{title}</h1>
    <p className="lede">{description}</p>
    <ul className="tags">
      {features.map(feature => <li key={feature}>{feature}</li>)}
    </ul>
    <dl className="formats">
      <div><dt className="micro">{tr ? 'Girdi' : 'Input'}</dt><dd>{input}</dd></div>
      <ArrowRight size={18} aria-hidden="true"/>
      <div><dt className="micro">{tr ? 'Çıktı' : 'Output'}</dt><dd>{output}</dd></div>
    </dl>
  </div>
}

function Home({ lang }) {
  const tr = lang === 'tr'
  const [active, setActive] = useState(null)

  useEffect(() => {
    if (!active) return
    function dismiss(event) {
      if (event.key === 'Escape') setActive(null)
    }
    window.addEventListener('keydown', dismiss)
    return () => window.removeEventListener('keydown', dismiss)
  }, [active])

  return <main className="home frame" id="main-content" tabIndex={-1}>
    <section className="stage" onPointerLeave={event => { if (!event.relatedTarget?.closest?.('.tool-row')) setActive(null) }}>
      <div className="stage-body">
        <div className="stage-copy">
          <div className="intro-space" aria-hidden={!!active}><Introduction lang={lang}/></div>
          {active && <div className="preview-space"><Preview key={active.slug} tool={active} lang={lang}/></div>}
        </div>
        <div className="hint">
          <MousePointer2 size={15} aria-hidden="true" />
          <span>{tr ? 'İncelemek için sağdaki aracın üzerine gelin' : 'Hover a tool on the right to inspect'}</span>
          <span>·</span><span>{tr ? 'Açmak için tıklayın' : 'Click to launch'}</span>
        </div>
      </div>
    </section>
    <aside className="ad-area">
      <div className="ad-slot">{tr ? 'Reklam' : 'Advertisement'}</div>
    </aside>
    <section className="directory" aria-labelledby="directory-heading">
      <header className="directory-head flex items-center justify-between">
        <h2 id="directory-heading" className="micro flex items-center gap-2.5">
          <Grid2X2 size={16} strokeWidth={2} className="text-brand"/>{tr ? 'Araç dizini' : 'Tool directory'}
        </h2>
        <span className="micro muted">{String(tools.length).padStart(2,'0')} {tr ? 'araç' : 'tools'}</span>
      </header>
      <ol>
        {tools.map(tool => <li key={tool.slug}>
          <Link to={'/tool/' + tool.slug} className={'tool-row' + (active === tool ? ' inspecting' : '')}
            aria-labelledby={`tool-${tool.id}-title`} aria-describedby={`tool-${tool.id}-description`}
            onPointerEnter={e => { if (e.pointerType !== 'touch') setActive(tool) }}
            onPointerLeave={event => { if (!event.relatedTarget?.closest?.('.stage, .tool-row')) setActive(null) }}
            onFocus={e => { if (e.currentTarget.matches(':focus-visible')) setActive(tool) }}
            onBlur={() => setActive(null)}>
            <PixelIcon code={tool.code} />
            <div className="row-content">
              <div className="row-code micro"><span>{tool.id}</span><span aria-hidden="true">//</span>{tool[lang].category}</div>
              <h3 id={`tool-${tool.id}-title`}>{tool[lang].title}</h3>
              <p id={`tool-${tool.id}-description`} className="sr-only">{tool[lang].description}</p>
            </div>
            <ArrowRight className="row-arrow" size={21} strokeWidth={1.65}/>
          </Link>
        </li>)}
      </ol>
    </section>
  </main>
}

function Back({lang}) {
  return <Link to="/" className="back-link inline-flex items-center gap-2">
    <ArrowLeft size={15} />{lang === 'tr' ? 'Dizine dön' : 'Back to index'}
  </Link>
}

function ToolPage({lang}) {
  const {slug} = useParams()
  const tool = tools.find(entry => entry.slug === slug)
  if (!tool) return <OtherPage lang={lang} page="missing"/>
  const Tool = tool.component
  return <main className="frame inner-page" id="main-content" tabIndex={-1}>
    <Back lang={lang} />
    <div className="tool-heading flex items-center">
      <PixelIcon code={tool.code}/>
      <div>
        <span className="micro text-brand">{tool.id} // {tool[lang].category}</span>
        <h1>{tool[lang].title}</h1>
      </div>
    </div>
    {import.meta.env.SSR
      ? <div className="tool-loading"><p>{tool[lang].description}</p></div>
      : <Suspense key={slug} fallback={<div className="tool-loading" role="status">{lang === 'tr' ? 'Yükleniyor…' : 'Loading…'}</div>}>
          <Tool lang={lang}/>
        </Suspense>}
    <Guide tool={tool} lang={lang} />
  </main>
}

function OtherPage({page, lang}) {
  return <main className="frame inner-page" id="main-content" tabIndex={-1}>
    <Back lang={lang}/>
    <InfoPage page={page} lang={lang}/>
  </main>
}

export function metadata(pathname, lang) {
  const path = pathname.replace(/\/+$/, '') || '/'
  const tr = lang === 'tr'
  const pages = {
    '/': { title: tr ? 'Geliştirici araçları' : 'Developer tools', description: summary[lang] },
    '/about': {
      title: tr ? 'Hakkında' : 'About',
      description: tr ? 'Oyun ve web geliştiricileri için ücretsiz ez4dev araçlarını tanıyın.' : 'Explore the free tools ez4dev offers for game art, sound effects, JSON, Base64 and color palettes.',
    },
    '/privacy': {
      title: tr ? 'Gizlilik politikası' : 'Privacy policy',
      description: tr ? 'ez4dev dosyalarınızı nasıl işler, dil ve tema tercihlerinizi nasıl saklar?' : 'Learn how ez4dev handles local file processing, browser preferences and requests for web fonts.',
    },
  }
  return tools.find(tool => path === '/tool/' + tool.slug)?.[lang] ?? pages[path] ?? {title: '404', description: summary[lang]}
}

export default function App({initialLang = 'en', initialTheme = 'light'}) {
  const [lang, setLanguage] = useState(initialLang)
  const [theme, setTheme] = useState(initialTheme)
  const {pathname} = useLocation()
  const previousPath = useRef(pathname)
  useLayoutEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('ez4dev-theme', theme)
      localStorage.setItem('ez4dev-lang', lang)
    } catch { /* Browser storage is optional. */ }
  }, [lang, theme])

  useLayoutEffect(() => {
    if (previousPath.current !== pathname) {
      document.getElementById('main-content')?.focus({ preventScroll: true })
      previousPath.current = pathname
    }
    window.scrollTo(0,0)
  }, [pathname])
  useEffect(() => {
    const {title, description} = metadata(pathname, lang)
    document.title = title + ' — ez4dev'
    document.querySelector('meta[name=description]').content = description
  }, [pathname, lang])

  return <>
    <a className="skip-link" href="#main-content">{lang === 'tr' ? 'Ana içeriğe geç' : 'Skip to main content'}</a>
    <Navbar lang={lang} setLang={setLanguage} theme={theme} setTheme={setTheme}/>
    <Routes>
      <Route index element={<Home lang={lang}/>}/>
      <Route path="/tool/:slug" element={<ToolPage lang={lang}/>}/>
      <Route path="/about" element={<OtherPage lang={lang} page="about"/>}/>
      <Route path="/privacy" element={<OtherPage lang={lang} page="privacy"/>}/>
      <Route path="*" element={<OtherPage lang={lang} page="missing"/>}/>
    </Routes>
  </>
}


