import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { createServer, loadEnv } from 'vite'

// Render index links, guides and policy text at build time. Tools stay browser-only.
const vite = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})
try {
  const { default: App, metadata } = await vite.ssrLoadModule('/src/App.jsx')
  const { communityRoutes } = await vite.ssrLoadModule('/src/community/routes.jsx')
  const { tools } = await vite.ssrLoadModule('/src/toolsRegistry.js')
  const basename = vite.config.base.replace(/\/$/, '') || '/'
  const template = await readFile('dist/index.html', 'utf8')
  if (basename === '/') {
    // Pages has native SPA fallback. A catch-all rewrite can mask static deep links.
    await unlink('dist/_redirects')
    const bootstrap = template.match(/<script>([\s\S]*?)<\/script>/)[1].replace(/\r\n?/g, '\n')
    const digest = createHash('sha256').update(bootstrap).digest('base64')
    const origin = loadEnv('production',process.cwd(),'VITE_').VITE_SUPABASE_URL
    const database = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(origin) ? new URL(origin).origin : ''
    const csp = [
      "default-src 'self'", "base-uri 'none'", "frame-ancestors 'none'", "object-src 'none'",
      "form-action 'self'", "frame-src 'none'", "worker-src 'self' blob:",
      "script-src 'self' 'sha256-" + digest + "' 'wasm-unsafe-eval'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com", "img-src 'self' data: blob:",
      "media-src 'self' data: blob:", "connect-src 'self' blob: data: " + database,
    ].join('; ')
    await writeFile('dist/_headers', [
      '/*', '  Content-Security-Policy: ' + csp, '  Referrer-Policy: no-referrer',
      '  X-Content-Type-Options: nosniff', '  X-Frame-Options: DENY',
      '  Permissions-Policy: camera=(), microphone=(), geolocation=()', '',
    ].join('\n'))
  }
  const paths = ['/', '/tools', '/about', '/privacy',
    ...communityRoutes.map(page => page.path).filter(path => !path.includes(':')), ...tools.map(t => '/tool/' + t.slug)]
  for (const path of paths) {
    const { title, description } = metadata(path, 'en')
    const markup = renderToStaticMarkup(createElement(StaticRouter, { basename, location: basename === '/' ? path : basename + path }, createElement(App)))
    const doc = template
      .replace(/<title>.*?<\/title>/, renderToStaticMarkup(createElement('title', null, title + ' — ez4dev')))
      .replace(/<meta name="description"[^>]*>/, renderToStaticMarkup(createElement('meta', {name: 'description', content: description})))
      .replace('<div id="root"></div>', () => '<div id="root">' + markup + '</div>')
    const folder = 'dist' + path
    await mkdir(folder, { recursive: true })
    await writeFile(folder + '/index.html', doc)
    // Serve both /tool/example and /tool/example/ on extensionless static hosts.
    if (path !== '/') await writeFile(folder + '.html', doc)
  }
  console.log('Generated static HTML for ' + paths.length + ' routes.')
} finally {
  await vite.close()
}
