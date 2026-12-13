{
  const { box, at, draw, path, star, svg, robot, mail } = sprites
  const scene = (id, w, h, body) => {
    document.getElementById(id).innerHTML = svg(w, h, body)
  }
  const ink = '#153bb0',
    blue = '#285aff',
    sky = '#a9cbff',
    light = '#deecff',
    white = '#fff',
    teal = '#22ba9a'
  const clouds = draw(
    `
 .........SSSSS..............
 .......SSWWWWWSS............
 ......SWWWWWWWWWS...........
 .....SWWWWWWWWWWWS..........
 ..SSSWWWWWWWWWWWWWSSSSS.....
 .SWWWWWWWWWWWWWWWWWWWWWSS...
 SWWWWWWWWWWWWWWWWWWWWWWWWS..
 SWWWWWWWWWWWWWWWWWWWWWWWWWSS
 .SSSSSSSSSSSSSSSSSSSSSSSSSS.
 ...IIIIIIIIIIIII..IIII......
 `,
    { S: '#d1e5ff', I: '#e6f1ff' },
  )
  const pine = draw(
    `
 .....D.....
 ....DGD....
 ....DGG....
 ...DGGTD...
 ...DGGTD...
 ..DGGGTTD..
 .DGGGGTTTD.
 ...DGTTD...
 ..DGGGTTD..
 .DGGGGTTTD.
 .DGGGGTTTD.
 DGGGGTTTTTD
 .DDDTTTDDD.
 ....DDD....
 ....DDD....
 `,
    { G: '#80e7bf', T: teal, D: '#138b8d' },
  )
  const flower = draw(
    `
 .F.
 FHF
 .F.
 .T.
 GT.
 .TG
 .T.`,
    { T: teal, G: '#57dfaf' },
  )
  // A post office on a floating island.
  let hill = ''
  for (let i = 0; i < 20; i++) {
    const r = 48 - Math.round(i * 1.3 + (i > 12 ? (i - 12) * 2.1 : 0))
    hill += box(-r, i, 2 * r, 1, i < 3 ? '#20ba95' : i < 6 ? '#129da2' : i < 9 ? '#3159c7' : '#2044aa')
    if (i >= 9)
      hill +=
        box(-r, i, Math.floor(r * 0.6), 1, '#426ddd') +
        box(-r + 2, i, Math.floor(r * 0.19), 1, '#7198ff')
  }
  for (const [x, y, depth] of [
    [-32, 9, 10],
    [-18, 14, 9],
    [-6, 18, 8],
    [6, 14, 9],
    [22, 14, 5],
    [31, 8, 7],
  ]) {
    hill += box(x, y, 6, depth, ink) + box(x, y, 2, depth, '#507cea')
  }
  hill += path('M-47 0v-2h6v-2h9v-1h62v1h9v2h6v2Z', '#82e9ac')
  for (let x = -44; x < 43; x += 5) {
    hill += box(x, ((x * x) % 5) - 2, 2, 1, '#54dfab')
    if (x % 3 === 0) hill += box(x + 1, 7, 2, 2, '#85aaff')
  }
  // White clapboard walls, tiled roof and an envelope above the door.
  let office = box(0, 0, 50, 31, ink) + box(2, 2, 46, 27, '#fdf6e5') + box(36, 2, 12, 27, '#b5cbff')
  for (let y = 5; y < 28; y += 4) office += box(2, y, 34, 1, '#ffdeae') + box(36, y, 12, 1, '#98b2f3')
  office += box(0, 0, 50, 4, '#193baf') + box(0, 28, 50, 3, ink)
  for (const x of [3, 26, 39]) {
    office +=
      box(x, 10, 8, 11, ink) +
      box(x + 1, 11, 6, 9, '#52d3ff') +
      box(x + 1, 11, 1, 7, white) +
      box(x + 4, 11, 1, 9, ink) +
      box(x, 15, 8, 1, ink) +
      box(x - 1, 21, 10, 2, blue)
  }
  office +=
    box(12, 9, 13, 22, ink) +
    box(13, 10, 11, 19, blue) +
    box(15, 12, 7, 6, '#82e5ff') +
    box(16, 12, 1, 4, white) +
    box(21, 22, 2, 2, '#ffdd72') +
    box(10, 29, 17, 2, sky) +
    box(8, 31, 21, 2, white)
  office += box(1, -2, 1, 30, white) + box(35, -2, 1, 30, white)
  // Front gable.
  for (let y = 0; y < 20; y++) {
    office += box(17 - y, -20 + y, 16 + y * 2, 1, ink) + box(18 - y, -20 + y, 14 + y * 2, 1, blue)
    if (y > 1)
      office += box(18 - y, -20 + y, 2 * y, 1, '#769eff') + box(20 - y, -20 + y, 2 * y - 4, 1, blue)
    if (y % 4 === 0) office += box(19 + y, -20 + y, 13, 1, '#5d8dff')
  }
  office += box(-4, -1, 58, 3, ink) + box(-3, -1, 55, 1, '#80a8ff')
  office += box(9, -10, 19, 14, ink) + box(10, -9, 17, 12, white) + at(11, -8, mail)
  office += box(28, -35, 1, 15, ink)
  office += at(
    29,
    -35,
    draw(
      `FFFFF.....
 FFFPPFFFFF
 FFFFFFFFFF
 FFFFFFFFFF
 FFFFFPPFFF
 .....FFFFF`,
      { F: '#ff725d' },
    ),
    'flag',
  )
  const courier =
    draw(`
 ....B.............B....
 .....B...........B.....
 ......B.........B......
 .....BBBBBBBBBBBBB.....
 ...BBIIIIIIIIIIIIIBB...
 ..BIBBBBBBBBBBBBBBBIB..
 .BIBBBBBBBBBBBBBBBBBIB.
 .BBBBBBBBBBBBBBBBBBBBB.
 .BBBBBBBBBBBBBBBBBBBBB.
 DBBBBBBBBBBBBBBBBBBBBBD
 DBBBBBBBBBBBBBBBBBBBBBD
 DBBCCBBBBBBBBBBBBBCCBBD
 DBBBBBBBBWWWWBBBBBBBBBD
 .BBBBBBBBBBBBBBBBBBBBB.
 ..BDDDDDDDDDDDDDDDDDB..
 ...BBBWBBBBBBBBBWBBB...
 ...BBBWBBBBBBBBBWBBB...
 .....BB........BB......`) +
    at(6, 7, box(0, 0, 2, 3, white) + box(8, 0, 2, 3, white), 'eye') +
    at(4, 15, mail)
  const art =
    at(5, 28, clouds) +
    at(92, 11, clouds) +
    at(113, 44, clouds) +
    star(27, 13, '#ffb341', true) +
    star(119, 24, blue) +
    star(12, 53, '#79abff') +
    star(120, 83, '#ffbe61', true) +
    star(31, 90, sky) +
    at(70, 73, hill) +
    at(34, 54, pine) +
    at(101, 50, '<g transform="scale(1.35)">' + pine + '</g>') +
    at(95, 54, pine) +
    at(43, 38, office) +
    at(30, 65, flower) +
    at(36, 64, flower) +
    at(103, 64, flower) +
    at(110, 66, flower) +
    at(76, 45, robot()) +
    at(13, 42, courier, 'bob') +
    at(98, 24, mail + box(-8, 3, 6, 1, sky) + box(-5, 6, 3, 1, sky), 'fly')
  scene('post', 142, 102, art)
  const shine = star(4, 8, '#8eb0ff') + star(36, 21, '#ffaa41')
  scene(
    'badge',
    40,
    30,
    shine +
      box(5, 7, 29, 20, ink) +
      box(6, 8, 27, 18, light) +
      box(6, 8, 27, 4, blue) +
      box(17, 4, 5, 6, ink) +
      box(18, 5, 3, 3, white) +
      box(21, 16, 9, 2, blue) +
      box(21, 20, 6, 2, sky) +
      at(
        8,
        14,
        draw(`....B.....
 ...BBB....
 ..BBBBBB..
 .BWWWWWWB.
 BBBBBBBBBB
 BBWBBBBWBB
 BBWBBBBWBB
 .BBBBBBBB.
 ...BBBB...
 ..BBBBBB..`),
        'bob',
      ),
  )
  scene(
    'mailbox',
    40,
    30,
    shine +
      box(16, 15, 4, 14, ink) +
      box(8, 10, 23, 11, blue) +
      box(10, 7, 19, 3, blue) +
      box(12, 5, 15, 2, blue) +
      box(9, 10, 11, 11, ink) +
      box(11, 8, 7, 2, ink) +
      box(8, 20, 23, 2, ink) +
      at(4, 13, mail, 'bob') +
      at(24, 2, box(0, 0, 2, 13, '#ff7754') + box(0, 0, 7, 5, '#ff7754'), 'flag'),
  )
  scene(
    'bell',
    40,
    30,
    shine +
      at(
        6,
        3,
        draw(`
 ...........BB...........
 ..........BHHB..........
 ..........BBBB..........
 .........BBBBBB.........
 .......BBHHHHHHBB.......
 ......BHHHHHHHHHHB......
 .....BHHWWWHHHHHFFB.....
 .....BHWWWHHHHHHFFB.....
 ....BHHWWHHHHHHHHFFB....
 ....BHHWHHHHHHHHHFFB....
 ....BHHHHHHHHHHHHFFB....
 ....BHHHHHHHHHHHHFFB....
 ....BHHHHHHHHHHHHFFB....
 ...BHHHHHHHHHHHHHHFFB...
 ..BHHHHHHHHHHHHHHHFFFB..
 .BHHHHHHHHHHHHHHHHFFFFB.
 .BBBBBBBBBBBBBBBBBBBBBB.
 .........BHHHFB.........
 ..........BFFB..........
 ...........BB...........`),
        'bob',
      ) +
      at(30, 5, box(0, 0, 2, 5, blue) + box(2, 6, 4, 1, blue), 'glint'),
  )
  let shield = ''
  for (let i = 0; i < 63; i++) {
    const r = i < 8 ? 4 + i * 3 : Math.round(28 - Math.pow((i - 8) / 55, 3.8) * 27)
    shield += box(-r, i, 2 * r, 1, ink)
    if (i > 2 && i < 59) shield += box(3 - r, i, r - 3, 1, '#578cff') + box(0, i, r - 3, 1, blue)
  }
  const lock = draw(`
 .......NNNNNNNN.......
 .....NNWWWWWWWWNN.....
 ....NWWSSSSSSSSWWN....
 ...NWWNNNNNNNNNNWWN...
 ...NWSN........NWSN...
 ...NWSN........NWSN...
 ...NWSN........NWSN...
 ...NWSN........NWSN...
 .NNNNNNNNNNNNNNNNNNNN.
 NHHHHHHHHHHHHHHHHHHHFN
 NHWWWWWWWWWWWWWWWWWHFN
 NHHHHHHHHHNNHHHHHHHHFN
 NHHHHHHHHNNNNHHHHHHHFN
 NHHHHHHHHNNNNHHHHHHHFN
 NHHHHHHHHHNNHHHHHHHHFN
 NHHHHHHHHHNNHHHHHHHHFN
 NHHHHHHHHHHHHHHHHHHHFN
 NFFFFFFFFFFFFFFFFFFFFN
 .NNNNNNNNNNNNNNNNNNNN.`)
  scene(
    'vault',
    100,
    97,
    at(7, 22, clouds) +
      at(68, 45, clouds) +
      star(84, 19, blue, true) +
      star(24, 10, '#ffba55') +
      star(13, 65, '#72bcff', true) +
      box(30, 86, 42, 2, sky) +
      box(38, 88, 26, 1, light) +
      at(50, 14, shield, 'bob') +
      at(34, 31, '<g transform="scale(1.5)">' + lock + '</g>', 'bob') +
      at(63, 58, robot()),
  )
  scene(
    'tiny',
    48,
    36,
    at(2, 6, robot()) +
      at(
        29,
        1,
        draw(`..BBBBBBBBBBBB..
 .BWWWWWWWWWWWWB.
 BWWWWBBBBBBWWWWB
 BWWWBBWWWWBBWWWB
 BWWWWWWWWWBBWWWB
 BWWWWWWWBBBWWWWB
 BWWWWWWBBWWWWWWB
 BWWWWWWWWWWWWWWB
 BWWWWWWBBWWWWWWB
 .BWWWWWWWWWWWWB.
 ..BBBBWWBBBBBB..
 ....BWWB........
 ....BBB.........`),
        'bob',
      ),
  )
}
