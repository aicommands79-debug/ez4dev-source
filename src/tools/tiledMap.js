export const sampleMap = {
  type: 'map', width: 20, height: 12, tilewidth: 16, tileheight: 16, orientation: 'orthogonal',
  tilesets: [{ name: 'Terrain', firstgid: 1, tilecount: 4 }],
  layers: [
    {
      name: 'Terrain', type: 'tilelayer', width: 20, height: 12,
      data: Array.from({ length: 240 }, (_, i) => {
        const x = i % 20, y = Math.floor(i / 20)
        const bank = Math.floor(1.5 * Math.cos(y * 0.6)) + 9
        if (y === 5 || y === 6) return 3
        if (Math.abs(x - bank) < 2) return 2
        return x === 0 || x === 19 || y === 0 || y === 11 || (i * 23) % 41 < 4 ? 4 : 1
      }),
    },
    {
      name: 'Entities', type: 'objectgroup',
      objects: [{ id: 1, name: 'Spawn', x: 32, y: 80, width: 16, height: 16 },
        { id: 2, name: 'Exit', x: 272, y: 80, width: 16, height: 16 }],
    },
  ],
}

function check(test, reason = 'format') {
  if (!test) throw new Error(reason)
}

const dimension = n => Number.isInteger(n) && n >= 0 && n <= 1000000
function coordinate(n = 0) {
  check(Number.isFinite(n) && Math.abs(n) < 1000000000)
  return n
}

function readData(data, layer) {
  if (Array.isArray(data)) return data
  check(!layer.compression && layer.encoding === 'base64' && typeof data === 'string', 'encoding')
  const bytes = atob(data)
  check(bytes.length % 4 === 0)
  const view = new DataView(Uint8Array.from(bytes, ch => ch.charCodeAt(0)).buffer)
  return Uint32Array.from({ length: bytes.length / 4 }, (_, i) => view.getUint32(i * 4, true))
}

function readTilesets(tilesets) {
  check(Array.isArray(tilesets) && tilesets.length <= 4096)
  return tilesets.map(set => {
    check(Number.isInteger(set.firstgid) && set.firstgid > 0 && set.firstgid <= 0x0fffffff)
    if (set.tilecount !== undefined) check(Number.isInteger(set.tilecount) && set.tilecount >= 0)
    const sparse = !set.image && Array.isArray(set.tiles) && set.tiles.length === set.tilecount
    return {
      first: set.firstgid,
      count: set.tilecount,
      ids: sparse ? new Set(set.tiles.map(tile => tile.id)) : null,
    }
  }).sort((a, b) => a.first - b.first)
}

// Flip and rotation flags occupy the upper four bits, including on non-hexagonal maps.
function readId(raw, sets) {
  if (raw === 0) return 0
  if (!Number.isInteger(raw) || raw < 0 || raw > 0xffffffff) return -1
  const gid = raw & 0x0fffffff
  let low = 0, high = sets.length
  while (low < high) {
    const mid = (low + high) >> 1
    if (sets[mid].first > gid) high = mid
    else low = mid + 1
  }
  const set = sets[low - 1]
  if (!set) return -1
  const local = gid - set.first
  if (set.ids ? !set.ids.has(local) : local >= set.count) return -1
  return gid
}

export function inspectMap(map) {
  check(Array.isArray(map.layers) && dimension(map.width) && dimension(map.height)
    && dimension(map.tilewidth) && dimension(map.tileheight) && map.tilewidth && map.tileheight)
  const sets = readTilesets(map.tilesets || [])
  const layers = []
  let total = 0, count = 0, objectCount = 0
  let left = 0, top = 0, right = map.width, bottom = map.height
  if (!map.width || !map.height) { left = top = Infinity; right = bottom = -Infinity }

  function bounds(x, y, w, h) {
    left = Math.min(left, Math.floor(x))
    top = Math.min(top, Math.floor(y))
    right = Math.max(right, Math.ceil(x + w))
    bottom = Math.max(bottom, Math.ceil(y + h))
  }

  function visit(list, parentX = 0, parentY = 0, parentName = '', depth = 0) {
    check(Array.isArray(list))
    check(depth <= 24, 'size')
    for (const layer of list) {
      check(++count <= 512, 'size')
      const name = parentName + String(layer.name || '#' + count).slice(0, 100)
      const dx = parentX + coordinate(layer.x) + coordinate(layer.offsetx) / map.tilewidth
      const dy = parentY + coordinate(layer.y) + coordinate(layer.offsety) / map.tileheight
      if (layer.type === 'group') {
        visit(layer.layers, dx, dy, name + ' / ', depth + 1)
        continue
      }
      const row = { name, type: layer.type, chunks: [], objects: [], invalid: 0, used: 0, issues: [] }
      const validate = (value, x, y) => {
        const gid = readId(value, sets)
        if (gid === -1) {
          row.invalid++
          if (row.issues.length < 20) row.issues.push({ x, y, gid: Number.isInteger(value) ? value & 0x0fffffff : '?' })
        } else if (gid) row.used++
        return gid
      }

      if (layer.type === 'tilelayer') {
        const chunks = layer.chunks ?? [{ data: layer.data, width: layer.width ?? map.width, height: layer.height ?? map.height }]
        check(Array.isArray(chunks) && chunks.length <= 8192)
        for (const chunk of chunks) {
          const { width, height } = chunk
          check(dimension(width) && dimension(height) && width && height)
          total += width * height
          check(total <= 1000000, 'size')
          const data = readData(chunk.data, layer)
          check(data.length === width * height, 'length')
          const x = dx + coordinate(chunk.x), y = dy + coordinate(chunk.y)
          bounds(x, y, width, height)
          const ids = Int32Array.from(data, (value, i) => validate(value, x + i % width, y + Math.floor(i / width)))
          row.chunks.push({ x, y, width, height, ids })
        }
      } else if (layer.type === 'objectgroup') {
        check(Array.isArray(layer.objects))
        objectCount += layer.objects.length
        check(objectCount <= 10000, 'size')
        for (const obj of layer.objects) {
          const x = dx + coordinate(obj.x) / map.tilewidth
          const y = dy + coordinate(obj.y) / map.tileheight
          const w = Math.max(0.5, coordinate(obj.width) / map.tilewidth)
          const h = Math.max(0.5, coordinate(obj.height) / map.tileheight)
          const gid = obj.gid === undefined ? 0 : validate(obj.gid, x, y)
          const y0 = gid ? y - h : y
          bounds(x, y0, w, h)
          row.objects.push({ name: String(obj.name || '#' + obj.id).slice(0, 150), x, y, y0, w, h, gid })
        }
      } else check(layer.type === 'imagelayer')
      layers.push(row)
    }
  }

  visit(map.layers)
  check(Number.isFinite(left) && bottom > top && right > left)
  return {
    layers, objectCount, left, top, width: right - left, height: bottom - top,
    tilewidth: map.tilewidth, tileheight: map.tileheight,
    unverified: sets.some(set => set.count === undefined),
    invalid: layers.reduce((sum, layer) => sum + layer.invalid, 0),
  }
}
