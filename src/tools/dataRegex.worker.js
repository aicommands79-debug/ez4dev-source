const outputLimit = 2 * 1024 * 1024

function evaluate({ pattern, flags, source, replacement }) {
  if (source.length > 1024 * 1024 || pattern.length > 4096 || replacement.length > 4096) return { issue: 'size' }
  const expression = new RegExp(pattern, flags)
  const sequence = expression.global ? source.matchAll(expression) : [expression.exec(source)]
  const matches = []
  let budget = outputLimit
  let captureCount = 0
  let estimated = source.length
  const references = replacement.match(/\$(?:[1-9]|0\d|<|&)/g)?.length || 0
  const contexts = replacement.match(/\$['\x60]/g)?.length || 0
  for (const match of sequence) {
    if (!match) break
    captureCount += match.length
    if (matches.length >= 5000 || captureCount > 50000) return { issue: 'count' }
    let longest = 0
    for (const part of match) {
      const length = part?.length || 0
      longest = Math.max(longest, length)
      budget -= length
    }
    if (budget < 0) return { issue: 'size' }
    // Account for lookahead captures and repeated references before native replacement.
    estimated += replacement.length + references * longest + contexts * source.length - match[0].length
    matches.push({ index: match.index, text: match[0], groups: match.slice(1), named: match.groups })
  }
  expression.lastIndex = 0
  const replaced = estimated <= outputLimit ? source.replace(expression, replacement) : null
  return { matches, replaced }
}

self.onmessage = ({ data }) => {
  try {
    self.postMessage(evaluate(data))
  } catch {
    self.postMessage({ issue: 'pattern' })
  }
}
