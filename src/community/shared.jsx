import { lazy, Suspense, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Flag } from 'lucide-react'
import { useSession } from './session.jsx'
import { write } from './client.js'
export { write, useSession }
export { useRead, useDraft } from './session.jsx'

const Prose = lazy(() => import('./Markdown.jsx'))
export function Markdown(props) {
  return <Suspense fallback={<p role="status">{props.lang === 'tr' ? 'Yükleniyor…' : 'Loading…'}</p>}><Prose {...props}/></Suspense>
}

export function dateText(value, lang) {
  if (!value || !Number.isFinite(Date.parse(value))) return ''
  return new Date(value).toLocaleDateString(lang === 'tr' ? 'tr-TR' : 'en-GB', {dateStyle:'medium'})
}

export function safeUrl(value) {
  if (typeof value !== 'string' || !/^https:\/\//i.test(value) || value.length > 2048 || /[\s\\]/.test(value)) return null
  try {
    const url = new URL(value)
    if (url.username || url.password || url.port || !url.hostname.includes('.') || url.hostname.endsWith('.') ||
      /(^|\.)localhost$|\.local$|^[0-9.]+$/i.test(url.hostname)) return null
    return url.href
  } catch { return null }
}

const messages = {
  unavailable: ['Community services are unavailable. Built-in tools are still available.', 'Topluluk hizmetlerine ulaşılamıyor. Yerleşik araçları kullanabilirsiniz.'],
  invalid: ['Check the fields and try again.', 'Alanları kontrol edip tekrar deneyin.'],
  auth_required: ['Your session expired. Sign in again.', 'Oturumunuz sona erdi. Tekrar giriş yapın.'],
  profile_required: ['Complete your public profile first.', 'Önce herkese açık profilinizi tamamlayın.'],
  forbidden: ['You do not have access to this action.', 'Bu işlem için yetkiniz yok.'],
  not_found: ['This content is unavailable.', 'Bu içeriğe ulaşılamıyor.'],
  conflict: ['This item has changed. Reload and review it.', 'Kayıt değişti. Yenileyip tekrar inceleyin.'],
  username_taken: ['That username is in use.', 'Bu kullanıcı adı kullanımda.'],
  duplicate_report: ['You already reported this item.', 'Bu içeriği zaten bildirdiniz.'],
  verification_required: ['Verify the external URL before publication.', 'Yayınlamadan önce dış bağlantıyı doğrulayın.'],
  invalid_credentials: ['Check your email and password.', 'E-posta adresinizi ve parolanızı kontrol edin.'],
  email_not_confirmed: ['Confirm your email before signing in.', 'Girişten önce e-posta adresinizi doğrulayın.'],
  weak_password: ['Choose a stronger password.', 'Daha güçlü bir parola seçin.'],
  same_password: ['Choose a different password.', 'Farklı bir parola seçin.'],
  expired: ['This link is invalid or expired. Request a new one.', 'Bağlantı geçersiz veya süresi dolmuş. Yeni bir bağlantı isteyin.'],
  rate: ['Too many requests. Wait and retry.', 'Çok fazla istek gönderildi. Bir süre sonra tekrar deneyin.'],
  network: ['Could not reach the server. Check your connection and retry.', 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.'],
}

export function errorText(error,lang) {
  const message = error?.message ?? String(error)
  const code = error?.code
  const key = Object.hasOwn(messages, message) ? message : Object.hasOwn(messages, code) ? code
    : code === 'PGRST202' || message === 'not_configured' ? 'unavailable'
    : error?.status === 429 || code?.startsWith?.('over_') ? 'rate'
    : code === 'PGRST301' || code === 'PGRST303' || error?.status === 401 ? 'auth_required'
    : error?.status === 403 || code === '42501' ? 'forbidden'
    : code === '22P02' ? 'not_found' : code === 'otp_expired' ? 'expired'
    : error?.status >= 400 && error.status < 500 ? 'invalid' : 'network'
  return messages[key][lang === 'tr' ? 1 : 0]
}

export function Author({author,lang}) {
  return author?.username
    ? <Link className="c-link" to={'/profile/' + encodeURIComponent(author.username)}>{author.display_name || author.username}</Link>
    : <span>{lang === 'tr' ? 'Üye' : 'Member'}</span>
}

export function State({lang,request,children}) {
  const tr = lang === 'tr'
  if (request.loading) return <div className="c-state" role="status">{tr ? 'Yükleniyor…' : 'Loading…'}</div>
  if (request.error) return <div className="c-state">
    <p role="alert">{errorText(request.error,lang)}</p>
    <button className="btn" onClick={request.reload}>{tr ? 'Tekrar dene' : 'Retry'}</button>
  </div>
  if (request.data == null) return <div className="c-state" role="status">{errorText('not_found',lang)}</div>
  return children(request.data)
}

export function Gate({lang,admin = false,children}) {
  const session = useSession()
  const location = useLocation()
  const tr = lang === 'tr'
  if (session.loading || session.error) return <State lang={lang} request={session}/>
  if (!session.user || !session.profile) {
    const next = session.user ? '/account' : '/login'
    return <section className="c-panel c-form">
      <h2>{session.user ? (tr ? 'Profilinizi tamamlayın' : 'Complete your profile') : (tr ? 'Giriş gerekli' : 'Sign in required')}</h2>
      {session.expired && <p role="status">{errorText('auth_required',lang)}</p>}
      <Link className="c-link" to={next} state={{back: location.pathname + location.search}}>{session.user
        ? (tr ? 'Hesap ayarları' : 'Account settings') : (tr ? 'Giriş yap' : 'Sign in')}</Link>
    </section>
  }
  if (admin && !session.admin) return <div className="c-state" role="alert">{errorText('forbidden', lang)}</div>
  return children
}

export function Report({kind,id,lang}) {
  const {user,profile} = useSession()
  const tr = lang === 'tr'
  const [open,setOpen] = useState(false)
  const [status,setStatus] = useState('')
  const [reason,setReason] = useState('')
  const [error,setError] = useState(null)
  const label = tr ? 'Bildir' : 'Report'
  async function submit(event) {
    event.preventDefault()
    if (!reason.trim() || status === 'busy') return
    setStatus('busy')
    setError(null)
    try {
      await write('report', {kind,target_id:id,reason:reason.trim()})
      setStatus('sent')
      setReason('')
    } catch (err) {
      setStatus('')
      setError(err)
    }
  }
  if (status === 'sent') return <span role="status" className="c-meta">{tr ? 'Bildirim alındı.' : 'Report received.'}</span>
  return <div className="c-report">
    <button className="c-link c-report-trigger" aria-expanded={open} onClick={() => setOpen(!open)}><Flag size={14}/>{label}</button>
    {open && (profile ? <form className="c-form c-panel" onSubmit={submit}>
      <label>{tr ? 'Bildirim nedeni' : 'Reason for reporting'}<textarea rows={3} maxLength={1000} value={reason} required onChange={event=>setReason(event.target.value)}/></label>
      {error && <p role="alert" className="error">{errorText(error,lang)}</p>}
      <button className="btn" disabled={!reason.trim() || status==='busy'}>{tr ? 'Bildirimi gönder' : 'Send report'}</button>
    </form> : <Link className="c-link" to={user ? '/account' : '/login'}>{user
      ? errorText('profile_required',lang) : (tr ? 'Bildirmek için giriş yapın' : 'Sign in to report')}</Link>)}
  </div>
}
