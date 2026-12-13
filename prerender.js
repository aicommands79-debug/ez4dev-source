import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { createServer } from 'vite'

// Render index links, guides and policy text at build time. Tools stay browser-only.
const vite = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
})
try {
  const { default: App, metadata } = await vite.ssrLoadModule('/src/App.jsx')
  const { tools } = await vite.ssrLoadModule('/src/toolsRegistry.js')
  const basename = vite.config.base.replace(/\/$/, '') || '/'
  const template = await readFile('dist/index.html', 'utf8')
  const paths = ['/', '/tools', '/about', '/privacy', ...tools.map(t => '/tool/' + t.slug)]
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
