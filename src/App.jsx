import { SessionProvider, useSession } from './community/session.jsx'
import { communityRoutes, communityMeta, CommunityPage } from './community/routes.jsx'
import { Component, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, ChevronDown, Menu, Moon, ShieldCheck, Sun, X, UserRound } from 'lucide-react'
import { tools } from './toolsRegistry.js'
import { PixelIcon } from './PixelArt.jsx'
import { Guide, InfoPage } from './Docs.jsx'
import { Catalog, Home, summary } from './Catalog.jsx'

function Navbar({ lang, setLang, theme, setTheme }) {
  const [open, setOpen] = useState(false)
  const nav = useRef(null)
  const trigger = useRef(null)
  const location = useLocation()
  const tr = lang === 'tr'
  const {user} = useSession()
  const inCommunity = /^\/(community|forum|submit-tool)(\/|$)/.test(location.pathname)
  const dark = theme === 'dark'
  const themeLabel = tr ? (dark ? 'Açık temaya geç' : 'Koyu temaya geç') : (dark ? 'Switch to light mode' : 'Switch to dark mode')

  useEffect(() => { setOpen(false) }, [location])
  useEffect(() => {
    if (!open) return
    function closeOutside(e) { if (!nav.current.contains(e.target)) setOpen(false) }
    function escape(e) {
      if (e.key === 'Escape') {
        setOpen(false)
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
  }, [open])

  return <header className="site-header">
    <div className="topbar">
      <Link to="/" aria-label="ez4dev" className="logo"><span aria-hidden="true">&gt;_</span>ez4dev</Link>
      <nav ref={nav} aria-label={tr ? 'Gezinme' : 'Navigation'}>
        <button ref={trigger} className="menu-toggle" aria-expanded={open} aria-controls="nav-links"
          aria-label={tr ? 'Menü' : 'Menu'} onClick={() => setOpen(!open)}>
          {open ? <X size={20}/> : <Menu size={20}/>}
        </button>
        <div id="nav-links" className={'nav-links' + (open ? ' open' : '')} onClick={() => setOpen(false)}>
          <NavLink to="/" end>{tr ? 'Ana sayfa' : 'Home'}</NavLink>
          <NavLink to="/tools" className={location.pathname.startsWith('/tool/') ? 'active' : undefined}>{tr ? 'Araçlar' : 'Tools'}</NavLink>
          <NavLink to="/community" className={inCommunity ? 'active' : undefined}>{tr ? 'Topluluk' : 'Community'}</NavLink>
          <NavLink to="/blog">Blog</NavLink>
          <NavLink className="mobile-privacy" to="/about">{tr ? 'Hakkında' : 'About'}</NavLink>
          <NavLink className="mobile-privacy" to="/privacy">{tr ? 'Gizlilik' : 'Privacy'}</NavLink>
        </div>
      </nav>
      <div className="header-controls flex items-center ml-auto">
        <Link className="account-access" to={user ? '/account' : '/login'} aria-label={user ? (tr?'Hesap':'Account') : (tr?'Giriş yap':'Sign in')}>
          <UserRound size={17}/><span>{user ? (tr?'Hesap':'Account') : (tr?'Giriş yap':'Sign in')}</span>
        </Link>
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

function Footer({ lang }) {
  const tr = lang === 'tr'
  return <footer className="site-footer">
    <div className="footer-content">
      <p><ShieldCheck size={17}/>{tr ? 'Yerleşik araçlar dosyaları cihazınızda işler.' : 'Built-in tools process files on your device.'}</p>
      <nav aria-label={tr ? 'Alt bağlantılar' : 'Footer'}>
        <Link to="/tools">{tr ? 'Araçlar' : 'Tools'}</Link>
        <Link to="/community">{tr ? 'Topluluk' : 'Community'}</Link>
        <Link to="/forum">Forum</Link>
        <Link to="/blog">Blog</Link>
        <Link to="/about">{tr ? 'Hakkında' : 'About'}</Link>
        <Link to="/privacy">{tr ? 'Gizlilik' : 'Privacy'}</Link>
        <a href="https://github.com/aicommands79-debug/ez4dev-source">GitHub<ArrowUpRight size={14}/></a>
      </nav>
    </div>
  </footer>
}

function Back({lang}) {
  const {state} = useLocation()
  return <Link to={{pathname: '/tools', search: state?.catalog}} className="back-link inline-flex items-center gap-2">
    <ArrowLeft size={15}/>{lang === 'tr' ? 'Araçlara dön' : 'Back to tools'}
  </Link>
}

class WorkspaceBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    const tr = this.props.lang === 'tr'
    if (this.props.page) return <main id="main-content" tabIndex={-1} className="frame inner-page community-page">
      <h1>{this.props.page}</h1>
      <p role="alert">{tr ? 'Sayfa yüklenemedi. Bağlantınızı kontrol edin.' : 'Could not load the page. Check your connection.'}</p>
      <button className="btn mt-4" onClick={() => window.location.reload()}>{tr ? 'Yeniden yükle' : 'Reload'}</button>
    </main>
    return <div role="alert" className="tool-loading">
      <div className="text-center">
        <p>{tr ? 'Araç açılamadı. Bağlantınızı kontrol edip yeniden deneyin.' : 'Unable to open the tool. Check your connection and try again.'}</p>
        <button className="action-link mt-4" onClick={() => window.location.reload()}>{tr ? 'Yeniden yükle' : 'Reload'}</button>
      </div>
    </div>
  }
}

function ToolPage({lang}) {
  const {slug} = useParams()
  const {state} = useLocation()
  const navigate = useNavigate()
  const tool = tools.find(entry => entry.slug === slug)
  if (!tool) return <OtherPage lang={lang} page="missing"/>
  const Tool = tool.component
  const tr = lang === 'tr'
  return <main className="frame inner-page" id="main-content" tabIndex={-1}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Back lang={lang}/>
      <label className="switcher">
        {tr ? 'Araç değiştir' : 'Switch tool'}<ChevronDown size={15}/>
        <select aria-label={tr ? 'Araç değiştir' : 'Switch tool'} value={slug}
          onChange={event => navigate('/tool/' + event.target.value, { state })}>
          {tools.map(item => <option key={item.slug} value={item.slug}>{item.id} · {item[lang].title}</option>)}
        </select>
      </label>
    </div>
    <div className="tool-heading flex items-center">
      <PixelIcon code={tool.code}/>
      <div>
        <span className="micro text-brand">{tool.id} // {tool[lang].category}</span>
        <h1>{tool[lang].title}</h1>
      </div>
    </div>
    {import.meta.env.SSR
      ? <div className="tool-loading"><p>{tool[lang].description}</p></div>
      : <WorkspaceBoundary key={slug} lang={lang}>
          <Suspense fallback={<div className="tool-loading" role="status">{tr ? 'Yükleniyor…' : 'Loading…'}</div>}>
            <Tool lang={lang}/>
          </Suspense>
        </WorkspaceBoundary>}
    <Guide tool={tool} lang={lang} />
  </main>
}

function OtherPage({page, lang}) {
  return <main className="frame inner-page" id="main-content" tabIndex={-1}>
    <Back lang={lang} />
    <InfoPage page={page} lang={lang}/>
  </main>
}

export function metadata(pathname, lang) {
  const path = pathname.replace(/\/+$/, '') || '/'
  const tr = lang === 'tr'
  const pages = {
    '/': { title: tr ? 'Geliştirici araçları' : 'Developer tools', description: summary[lang] },
    '/tools': {
      title: tr ? 'Araçlar' : 'Tools',
      description: tr ? 'Tarayıcınızda çalışan oyun, görsel, ses, metin ve web araçlarını arayın.' : 'Find browser tools for sprites, images, audio, text, game development and the web.',
    },
    '/about': {
      title: tr ? 'Hakkında' : 'About',
      description: tr ? 'Oyun ve web geliştiricileri için ücretsiz ez4dev araçlarını tanıyın.' : 'Explore the free tools ez4dev offers for game art, sound effects, JSON, Base64 and color palettes.',
    },
    '/privacy': {
      title: tr ? 'Gizlilik politikası' : 'Privacy policy',
      description: tr ? 'Yerleşik araçlar, Supabase hesapları ve topluluk verileri nasıl işlenir?' : 'Learn how ez4dev processes files locally and stores accounts and community data in Supabase.',
    },
  }
  return tools.find(tool => path === '/tool/' + tool.slug)?.[lang] ?? pages[path] ?? communityMeta(path,lang) ?? {title: '404', description: summary[lang]}
}

export default function App({initialLang = 'en', initialTheme = 'light'}) {
  const [selection, setSelection] = useState(() => Math.floor(Date.now() / 86400000))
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
  useLayoutEffect(() => {
    const {title, description} = metadata(pathname, lang)
    document.title = title + ' — ez4dev'
    document.querySelector('meta[name=description]').content = description
  }, [pathname, lang])

  return <SessionProvider>
    <a className="skip-link" href="#main-content">{lang === 'tr' ? 'Ana içeriğe geç' : 'Skip to main content'}</a>
    <Navbar lang={lang} setLang={setLanguage} theme={theme} setTheme={setTheme}/>
    <Routes>
      <Route index element={<Home lang={lang} selection={selection} shuffle={() => setSelection(day => day + 1)}/>}/>
      <Route path="/tools" element={<Catalog lang={lang}/>}/>
      <Route path="/tool/:slug" element={<ToolPage lang={lang}/>}/>
      <Route path="/about" element={<OtherPage lang={lang} page="about"/>}/>
      <Route path="/privacy" element={<OtherPage lang={lang} page="privacy"/>}/>
      {communityRoutes.map(route => <Route key={route.path} path={route.path} element={
        <WorkspaceBoundary key={pathname} lang={lang} page={route[lang].title}><CommunityPage route={route} lang={lang}/></WorkspaceBoundary>}/>)}
      <Route path="*" element={<OtherPage lang={lang} page="missing"/>}/>
    </Routes>
    <Footer lang={lang}/>
  </SessionProvider>
}
