import { optimize } from 'svgo/browser'

// Limit references to the current drawing and embedded raster images.
function checkStyles(value) {
  const css = value.replace(/\/\*[\s\S]*?\*\//g, '')
  if (/\\|@import|image-set\s*\(|url\s*\(\s*(?!\s*['"]?#)/i.test(css)) throw new Error('resource')
}

function verify(root) {
  const roots = root.children.filter(node => node.type === 'element')
  if (roots.length !== 1 || roots[0].name !== 'svg') throw new Error('svg')
  const { attributes } = roots[0]
  attributes.xmlns ??= 'http://www.w3.org/2000/svg'
  if (attributes.xmlns !== 'http://www.w3.org/2000/svg') throw new Error('namespace')
  return {
    element: {
      enter(node, parent) {
        const name = node.name.split(':').at(-1).toLowerCase()
        if (['foreignobject', 'script', 'iframe', 'object', 'embed'].includes(name)) {
          parent.children = parent.children.filter(child => child !== node)
          return
        }
        if (name === 'style') checkStyles(node.children.map(n => n.value).join(''))
        for (const [key, value] of Object.entries(node.attributes)) {
          const attr = key.split(':').at(-1).toLowerCase()
          if (attr.startsWith('on')) delete node.attributes[key]
          if (attr === 'base') throw new Error('base')
          if (attr === 'href' || attr === 'src') {
            const raster = name === 'image' && /^data:image\/(?:png|jpeg|gif|webp|avif);base64,/i.test(value)
            if (!raster && !value.trim().startsWith('#')) throw new Error('resource')
          }
          if (attr === 'attributename' && /(?:href|src|on\w+|style)$/i.test(value)) throw new Error('animation')
          if (attr === 'style' || /url\s*\(/i.test(value)) checkStyles(value)
        }
      },
    },
  }
}

self.onmessage = ({ data: { source, precision, multipass } }) => {
  try {
    if (/<!ENTITY|<\?xml-stylesheet/i.test(source)) throw new Error('unsupported')
    const { data } = optimize(source, {
      multipass, floatPrecision: precision,
      plugins: [{ name: 'verifySVG', fn: verify }, 'removeScripts', 'preset-default'],
    })
    self.postMessage({ data })
  } catch {
    self.postMessage({ error: 'format' })
  }
}
