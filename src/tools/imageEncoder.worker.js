import avif from '@jsquash/avif/codec/enc/avif_enc.js'
import avifUrl from '@jsquash/avif/codec/enc/avif_enc.wasm?url'
import { defaultOptions as avifOptions } from '@jsquash/avif/meta.js'
import webp from '@jsquash/webp/codec/enc/webp_enc.js'
import webpUrl from '@jsquash/webp/codec/enc/webp_enc.wasm?url'
import { defaultOptions as webpOptions } from '@jsquash/webp/meta.js'

// Use the single-thread codec. SharedArrayBuffer isn't available on GitHub Pages.
self.onmessage = async ({ data: { pixels, width, height, quality, format } }) => {
  try {
    const isAvif = format === 'avif'
    const create = isAvif ? avif : webp
    const encoder = await create({ locateFile: () => isAvif ? avifUrl : webpUrl })
    const options = isAvif ? { ...avifOptions, quality, speed: 8 } : { ...webpOptions, quality }
    const data = encoder.encode(new Uint8Array(pixels), width, height, options)
    if (!data?.byteLength) throw new Error(format)
    self.postMessage(new Blob([data], { type: 'image/' + format }))
  } catch {
    self.postMessage(null)
  }
}
