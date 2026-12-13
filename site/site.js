// Draw a responsive pixel landscape on a small, whole-pixel grid.
function landscape() {
  const frame = document.getElementById('valley')
  const w = frame.clientWidth,
    h = frame.clientHeight
  const mobile = w <= 760
  const support = document.querySelector('.support')
  const baseline = support.getBoundingClientRect().bottom - frame.getBoundingClientRect().top
  // Leave room between the speech bubbles and the last line of copy on tablets.
  const room = (h - baseline - 26 - h * (mobile ? 0.093 : 0.117)) / 46
  const size = Math.max(2.3, Math.min(w / (mobile ? 147 : 200) + 0.6, h / 167, 7, w < 1000 ? room : 7))
  const width = Math.round(w / size),
    height = Math.round(h / size)
  const blue = '#285aff',
    white = '#fff'
  let seed = 325
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const round = Math.round
  const path = (d, c) => `<path fill="${c}" d="${d}"/>`
  const rect = (x, y, a, b, c) => path(`M${x} ${y}h${a}v${b}h-${a}Z`, c)
  const group = (x, y, inside, attr = '') =>
    `<g transform="translate(${round(x)} ${round(y)})" ${attr}>${inside}</g>`
  function pixels(lines, palette) {
    const hashes = {}
    lines.forEach((s, y) => {
      for (let i = 0; i < s.length;) {
        const ch = s[i]
        let j = i + 1
        while (s[j] === ch) j++
        if (palette[ch]) hashes[ch] = (hashes[ch] || '') + `M${i} ${y}h${j - i}v1H${i}Z`
        i = j
      }
    })
    return Object.entries(hashes)
      .map(([ch, d]) => path(d, palette[ch]))
      .join('')
  }
  const cloud = (x, y, k = 1) =>
    group(
      x,
      y,
      `<g transform="scale(${k})">` +
        path('M0 10h3V8h4V5h3V3h3V1h8v2h3v3h3V5h5v2h3v2h4v2h-4v1H1Z', '#d4e4ff') +
        path('M0 9h3V7h4V4h3V2h3V0h8v2h3v3h3V4h5v2h3v2h4v2H0Z', '#e7f0ff') +
        path('M4 8h4V5h3V3h3V1h7v1h2v3h-5V4h-4v2h-3v2Z', white) +
        path('M18 13h8v1h-8zm10 0h3v1h-3Z', '#dae8ff') +
        '</g>',
    )
  let art = ''
  if (!mobile) {
    art += cloud(width * 0.072 - 10, height * 0.27, 0.92) + cloud(width * 0.85, height * 0.225, 0.78)
    art += cloud(-14, height * 0.52, 1.3) + cloud(width - 22, height * 0.47, 1.15)
    art += cloud(width * 0.22, height * 0.145, 0.45) + cloud(width * 0.74, height * 0.36, 0.5)
  } else {
    art += cloud(-9, height * 0.14, 0.65) + cloud(width - 15, height * 0.17, 0.65)
    art += cloud(-11, height * 0.61, 0.75) + cloud(width - 10, height * 0.59, 0.7)
  }
  for (const [x, y, k] of [
    [0.055, 0.43, 1],
    [0.224, 0.385, 0.89],
    [0.17, 0.54, 0.52],
    [0.198, 0.248, 0.65],
    [0.833, 0.43, 1],
    [0.939, 0.345, 0.62],
    [0.799, 0.55, 0.72],
    [0.672, 0.715, 0.65],
    [0.39, 0.8, 0.45],
    [0.085, 0.18, 0.46],
  ]) {
    if ((mobile && y * h < baseline + 20) || (!mobile && w < 1080 && x > 0.18 && x < 0.82)) continue
    art += group(
      x * width,
      y * height,
      `<g transform="scale(${k})">` + path('M0 -2h1v2h2v1H1v2H0V1h-2V0h2Z', '#80a6ff') + '</g>',
    )
  }
  const heroX = round(width * (mobile ? 0.21 : w < 1000 ? 0.115 : 0.172))
  const ground = round(Math.min(height * (mobile ? 0.093 : 0.117), mobile ? 29 : 26))
  const hills = (f, color) => {
    let d = `M0 ${height}`
    for (let x = 0; x <= width; x++) d += `V${height - round(f(x))}h1`
    return path(d + `V${height}Z`, color)
  }
  const edge = (x) => Math.abs((x * 2) / width - 1)
  const far = (x) =>
    ground * (0.82 + edge(x) * 0.68) +
    Math.sin(x * 0.087) * 3 +
    Math.cos(x * 0.167) * 2 +
    Math.cos(x * 0.27) +
    random()
  art += hills(far, '#d7e7ff')
  const pine = (x, y, k, c) =>
    group(
      x,
      y,
      `<g transform="scale(${k})">` +
        path('M0 0v-3h-4v-2h1v-1h1v-2h-1v-1h1v-2h1v-2h1v-2h1v2h1v2h1v2h1v1H3v2h1v1h1v2H1v3Z', c) +
        '</g>',
    )
  for (const [step, color] of [
    [0, '#b1ceff'],
    [1, '#749fff'],
  ]) {
    const curve = (x) =>
      ground * (0.58 - step * 0.22 + edge(x) ** 2 * (0.83 - step * 0.12)) +
      Math.sin(x * 0.066 + step * 4) * 2 +
      Math.sin(x * 0.19 + step) * 1.5
    for (let x = 0; x < width; x += round(random() * 4) + 1) {
      const y = height - curve(x) + 2
      art += pine(x, y, 0.19 + random() * (0.29 + edge(x) ** 3 * 0.74), color)
    }
    art += hills((x) => curve(x) + random(), color)
  }
  const land = (x) => {
    const dx = Math.min(x, width - x) - heroX
    if (dx <= -13) return ground + round((-dx - 13) * 0.24 + 1.4 * Math.cos(x * 0.3))
    if (dx <= 14) return ground
    return Math.max(1, ground - 3 - Math.floor((dx - 14) / 3) * 3)
  }
  for (let x = 0; x < width; x += 3) {
    const dx = Math.abs(Math.min(x, width - x) - heroX)
    if (dx < 12) continue
    const y = height - land(x)
    if (random() > 0.29)
      art += group(
        x,
        y,
        random() < 0.45
          ? path('M0 0v-3h1v2h1v-1h1v2Z', blue)
          : path('M0 0v-2h-1v-1h2v2h1v-3h1v4Z', blue),
      )
    if (random() < 0.18)
      art += group(
        x,
        y,
        path('M0 0v-5h1v5Zm0-1h-2v-2h1v1h1Z', blue) + path('M0-7h1v1h1v1h-3v-1h1Z', '#5489ff'),
      )
  }
  art += hills(land, blue)
  for (let x = 0; x < width; x++) {
    const y = height - land(x)
    if (random() > 0.5) art += rect(x, y + 1, 1, 1, '#678dff')
    if (random() > 0.64) art += rect(x, y + round(random() * 9) + 3, 2, 1, '#1647d4')
  }
  const left = [
    '...........BBB.........',
    '...........BWB.........',
    '...........BBB.........',
    '............N..........',
    '......BBBBBBBBBBBB.....',
    '....BBWWWWWWWWWWWWBB...',
    '...BBWWWWWWWWWWWWWWBB..',
    '...BWWWWWWWWWWWWWWWWB..',
    '...BWWWNNNNNNNNNNNNNB..',
    '.BBBWWNNNNNNNNNNNNNNNB.',
    '.BSBWWNNNNNWWNNNNWWNNB.',
    '.BSBWWNNNNNWWNNNNWWNNB.',
    '.BSBWWNNNNNLLNNNNLLNNB.',
    '.BBBSSWNNNNNNNNNNNNNB..',
    '...BSSWWWWWWWWWWWWWWB..',
    '....BBBBBBBBBBBBBBBB...',
    '......NNNNNNNNNNN......',
    '....BBSSWWWWWWWWWBB....',
    '...BWWBWWWWWWBBWWBWB...',
    '...BSSBWWWWWWWWWWBSB...',
    '....BNBSSSSSSSSSSBB....',
    '......NNNNNNNNNNN......',
    '.......BWWB..BWWB......',
    '......BBBBB..BBBBB.....',
  ]
  const right = [
    '...BB.............BB...',
    '...BB.............BB...',
    '.....BB.........BB.....',
    '.......BBBBBBBBB.......',
    '.....BBHHHHHHHHHBB.....',
    '...BBHHBBBBBBBBBBBHH...',
    '...BHBBBBBBBBBBBBBBB...',
    '..BBBBBBBBBBBBBBBBBBB..',
    '..BBBWWBBBBBWWBBBBBBB..',
    '..BBBWWBBBBBWWBBBBBBB..',
    'NNBBBWWBBBBBWWBBBBBBBNN',
    'NNBBBBBBBBBBBBBBBBBBBNN',
    'NNBLLLBBBBBBBBLLLBBBBNN',
    'NNBBBBBWWWWBBBBBBBBBBNN',
    'NNBBBBBBBBBBBBBBBBBBBNN',
    '..BNNNNNNNNNNNNNNNNNB..',
    '..BBB..BBBBBBBBB..BBB..',
    '..BBB..BBB...BBB..BBB..',
    '.....BBBBB...BBBBB.....',
  ]
  const palette = { B: blue, W: white, N: '#112c80', S: '#b1caff', L: '#7bd5ff', H: '#6794ff' }
  function bot(x, rows, other) {
    const eyes = [[], []]
    const head = rows.map((r, y) =>
      r.replace(/[WL]/g, (c, i) => {
        const eye = other ? y >= 8 && y <= 10 && i < 14 : y >= 10 && y <= 12 && i > 8
        if (!eye) return c
        eyes[Number(i > (other ? 9 : 14))].push(rect(i, y, 1, 1, palette[c]))
        return other ? 'B' : 'N'
      }),
    )
    return group(
      x - 11,
      height - ground - rows.length,
      pixels(head, palette) + eyes.map((e) => '<g class="eye">' + e.join('') + '</g>').join(''),
      other ? 'class="other"' : '',
    )
  }
  art += bot(heroX, left, false) + bot(width - heroX, right, true)
  function speech(x, y, other) {
    const outline =
      path('M3 0H19v1h2v2h1v10h-1v2h-2v1h-9v2H8v2H5v-4H3v-1H1v-2H0V3h1V1h2Z', blue) +
      path('M3 1H19v1h1v1h1v10h-1v1h-1v1H9v2H7v1H6v-3H3v-1H2v-1H1V3h1V2h1Z', white)
    const symbol = other
      ? '<g class="beat">' +
        pixels(
          [
            '.BBB..BBB.',
            'BBBBBBBBBB',
            'BBBBBBBBBB',
            'BBBBBBBBBB',
            '.BBBBBBBB.',
            '..BBBBBB..',
            '...BBBB...',
            '....BB....',
          ],
          palette,
        ) +
        '</g>'
      : '<g>' +
        [0, 5, 10].map((i) => '<g class="dot">' + rect(i, 2, 3, 3, blue) + '</g>').join('') +
        '</g>'
    return group(
      x,
      y,
      (other ? '<g transform="translate(22 0) scale(-1 1)">' + outline + '</g>' : outline) +
        group(other ? 6 : 5, 4, symbol),
    )
  }
  art +=
    speech(heroX + 3, height - ground - 46, false) +
    speech(width - heroX - 25, height - ground - 42, true)
  frame.innerHTML = `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" shape-rendering="crispEdges">${art}</svg>`
}
const resize = new ResizeObserver(landscape)
resize.observe(document.getElementById('valley'))
resize.observe(document.querySelector('main'))
