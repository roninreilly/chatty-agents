function observatory() {
  const { box, at, draw, path, star, svg, robot } = sprites
  const frame = document.getElementById('observatory')
  const mobile = frame.clientWidth <= 760
  const pixel = Math.min(
    frame.clientHeight / (mobile ? 238 : 185),
    frame.clientWidth / (mobile ? 142 : 244),
    7,
  )
  const w = Math.round(frame.clientWidth / pixel)
  const h = Math.round(frame.clientHeight / pixel)
  let seed = 127
  const rnd = (n) => {
    seed = (seed * 16807) % 2147483647
    return Math.floor((n * seed) / 2147483647)
  }
  let art = ''
  // A soft field of stars. Leave the central reading area clear.
  for (let i = 0; i < (w * h) / 165; i++) {
    const x = rnd(w),
      y = rnd(h * 0.79)
    if (y < h * 0.11 || (y < h * 0.65 && x > w * 0.09 && x < w * 0.91 && y > h * 0.17)) continue
    art += box(x, y, 1, 1, ['#454979', '#757abb', '#a4a4ed', '#6369a9'][rnd(4)])
  }
  for (const [x, y, big] of [
    [0.11, 0.26, 1],
    [0.22, 0.19, 0],
    [0.06, 0.53, 0],
    [0.82, 0.15, 0],
    [0.93, 0.36, 1],
    [0.79, 0.65, 0],
    [0.29, 0.71, 1],
    [0.52, 0.72, 0],
    [0.89, 0.57, 0],
    [0.68, 0.78, 1],
  ]) {
    if (mobile && y < 0.65 && y > 0.17) continue
    art += star(x * w, y * h, big ? '#fff1c8' : '#96aeff', big)
  }
  const moon = draw(
    `
 .......HHH.......
 .....HHH.........
 ...HHHH..........
 ..HHHH...........
 ..HHHH...........
 .HHHH............
 .HHHH............
 HHHHH............
 HHHHH............
 HHHHHH...........
 HHHHHH..........H
 .HHHHHH.......HH.
 .HHHHHHHH...HHHH.
 ..HHHHHHHHHHHHH..
 ...HHHHHHHHHHH...
 .....HHHHHHH.....`,
    { H: '#ffe3a2' },
  )
  art += at(mobile ? w - 27 : w * 0.84, mobile ? h * 0.118 : h * 0.213, moon)
  let streak = ''
  for (let i = 0; i < 9; i++)
    streak += box(
      i * 2,
      -i,
      2,
      1,
      ['#fff', '#c8d3ff', '#aabbf9', '#859aea', '#687ed0', '#536ab7', '#364f9f', '#343f85', '#293370'][
        i
      ],
    )
  art += at(w * 0.19, h * (mobile ? 0.175 : 0.34), streak, 'meteor')
  // Distant city, rooftop antennas and individual lit windows.
  for (const [color, depth, lights] of [
    ['#875dd0', 0.26, '#d7a9fa'],
    ['#5345af', 0.22, '#cd9bfd'],
    ['#252871', 0.17, '#898cfb'],
    ['#10184b', 0.11, '#6775d6'],
  ]) {
    for (let x = -5; x < w;) {
      const width = 5 + rnd(10)
      const y = h - Math.round(h * depth * (0.4 + rnd(61) / 100))
      art += box(x, y, width, h - y, color)
      if (rnd(2)) art += box(x + 1, y - 2, width - 3, 2, color)
      if (!rnd(4)) {
        const mast = 4 + rnd(7)
        art +=
          box(x + 2, y - mast, 1, mast, color) +
          at(x + 2, y - mast - 1, box(0, 0, 1, 1, '#ffb9c9'), 'glint')
      }
      for (let v = y + 2; v < h; v += 3)
        for (let u = x + 1; u < x + width - 1; u += 3)
          if (!rnd(3)) {
            const windowLight = box(u, v, 1 + rnd(2), 1, rnd(5) ? lights : '#ffd1b0')
            art += (u + v) % 13 === 0 ? at(0, 0, windowLight, 'glint') : windowLight
          }
      x += width + 1 + rnd(3)
    }
  }
  const floor = h - Math.floor(h * 0.088)
  const left = Math.round(w * (mobile ? 0.217 : 0.172))
  const right = Math.round(w * (mobile ? 0.83 : 0.841))
  function roof(x, width) {
    let a =
      box(0, 0, width, h - floor, '#090e31') +
      box(-2, 0, width + 4, 1, '#9b95ff') +
      box(-2, 1, width + 4, 2, '#303b90') +
      box(-1, 4, width + 2, 1, '#212762')
    for (let i = 3; i < width - 3; i += 8) {
      a += box(i, 8, 5, 7, '#242c68') + box(i, 8, 5, 1, '#495198')
      for (let j = 0; j < 2; j++)
        if (rnd(3)) a += box(i + 1, 10 + j * 2, 3, 1, rnd(2) ? '#818ffe' : '#ffc68b')
    }
    return at(x, floor, a)
  }
  art += roof(-2, left + 32) + roof(right - 30, w - right + 35)
  // A signal console with moving columns next to the night operator.
  art += at(left - 15, floor - 28, robot(true))
  let screen =
    box(0, 0, 19, 13, '#0a1039') +
    box(1, 1, 17, 10, '#6874d2') +
    box(2, 2, 15, 8, '#212766') +
    box(7, 13, 5, 2, '#121744') +
    box(4, 15, 11, 1, '#0a1039')
  for (let j = 0; j < 4; j++) screen += at(4 + 3 * j, 9, box(0, -(2 + j), 2, 2 + j, '#75f8e3'), 'bar')
  art += at(left + 6, floor - 16, screen)
  // A striped dome, a tiny balcony and a radio dish on its roof.
  let dome = box(-22, -9, 45, 9, '#122060')
  for (let row = 0; row < 17; row++) {
    const radius = Math.round(Math.sqrt(17 * 17 - row * row) * 1.21)
    const top = -10 - row
    dome +=
      box(-radius, top, 2 * radius, 1, '#0e174e') +
      box(-radius + 1, top, 2 * radius - 2, 1, '#5662c5') +
      box(-radius + 1, top, radius, 1, '#b3c3ff') +
      box(-radius + 1, top, 3, 1, '#ffe0ca') +
      box(-Math.floor(radius * 0.4), top, 4, 1, '#212d80')
  }
  dome += box(-23, -10, 47, 3, '#151952') + box(-23, -10, 47, 1, '#8e9df5')
  for (let j = -20; j < 22; j += 5) dome += box(j, -6, 3, 4, j % 3 ? '#ffc884' : '#708bfa')
  dome += box(-5, -28, 11, 3, '#1b245e') + box(-2, -33, 5, 6, '#323989')
  const dish = draw(
    `
  .....................SW
  ...................SSWW
  .....HH...........SSWWW
  .....HH.........SSWWWWI
  .......N......SSWWWWWII
  ........N...SSWWWWWWIII
  .........NSSWWWWWWWIIID
  ........SSWWWWWWWIIIIDD
  ......SSWWWWWWWIIIIIID.
  ....SSWWWWWWWIIIIIIIDD.
  ..SSWWWWWWIIIIIIIIIDD..
  SSWWWWWIIIIIIIIIIIDD...
  .WWWIIIIIIIIIIIIIDD....
  ..WIIIIIIIIIIIIDDD.....
  ....DIIIIIIIIDDD.......
  ......DDDDDDD..........`,
    { S: '#ffa98e', W: '#ffe2cb', I: '#abc4ff', D: '#4655b4' },
  )
  dome += at(-15, -46, dish)
  dome += at(
    -10,
    -44,
    '<g class="ping">' +
      path('M-3 -1h1v-1h1v-1h-2Z', '#80eaff') +
      '</g><g class="ping">' +
      path('M-6 0h1v-3h2v-2h3v-1h-4v2h-2Z', '#80eaff') +
      '</g><g class="ping">' +
      path('M-10 0h1v-4h2v-3h3v-2h4v-1h-5v2h-3v3h-2Z', '#80eaff') +
      '</g>',
  )
  art += at(right, floor, dome)
  frame.innerHTML = svg(w, h, art)
}
new ResizeObserver(observatory).observe(document.getElementById('observatory'))
