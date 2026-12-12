export function serializeJSON(source, indent) {
  // Validate first, then edit only whitespace outside strings. Parsing and
  // stringifying the result would round large integers and reorder some keys.
  JSON.parse(source)
  const tokens = /"(?:[^"\\]|\\.)*"|[^\s"{}[\],:]+|[{}[\],:]/g
  let output = ''
  let depth = 0
  let previous = ''
  const newline = () => '\n' + indent.repeat(depth)

  for (const [token] of source.matchAll(tokens)) {
    if (indent) {
      if (token === '}' || token === ']') {
        depth--
        if (previous !== '{' && previous !== '[') output += newline()
      } else if (previous === ',' || previous === '{' || previous === '[') {
        output += newline()
      } else if (previous === ':') {
        output += ' '
      }
      if (token === '{' || token === '[') depth++
    }
    output += token
    if (output.length > 16 * 1024 * 1024) throw new RangeError()
    previous = token
  }
  return output
}

export function encodeBase64(source) {
  const bytes = new TextEncoder().encode(source)
  if (bytes.toBase64) return bytes.toBase64()
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  }
  return btoa(binary)
}

export function decodeBase64(source) {
  const binary = atob(source.replaceAll('-', '+').replaceAll('_', '/'))
  const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0))
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
}
