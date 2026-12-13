import { ArrowUpRight } from 'lucide-react'
import { Author, dateText, safeUrl } from './shared.jsx'
import './directory.css'

// Review links are always explicit. Rendering a submission must not contact the site.
export function toolUrl(value) {
  if (!value || value.length > 2048 || /[\s\\\u0000-\u001f\u007f]/.test(value)) return null
  if (!/^https:\/\/(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z](?:[a-z\d-]{0,61}[a-z\d])?(?::443)?(?:[/?#]|$)/i.test(value)) return null
  const href = safeUrl(value)
  if (!href) return null
  const parsed = new URL(href)
  if (/\.(local|localhost|internal|localdomain)$/i.test(parsed.hostname)) return null
  if (parsed.origin === globalThis.location?.origin || parsed.username || parsed.password) return null
  return parsed
}

function External({ target, children }) {
  return <a className="c-link ct-link" href={target.href} target="_blank" rel="noopener noreferrer nofollow ugc"
    referrerPolicy="no-referrer">{children} <ArrowUpRight aria-hidden="true" size={16}/></a>
}

export function Byline({ tool, lang }) {
  return <div className="c-meta">
    <Author author={tool.author} lang={lang}/>
    <span>{lang === 'tr' ? 'Sürüm ' : 'Version '}{tool.version}</span>
    {tool.published_at && <time dateTime={tool.published_at}>{dateText(tool.published_at, lang)}</time>}
  </div>
}

export function ToolInfo({ tool, lang, review = false }) {
  const t = (en, tr) => lang === 'tr' ? tr : en
  const target = toolUrl(tool.url)
  const Heading = review ? 'h3' : 'h2'
  return <div className="ct-info">
    <Byline tool={tool} lang={lang}/>
    <p>{tool.summary}</p>
    <div className="c-meta">
      <span>{t('Category', 'Kategori')} · {tool.category}</span>
      <span>{t('License', 'Lisans')} · {tool.license}</span>
    </div>
    <p className="ct-preserve">{tool.description}</p>
    <section className="ct-launch">
      <Heading>{t('Requested permissions', 'İstenen izinler')}</Heading>
      {tool.permissions.length
        ? <ul className="ct-permissions">{tool.permissions.map((item, i) => <li key={i}>{item}</li>)}</ul>
        : <p>{t('The developer declared no permissions.', 'Geliştirici izin gerekmediğini belirtti.')}</p>}
      <p className="muted">{t(
        'These links open another site in a new tab. Review its privacy terms before sharing files or granting access.',
        'Bağlantılar başka bir siteyi yeni sekmede açar. Dosya paylaşmadan veya izin vermeden önce sitenin gizlilik koşullarını inceleyin.'
      )}</p>
      {target ? <>
        <p className="ct-url" dir="ltr">{target.href}</p>
        <External target={target}>{review ? t('Inspect submitted link', 'Gönderilen bağlantıyı incele')
          : t('Open on ', 'Şu sitede aç · ') + target.hostname}</External>
      </> : <p role="alert" className="error">{t('Invalid external link.', 'Geçersiz dış bağlantı.')}</p>}
      {tool.screenshots.length > 0 && <div>
        <Heading>{t('Screenshot links', 'Ekran görüntüsü bağlantıları')}</Heading>
        <ul>{tool.screenshots.map((url, i) => {
          const shot = toolUrl(url)
          return <li key={i}>{shot ? <External target={shot}>{i + 1} · {shot.href}</External> :
            <span className="error">{t('Invalid link', 'Geçersiz bağlantı')}</span>}</li>
        })}</ul>
      </div>}
    </section>
    <div>
      <Heading>{t('Changelog', 'Değişiklikler')}</Heading>
      <p className="ct-preserve">{tool.changelog || t('No changes listed.', 'Değişiklik belirtilmedi.')}</p>
    </div>
  </div>
}
