import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { getClient } from './client.js'
import { State, dateText, errorText, safeUrl, useRead, useSession, write } from './shared.jsx'
import { Back, Results } from './Publishing.jsx'

function Password({lang, current = false}) {
  return <label>{current ? (lang === 'tr' ? 'Parola' : 'Password') :
    (lang === 'tr' ? 'Yeni parola (en az 8 karakter)' : 'New password (8 characters minimum)')}
    <input required type="password" name="password" minLength={current ? 1 : 8} maxLength={128}
      autoComplete={current ? 'current-password' : 'new-password'}/>
  </label>
}

function useAction() {
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState(null)
  const [saved,setSaved] = useState(false)
  async function run(fn) {
    if (busy) return
    setError(null)
    setBusy(true)
    setSaved(false)
    try {
      await fn()
      setSaved(true)
    } catch (err) { setError(err) }
    finally { setBusy(false) }
  }
  return {busy, error, saved, run, reset: () => {setSaved(false);setError(null)}}
}

function ActionState({action,lang}) {
  return <div aria-live="polite">
    {action.busy && <p>{lang==='tr'?'İşleniyor…':'Working…'}</p>}
    {action.error && <p role="alert" className="error">{errorText(action.error,lang)}</p>}
    {action.saved && <p>{lang==='tr'?'Kaydedildi.':'Saved.'}</p>}
  </div>
}

function returnTo(state) {
  return /^\/(?:forum|submit-tool|community|blog|admin)(?:[/?]|$)/.test(state?.back) ? state.back : '/account'
}

const callback = path => new URL(import.meta.env.BASE_URL + path, window.location.origin).href

export function Auth({lang,mode}) {
  const tr = lang === 'tr'
  const {user,loading,configured,expired,linkError,connectionError} = useSession()
  const {state} = useLocation()
  const navigate = useNavigate()
  const action = useAction()
  const create = mode === 'signup'
  const forgot = mode === 'forgot'
  const reset = mode === 'reset'
  const title = ({
    signup: tr ? 'Hesap oluştur' : 'Create account', login: tr ? 'Giriş yap' : 'Sign in',
    forgot: tr ? 'Parola kurtarma' : 'Recover password', reset: tr ? 'Yeni parola belirle' : 'Set a new password',
  })[mode]
  const label = forgot ? (tr ? 'Kurtarma bağlantısı gönder' : 'Send recovery link') : title
  const done = (create || forgot) && action.saved
  function submit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const email = fields.get('email')?.trim()
    const password = fields.get('password')
    action.run(async () => {
      const client = await getClient()
      if (forgot) {
        const {error} = await client.auth.resetPasswordForEmail(email,{redirectTo:callback('reset-password')})
        if (error) throw error
        return
      }
      if (reset) {
        const {error} = await client.auth.updateUser({password})
        if (error) throw error
        return navigate('/account', {replace:true})
      }
      const {data,error} = create
        ? await client.auth.signUp({email,password,options:{emailRedirectTo:callback('account')}})
        : await client.auth.signInWithPassword({email,password})
      if (error) throw error
      if (data.session) navigate(returnTo(state),{replace:true})
    })
  }

  return <section className="c-auth c-form">
    <h1>{title}</h1>
    {!configured ? <p role="status">{errorText('not_configured',lang)}</p>
      : loading && !user ? <p role="status">{tr?'Yükleniyor…':'Loading…'}</p>
      : connectionError ? <p role="alert">{errorText(connectionError,lang)}</p>
      : reset && (!user || linkError) ? <p role="alert">{errorText('expired',lang)}</p>
      : user && !reset ? <Link className="c-link" to="/account">{tr?'Hesap ayarlarına git':'Go to account settings'}</Link>
      : done ? <p role="status">{forgot
        ? (tr ? 'Adres bir hesapla eşleşiyorsa kurtarma bağlantısı gönderildi.' : 'If this address matches an account, a recovery link has been sent.')
        : (tr ? 'E-postanızı doğrulamak için gelen kutunuzu kontrol edin.' : 'Check your inbox to confirm your email.')}</p>
      : <form className="c-panel c-form" onSubmit={submit} onChange={action.reset}>
        {expired && !user && <p role="status">{errorText('auth_required',lang)}</p>}
        {!reset && <label>{tr?'E-posta adresi':'Email address'}
          <input type="email" name="email" required autoComplete="email" maxLength={254} autoCapitalize="none"/>
        </label>}
        {!forgot && <Password lang={lang} current={mode==='login'}/>}
        {(forgot || create) && <p className="muted">{tr
          ? 'E-postadaki bağlantıyı bu cihazda, aynı tarayıcıda açın.'
          : 'Open the email link in this browser on this device.'}</p>}
        {create && <p className="muted">{tr?'Hesap bilgileri Supabase’de saklanır. ':'Account data is stored in Supabase. '}
          <Link className="c-link" to="/privacy">{tr?'Gizlilik':'Privacy'}</Link></p>}
        <button disabled={action.busy} className="btn primary">{label}</button>
        <ActionState lang={lang} action={action}/>
      </form>}
    <div className="c-actions">
      {mode !== 'login' && <Link className="c-link" state={state} to="/login">{tr?'Giriş yap':'Sign in'}</Link>}
      {mode === 'login' && <Link className="c-link" state={state} to="/signup">{tr?'Hesap oluştur':'Create account'}</Link>}
      {(mode==='login'||reset) && <Link className="c-link" to="/forgot-password">{tr?'Parolamı unuttum':'Forgot password?'}</Link>}
    </div>
  </section>
}

function EditProfile({lang}) {
  const tr = lang === 'tr'
  const {profile,reload} = useSession()
  const action = useAction()
  const {state} = useLocation()
  const navigate = useNavigate()
  function submit(e) {
    e.preventDefault()
    const fields = Object.fromEntries(new FormData(e.currentTarget))
    action.run(async () => {
      if (fields.website && !safeUrl(fields.website)) throw new Error('invalid')
      await write('save_profile',fields)
      reload()
      if (returnTo(state) !== '/account') navigate(returnTo(state), { replace:true })
    })
  }
  return <form className="c-panel c-form" onSubmit={submit} onChange={action.reset}>
    <h2>{tr?'Herkese açık profil':'Public profile'}</h2>
    <p className="muted">{tr?'Buraya kaydettiğiniz alanlar herkes tarafından görülebilir. Paylaşmak için önce profilinizi kaydedin.'
      :'Anyone can see the fields you save here. Save your profile before posting.'}</p>
    <label>{tr?'Kullanıcı adı':'Username'}
      <input name="username" autoComplete="username" autoCapitalize="none" required pattern="[a-z0-9_]{3,32}"
        maxLength={32} defaultValue={profile?.username} aria-describedby="username-hint"/>
      <small className="muted" id="username-hint">{tr?'3–32 karakter, a–z, 0–9 veya alt çizgi':'3–32 characters, a–z, 0–9 or underscore'}</small>
    </label>
    <label>{tr?'Görünen ad':'Display name'}<input name="display_name" maxLength={64} defaultValue={profile?.display_name}/></label>
    <label>{tr?'Hakkımda':'Bio'}<textarea name="bio" maxLength={500} rows={4} defaultValue={profile?.bio}/></label>
    <label>{tr?'Web sitesi (HTTPS)':'Website (HTTPS)'}<input name="website" type="url" maxLength={2048} defaultValue={profile?.website}/></label>
    <div className="c-actions">
      <button className="btn primary" disabled={action.busy}>{tr?'Profili kaydet':'Save profile'}</button>
      {profile && <Link className="c-link" to={'/profile/' + profile.username}>{tr?'Profilimi gör':'View profile'}</Link>}
    </div>
    <ActionState action={action} lang={lang}/>
  </form>
}

function Security({lang}) {
  const action = useAction()
  const tr = lang === 'tr'
  return <form className="c-form c-panel" onChange={action.reset} onSubmit={event=>{
    event.preventDefault()
    const form = event.currentTarget
    const password = new FormData(form).get('password')
    action.run(async () => {
      const client = await getClient()
      const {error} = await client.auth.updateUser({password})
      if (error) throw error
      form.reset()
    })
  }}>
    <h2>{tr?'Güvenlik':'Security'}</h2>
    <Password lang={lang}/>
    <button className="btn" disabled={action.busy}>{tr?'Parolayı değiştir':'Change password'}</button>
    <ActionState action={action} lang={lang}/>
  </form>
}

export function Account({lang}) {
  const tr = lang === 'tr'
  const request = useSession()
  const {user,admin,loading,expired} = request
  const navigate = useNavigate()
  const action = useAction()
  return <div className="c-form c-reading">
    <h1>{tr?'Hesap ayarları':'Account settings'}</h1>
    {request.linkError && <p role="alert">{errorText('expired',lang)}</p>}
    {request.connectionError ? <State lang={lang} request={request}/> : loading && !user ? <p role="status">{tr?'Yükleniyor…':'Loading…'}</p> : !user ? <>
      {expired && <p role="status">{errorText('auth_required',lang)}</p>}
      <Link className="c-link" to="/login">{tr?'Giriş yap':'Sign in'}</Link>
    </> : <>
      <div className="c-head"><span>{user.email}</span>
        <button className="btn" disabled={action.busy} onClick={() => action.run(async()=>{
          await request.signOut()
          navigate('/',{replace:true})
        })}>{tr?'Çıkış yap':'Sign out'}</button>
      </div>
      <ActionState lang={lang} action={action}/>
      <div className="c-actions">
        <Link className="c-link" to="/submit-tool">{tr?'Gönderilerim':'My submissions'}</Link>
        {admin && <Link className="c-link" to="/admin">{tr?'Yönetim':'Moderation'}</Link>}
        {admin && <Link className="c-link" to="/admin/blog">{tr?'Blog yönetimi':'Manage blog'}</Link>}
      </div>
      {request.error || loading ? <State lang={lang} request={request}/> : <EditProfile lang={lang} key={user.id}/>}
      <Security lang={lang}/>
    </>}
  </div>
}

export function Profile({lang}) {
  const {username} = useParams()
  const request = useRead('profile',{username})
  const tr = lang === 'tr'
  const profile = request.data
  const site = safeUrl(profile?.website)
  useEffect(()=>{if (profile) document.title = (profile.display_name || profile.username) + ' — ez4dev'},[profile,lang])
  return <div className="c-form c-reading">
    <Back to="/community">{tr?'Topluluk':'Community'}</Back>
    <h1>{profile?.display_name || profile?.username || (tr?'Profil':'Profile')}</h1>
    <State request={request} lang={lang}>{person=><>
      <p className="c-meta">@{person.username}</p>
      {person.bio && <p>{person.bio}</p>}
      {site && <a href={site} rel="noopener noreferrer nofollow ugc" target="_blank" className="c-link">{site}</a>}
      <h2>{tr?'Yayımlanan araçlar':'Published tools'}</h2>
      <Results action="tools" lang={lang} args={{author_id:person.id}} empty={tr?'Henüz yayımlanan araç yok.':'No tools published yet.'}>
        {items=><ul className="c-list">{items.map(tool=><li key={tool.id} className="c-row">
          <Link className="c-link" to={'/community/tools/'+tool.slug}>{tool.title}</Link>
          <time className="c-meta" dateTime={tool.published_at}>{dateText(tool.published_at,lang)}</time>
        </li>)}</ul>}
      </Results>
    </>}</State>
  </div>
}
