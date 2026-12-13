// The illustrations share a small grid. Draw one compound path per sprite color.
const sprites = (() => {
  const tones = {
    W: '#ffffff',
    B: '#285aff',
    S: '#a6c7ff',
    D: '#122872',
    N: '#0a1343',
    I: '#678eff',
    C: '#80f8ff',
    P: '#ff81ab',
    H: '#ffca69',
    F: '#ff915a',
  }
  const path = (d, fill) => `<path fill="${fill}" d="${d}"/>`
  const box = (x, y, w, h, fill) => path(`M${x} ${y}h${w}v${h}h-${w}Z`, fill)
  const at = (x, y, inside, style = '') =>
    `<g transform="translate(${Math.round(x)} ${Math.round(y)})"><g class="${style}">${inside}</g></g>`
  const svg = (w, h, art) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" shape-rendering="crispEdges">${art}</svg>`
  function draw(rows, overrides = {}) {
    const colors = { ...tones, ...overrides }
    const shapes = {}
    rows
      .trim()
      .split(/\s+/)
      .forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          const color = colors[row[x]]
          if (color) shapes[color] = (shapes[color] || '') + `M${x} ${y}h1v1h-1Z`
        }
      })
    return Object.entries(shapes)
      .map(([fill, d]) => path(d, fill))
      .join('')
  }
  const star = (x, y, color, large = false) =>
    at(
      x,
      y,
      path(
        large ? 'M0 -3h1v2h1v1h2v1H2v1H1v2H0V2h-1V1h-2V0h2v-1h1Z' : 'M0 -1h1v1h1v1H1v1H0V1h-1V0h1Z',
        color,
      ),
      'glint',
    )
  const mail = draw(`
  BBBBBBBBBBBBBB
  BWWWWWWWWWWWWB
  BBWWWWWWWWWWBB
  BWBBWWWWWWBBWB
  BWWWBBWWBBWWWB
  BWWWWWBBWWWWWB
  BWWBWWWWWWBWWB
  BWBSWWWWWWSBWB
  BSSSSSSSSSSSSB
  BBBBBBBBBBBBBB`)
  function robot(night = false) {
    const body = draw(
      `
    ..........DDD..........
    ..........DHD..........
    ..........DDD..........
    ...........D...........
    .....DDDDDDDDDDDDD.....
    ...DDWWWWWWWWWWWWWDD...
    ..DWWWWWWWWWWWWWWWWWD..
    ..DWWWWWWWWWWWWWWWWWD..
    .DDWWWDDDDDDDDDDDDDDD..
    DSSDWDNNNNNNNNNNNNNNND.
    DBBDWDNNNNNNNNNNNNNNND.
    DBBDWDNNNNNNNNNNNNNNND.
    DBBDWDNNNNNNNNNNNNNNND.
    DBBDSDNNNPPNNNNNNNPPND.
    .DDSSDNNNNNNNNNNNNNND..
    ..DSSWDDDDDDDDDDDDDD...
    ...DDSSSSSSSSSSSSSD....
    .....DDDDDDDDDDDDD.....
    .....DFFFFFFFFFFFD.....
    ....DDHHHHHHHHHHHDD....
    ...DSSDDDDDDDDDDDWSD...
    ...DWBDWWWWWWWWWDWBD...
    ...DSBDWWWBBBWWWDSBD...
    ....DDDSSSSSSSSSDDD....
    ......DDDDDDDDDDD......
    ......DSSSD.DSSSD......
    .....DWWWWD.DWWWWD.....
    .....DDDDDD.DDDDDD.....`,
      night ? { D: '#090f39', W: '#e7ebff', S: '#8296fa', B: '#506cea' } : { D: '#1d48cb' },
    )
    return (
      body +
      at(11, 10, box(0, 0, 2, 3, '#87f7ff') + box(5, 0, 2, 3, '#87f7ff'), 'eye') +
      at(11, 1, box(0, 0, 1, 1, '#ffec99'), 'glint')
    )
  }
  return { path, box, at, svg, draw, star, mail, robot }
})()
