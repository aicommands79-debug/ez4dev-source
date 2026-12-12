const colors = {
  n: '#10234b', b: '#2555ce', a: '#397cff', l: '#76bfff', w: '#e7faff',
  d: '#07182f', c: '#36e5fc', t: '#0b93cc', o: '#f67718', y: '#ffc442',
}

// Each sprite occupies its own 32px square. Pixel positions stay on the grid.
export function makeDemoSheet() {
  const sheet = document.createElement('canvas')
  sheet.width = 128
  sheet.height = 64
  const ctx = sheet.getContext('2d')
  ctx.imageSmoothingEnabled = false

  function stamp(x, y, rows) {
    rows.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) {
        const ink = colors[row[dx]]
        if (ink) {
          ctx.fillStyle = ink
          ctx.fillRect(x + dx, y + dy, 1, 1)
        }
      }
    })
  }

  for (let i = 0; i < 8; i++) {
    const rise = [0, 2, 3, 2, 0, -2, -3, -2][i]
    const blink = i === 5
    ctx.save()
    ctx.translate((i % 4) * 32, Math.floor(i / 4) * 32 - rise)
    stamp(13, 5, ['.nnn.', 'nwyyn', 'nyyon', '.nnn.', '..n..', '..n..'])
    stamp(13, 21, i % 2
      ? ['nnnnnn', 'nbbbbn', 'nnyynn', '.oyyo.', '..yy..', '...o..']
      : ['nnnnnn', 'nbbbbn', 'nnyynn', '.oyyo.', '..yo..'])
    stamp(7, 10, [
      '...nnnnnnnnnnnn...',
      '..nlwwwwwwlllaan..',
      '.nlwaaaaaaaabaaan.',
      '.nlaannnnnnnnnnan.',
      'nlaanndddddddddnnn',
      'nlabndddddddddddnn',
      'naabndddddddddddnn',
      'naabndddddddddddnn',
      'nbaandddddddddddnn',
      '.nbabnnnnnnnnnnnn.',
      '.nbbaaaaaaaaaabn..',
      '..nbbbblwwlbbbn...',
      '...nnnnnnnnnnn....',
    ])
    for (const x of [14, 20]) stamp(x, 15, blink ? ['..', '..', 'cc'] : ['ww', 'cc', 'tt'])
    const arm = ['.nn.', 'nlan', 'nabn', 'nbbn', '.nn.']
    const swing = [1, 0, -1, -1, -1, 0, 1, 1][i]
    stamp(3, 16 + swing, arm)
    stamp(25, 16 - swing, arm)
    if (i % 2 === 0) stamp(9, 23, ['c............t', '...t......c...'])
    else stamp(10, 24, ['t..........c', '..c......t..'])
    ctx.restore()
  }
  return sheet
}
