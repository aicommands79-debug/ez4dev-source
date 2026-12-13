import { useMemo } from 'react'
import MarkdownIt from 'markdown-it'
import { safeUrl } from './shared.jsx'

// Parse Markdown into tokens and construct a small set of React elements.
// User text is escaped by React. No HTML, scripts, embeds or remote images.
const parser = new MarkdownIt({ html: false, linkify: false, maxNesting: 24 })
const allowed = new Set(['p','blockquote','ol','ul','li','em','strong','s','table','thead','tbody','tr','th','td'])

function hrefOf(input) {
  if (/^\/(?:tool|tools|community|forum|blog|profile)(?:\/|\?|$)/.test(input) && !/[\\\s]/.test(input)) {
    return import.meta.env.BASE_URL + input.slice(1)
  }
  return safeUrl(input)
}

function render(tokens, lang, level) {
  const stack = [{ items: [] }]
  const tr = lang === 'tr'
  let rank = level - 1
  for (const [i, token] of tokens.entries()) {
    const {type,content,tag} = token
    const items = stack.at(-1).items
    if (token.nesting === 1) {
      stack.push({ token, items: [] })
    } else if (token.nesting === -1) {
      const { token:open, items:children } = stack.pop()
      const out = stack.at(-1).items
      if (type === 'link_close') {
        const href = hrefOf(open.attrGet('href') || '')
        out.push(href ? <a key={i} className="c-link" href={href} rel="nofollow ugc noopener noreferrer">{children}</a> : children)
      } else if (type === 'heading_close') {
        rank = Math.min(level + Number(tag.slice(1)) - 1, rank + 1, 6)
        const Heading = 'h' + rank
        out.push(<Heading key={i}>{children}</Heading>)
      } else if (type === 'table_close') {
        out.push(<div key={i} className="c-scroll" tabIndex={0} role="region" aria-label={tr ? 'Tablo' : 'Table'}><table>{children}</table></div>)
      } else if (allowed.has(tag) && !open.hidden) {
        const Element = tag
        out.push(<Element key={i} start={tag === 'ol' ? open.attrGet('start') ?? undefined : undefined}>{children}</Element>)
      } else out.push(children)
    } else if (type === 'inline') items.push(render(token.children,lang,level))
    else if (type === 'text' || type === 'text_special') items.push(content)
    else if (type === 'softbreak') items.push('\n')
    else if (type === 'hardbreak') items.push(<br key={i}/>)
    else if (type === 'hr') items.push(<hr key={i}/>)
    else if (type === 'code_inline') items.push(<code key={i}>{content}</code>)
    else if (type === 'fence' || type === 'code_block') {
      items.push(<pre key={i} tabIndex={0} role="region" aria-label={tr ? 'Kod' : 'Code'}><code>{content}</code></pre>)
    } else if (type === 'image') {
      const href = safeUrl(token.attrGet('src'))
      const label = content || (tr ? 'Görsel' : 'Image')
      items.push(<span key={i} className="c-image-ref">
        {href ? <a href={href} className="c-link" rel="nofollow ugc noopener noreferrer" target="_blank">
          {label} · {tr ? 'Dış görsel' : 'External image'} ({new URL(href).hostname})
        </a> : label}
        {token.attrGet('title') && <small>{token.attrGet('title')}</small>}
      </span>)
    }
  }
  return stack[0].items
}

export default function Markdown({text = '', lang, level = 2}) {
  const result = useMemo(() => {
    try { return render(parser.parse(text, {}), lang,level) }
    catch { return text }
  }, [text,lang,level])
  return <div className="c-markdown">{result}</div>
}
