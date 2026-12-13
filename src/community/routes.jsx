import { lazy, Suspense } from 'react'
import { Link, matchPath } from 'react-router-dom'
import { State, useRead, dateText } from './shared.jsx'
import '../workbench.css'
import './community.css'

const accounts = () => import('./Account.jsx')
const directory = () => import('./Directory.jsx')
const forum = () => import('./Forum.jsx')
const blog = () => import('./Blog.jsx')
function page(path, load, view, en, tr, description, summary, mode) {
  return {path, Component: lazy(() => load().then(module => ({default:module[view]}))), mode,
    en: {title: en,description}, tr: {title: tr,description:summary} }
}
export const communityRoutes = [
  page('/community',directory,'Community','Community','Topluluk','Discover reviewed tools shared by developers and join the forum.','Geliştiricilerin paylaştığı incelenmiş araçları keşfedin ve foruma katılın.'),
  page('/community/tools/:slug',directory,'CommunityTool','Community tool','Topluluk aracı','Review the version, permissions, changes and feedback before opening an external tool.','Harici aracı açmadan önce sürümü, izinleri, değişiklikleri ve yorumları inceleyin.'),
  page('/submit-tool',directory,'SubmitTool','Submit a tool','Araç gönder','Save a draft, submit your tool for review and follow its status.','Taslak kaydedin, aracınızı incelemeye gönderin ve durumunu izleyin.'),
  page('/forum',forum,'Forum','Forum','Forum','Find developer discussions and accepted answers.','Geliştirici tartışmalarına ve kabul edilmiş yanıtlara göz atın.'),
  page('/forum/new',forum,'NewTopic','New topic','Yeni konu','Start a discussion in the developer forum.','Geliştirici forumunda yeni bir konu açın.'),
  page('/forum/:topic',forum,'Topic','Forum topic','Forum konusu','Read the discussion, reply or find an accepted answer.','Tartışmayı okuyun, yanıt verin ve kabul edilen yanıtı bulun.'),
  page('/blog',blog,'Blog','Blog','Blog','Read articles about game and web development.','Oyun ve web geliştirme yazılarını okuyun.'),
  page('/blog/:slug',blog,'Article','Article','Yazı','Read the full editorial article and its sources.','Yazının tamamını ve kaynaklarını inceleyin.'),
  page('/profile/:username',accounts,'Profile','Public profile','Herkese açık profil','View a developer’s public profile and published tools.','Geliştiricinin herkese açık profilini ve yayımlanan araçlarını inceleyin.'),
  page('/login',accounts,'Auth','Sign in','Giriş yap','Sign in to ez4dev.','ez4dev hesabınıza giriş yapın.','login'),
  page('/signup',accounts,'Auth','Create account','Hesap oluştur','Create an account to contribute to the community.','Topluluğa katılmak için hesap oluşturun.','signup'),
  page('/forgot-password',accounts,'Auth','Recover password','Parola kurtarma','Request a password recovery email.','Parola kurtarma e-postası isteyin.','forgot'),
  page('/reset-password',accounts,'Auth','Reset password','Parola yenileme','Set a new password for ez4dev.','ez4dev için yeni bir parola belirleyin.','reset'),
  page('/account',accounts,'Account','Account settings','Hesap ayarları','Manage your profile, password and submissions.','Profilinizi, parolanızı ve gönderilerinizi yönetin.'),
  page('/admin',() => import('./Moderation.jsx'),'Moderation','Moderation','Yönetim','Review submissions and reports.','Araç gönderilerini ve bildirimleri inceleyin.'),
  page('/admin/blog',blog,'Editor','Blog editor','Blog editörü','Manage drafts, scheduled posts and published articles.','Taslakları, planlanan ve yayımlanan yazıları yönetin.'),
]
export const communityMeta = (path,lang) => communityRoutes.find(entry => matchPath(entry.path,path))?.[lang]

export function CommunityPage({route,lang}) {
  const {Component,mode} = route
  const meta = route[lang]
  const fallback = <div className="c-form"><h1>{meta.title}</h1><p className="muted" role="status">
    {import.meta.env.SSR ? meta.description : lang === 'tr' ? 'Yükleniyor…' : 'Loading…'}</p></div>
  return <main className="frame inner-page community-page" id="main-content" tabIndex={-1}>
    {import.meta.env.SSR ? fallback : <Suspense fallback={fallback}><Component lang={lang} mode={mode}/></Suspense>}
  </main>
}

export function HomeCommunity({lang}) {
  const tr = lang === 'tr'
  const posts = useRead('posts',{lang,limit:3})
  return <div className="home-community">
    <section>
      <h2><Link to="/community">{tr ? 'Topluluk' : 'Community'} <span aria-hidden="true">→</span></Link></h2>
      <p>{tr ? 'Geliştiricilerin paylaştığı araçları inceleyin veya forumda soru sorun.' : 'Explore tools from other developers or ask a question in the forum.'}</p>
      <div className="c-actions">
        <Link className="text-link" to="/forum">Forum</Link>
        <Link className="text-link" to="/submit-tool">{tr ? 'Araç gönder' : 'Submit a tool'}</Link>
      </div>
    </section>
    <section>
      <h2><Link to="/blog">Blog <span aria-hidden="true">→</span></Link></h2>
      <State lang={lang} request={posts}>{items => items.length ? <ul>
        {items.map(post=><li key={post.id}><Link className="c-link" to={'/blog/'+post.slug}>{post.title}</Link> <span className="c-meta">{dateText(post.published_at,lang)}</span></li>)}
      </ul> : <p>{tr ? 'Henüz yazı yayımlanmadı.' : 'No articles published yet.'}</p>}</State>
    </section>
  </div>
}
