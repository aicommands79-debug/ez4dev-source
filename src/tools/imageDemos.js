/** Small, original pixel-art examples. Nothing is fetched when a tool opens. */
function pixelArt(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  context.imageSmoothingEnabled = false

  function rect(color, x, y, w = 1, h = 1) {
    context.fillStyle = color
    context.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  function stamp(pattern, colors, left, top) {
    pattern.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (colors[row[x]]) rect(colors[row[x]], left + x, top + y)
      }
    })
  }

  // Stable placement of small details across reloads.
  let seed = 57
  function random(range) {
    seed = (seed * 16807) % 2147483647
    return Math.floor(seed / 2147483647 * range)
  }
  return { canvas, rect, stamp, random }
}

export function rocket() {
  const { canvas, stamp } = pixelArt(32, 32)
  stamp([
    '                         kkkkk',
    '                      kkkhhrrk',
    '                    kkwwkhhrdk',
    '                  kkwwwwbkrddk',
    '                kkwwwwwwwbkddk',
    '               kwwwwwwwwwwbkk',
    '        kkkkkkkwwwkkkkwwwbbsk',
    '      kkrrrddkwwwklllvkwwbbsk',
    '    kkhhhhddkwwwklwwlvkkbbbsk',
    '   khhrrrddkwwwwklwlcvkbbssk',
    '   kkkkkkkkwwwwwkllccvkbbssk',
    '         kwwwwwwwkvvvkbbssk',
    '        kskwwwbwwbkkkbbbssk',
    '       ksvskwbbbrbbbbbsssk',
    '       kvvvsksrrrbbbssssdk',
    '        kkvsrrrdbbssssdkdk',
    '       ooykrrrdsksssdkkrdk',
    '      oywwkrrdvvskkdkkrrdk',
    '     oyywkrdkvvvk  kkhrrdk',
    '   ooywwkrdkoykk    khrrdk',
    '      oykkwyyyo     khrrdk',
    '    oooywwyyo       khrrk',
    '   ooyywyyo         khrrk',
    '  ooyyyyo           khrk',
    '   ooo              khk',
    '  o                 kk',
  ], {
    k: '#101f42', w: '#ffffff', b: '#c0e0fa', s: '#628cc2', v: '#29477f',
    h: '#ff9975', r: '#ff494a', d: '#bf2748', c: '#2263ef', l: '#50d9ff',
    o: '#ff8127', y: '#ffd646',
  }, 0, 2)
  const star = ['  s', '  s', 'sssss', '  s', '  s']
  stamp(star, { s: '#2563eb' }, 8, 1)
  stamp(star, { s: '#ffae27' }, 26, 19)
  stamp([' s', 'sss', ' s'], { s: '#ffae27' }, 2, 15)
  stamp([' s', 'sss', ' s'], { s: '#2563eb' }, 13, 28)
  return canvas
}

export function river() {
  const { canvas, rect, stamp, random } = pixelArt(64, 64)
  rect('#89ce69', 0, 0, 64, 64)
  for (let i = 0; i < 230; i++) {
    rect(i % 4 ? '#73bf62' : '#a5e06a', random(63), random(64), 2, 1)
  }
  for (let y = 0; y < 64; y++) {
    const bend = 2 * Math.round(3 * Math.sin(y * Math.PI / 32))
    const x = 32 + bend
    const w = 8 + Math.round(Math.sin(y * Math.PI / 16))
    const bands = ['#64ae54', '#d6de7e', '#ab744e', '#2165b3', '#389be0']
    for (let i = 0; i < bands.length; i++) {
      const extent = w + 4 - i
      rect(bands[i], x - extent, y, extent * 2)
    }
    if (y % 4 === 1) rect('#78e3ee', x - w, y, 4)
    if (y % 3 === 1) rect('#78e3ee', x + w - 3, y, 3)
    if (y % 6 === 0) rect('#9deee8', x - 6 + random(8), y, 4)
  }

  for (let x = 0; x < 64; x++) {
    if (x > 17 && x < 46) continue
    const y = 32 + Math.round(Math.sin(x * Math.PI / 16))
    rect('#ded47b', x, y - 4, 1, 9)
    rect('#f7d69a', x, y - 3, 1, 7)
    if (x % 5 === 1) rect('#daa870', x, y - 2 + random(5), 2)
  }
  // Wooden footbridge.
  rect('#704637', 17, 26, 30, 13)
  for (let x = 17; x < 47; x += 3) {
    rect('#d38d52', x, 27, 2, 10)
    rect('#ffd48a', x, 27, 1, 9)
  }
  for (const y of [24, 35]) {
    rect('#704637', 17, y + 1, 30, 2)
    rect('#f7bd70', 17, y + 1, 30, 1)
    for (const x of [17, 30, 44]) {
      rect('#704637', x, y, 3, 4)
      rect('#ffdc8a', x, y, 3)
    }
  }

  const pine = [
    '    d', '   dhd', '   dhd', '  dhhgd', '  dhggd', ' dhhhggd', 'ddhgsgsdd',
    '  dhggd', ' dhhhggd', 'dhhhgggsd', 'ddhggssdd', '  ddddd', '   tbt', '   ttt',
  ]
  const leaves = {
    d: '#185649', g: '#16835a', h: '#42b761', s: '#186d56', t: '#633f39', b: '#cf874d',
  }
  for (const [x, y] of [[9, 1], [44, 0], [1, 8], [13, 12], [54, 9], [6, 37], [46, 40], [2, 46], [53, 50]]) {
    rect('#56a35c', x - 1, y + 12, 11, 2)
    stamp(pine, leaves, x, y)
  }
  for (const [x, y] of [[3, 2], [17, 7], [9, 23], [49, 17], [57, 25], [1, 40], [15, 53], [7, 60], [44, 57], [56, 44]]) {
    stamp([' f', 'fyf', ' f', ' g'], { f: '#fffbd8', g: '#31753f', y: '#ff973e' }, x, y)
  }
  return canvas
}

export function sunset() {
  const { canvas, rect, random } = pixelArt(192, 120)
  const sky = ['#373579', '#6a53aa', '#b563a0', '#e87b87', '#ffaa75', '#ffcc84']
  sky.forEach((color, i) => rect(color, 0, i * 11, 192, 11))
  for (let i = 0; i < 420; i++) {
    const band = 1 + random(5)
    rect(sky[band], random(192), band * 11 - 1 - random(4), random(16) + 1)
  }
  for (let i = 0; i < 40; i++) rect('#fff4b0', random(192), random(24))
  for (const [x, y] of [[49, 19], [128, 7], [164, 16]]) {
    rect('#fff4b0', x - 1, y, 3)
    rect('#fff4b0', x, y - 1, 1, 3)
  }
  for (let y = -15; y <= 15; y++) {
    const w = Math.round(Math.sqrt(239 - y * y))
    rect('#fff4b0', 104 - w, 48 + y, w * 2)
  }
  for (let i = 0; i < 28; i++) {
    const y = 20 + random(31)
    rect(sky[Math.ceil(y / 11)], random(190), y, 3 + random(30))
  }

  function mountains(profile, color, light) {
    for (let i = 1; i < profile.length; i++) {
      const [x0, y0] = profile[i - 1]
      const [x1, y1] = profile[i]
      for (let x = x0; x < x1; x++) {
        const y = Math.round(y0 + (x - x0) / (x1 - x0) * (y1 - y0)) + random(2)
        rect(color, x, y, 1, 78 - y)
        if ((x < 104) === (y1 > y0)) rect(light, x, y, 1, 1 + random(3))
      }
    }
  }
  mountains([[0, 31], [19, 48], [41, 28], [64, 51], [72, 44], [96, 65], [119, 53], [127, 58], [153, 34], [192, 60]], '#92508c', '#e87b87')
  mountains([[0, 45], [25, 57], [36, 53], [71, 67], [88, 59], [111, 70], [138, 52], [147, 59], [175, 39], [192, 47]], '#543882', '#b563a0')
  rect('#6a53aa', 0, 72, 192, 48)
  for (let i = 0; i < 390; i++) {
    const y = 72 + random(48)
    rect(y < 90 ? '#b563a0' : '#373579', random(192), y, 2 + random(19))
    if (i % 3 === 1) {
      const w = 3 + random(14)
      rect(sky[3 + random(3)], 104 + random(29) - 14 - w / 2, y, w)
    }
  }

  function pines(width, base, size, color) {
    for (const side of [-1, 1]) {
      for (let delta = 0; delta < width; delta++) {
        const x = side === 1 ? delta : 191 - delta
        const slope = 1 - delta / width
        const y = Math.round(base - 14 * slope)
        rect(color, x, y, 1, base - y + 1)
        if (delta % 4) continue
        const h = Math.round(slope * (random(size) + size * 0.45) + 1)
        for (let j = 0; j < h; j++) {
          const w = Math.floor(j / 7 + (j % 5) / 4)
          rect(color, x - w, y - h + j, 2 * w + 1)
        }
      }
    }
  }
  pines(74, 80, 19, '#373579')
  pines(54, 96, 22, '#242558')
  pines(80, 119, 54, '#121937')
  return canvas
}
