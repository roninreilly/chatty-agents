{
  const { box, at, draw, path, star, svg, robot } = sprites
  const blue = '#285aff',
    navy = '#153aa7',
    sky = '#a9cbff',
    white = '#ffffff',
    peach = '#ff9f60'
  const buddy =
    draw(`
 ...BB.............BB...
 .....BB.........BB.....
 .......BBBBBBBBB.......
 .....BBIIIIIIIIIBB.....
 ...BBIIBBBBBBBBBIIBB...
 ..BIBBBBBBBBBBBBBBBIB..
 ..BBBBBBBBBBBBBBBBBBB..
 ..BBBBBBBBBBBBBBBBBBB..
 NNBBBBBBBBBBBBBBBBBBBNN
 NNBBBBBBBBBBBBBBBBBBBNN
 NNBPPBBBBBBBBBBPPBBBBNN
 NNBBBBBWWWWBBBBBBBBBBNN
 NNBBBBBBBBBBBBBBBBBBBNN
 ..BNNNNNNNNNNNNNNNNNB..
 ..BBB..BBBBBBBBB..BBB..
 ..BBB..BBB...BBB..BBB..
 .....BBBBB...BBBBB.....`) + at(5, 7, box(0, 0, 2, 3, white) + box(7, 0, 2, 3, white), 'eye')
  const heart = draw(
    `
 ..PPPPP...PPPPP..
 .PFFFFFP.PFFFFFP.
 PFFWWWFFPFFFFFFFP
 PFWFFFFFFFFFFFFFP
 PFWFFFFFFFFFFFFFP
 PFFFFFFFFFFFFFFFP
 PFFFFFFFFFFFFFFFP
 .PFFFFFFFFFFFFFP.
 ..PFFFFFFFFFFFP..
 ...PFFFFFFFFFP...
 ....PFFFFFFFP....
 .....PFFFFFP.....
 ......PFFFP......
 .......PFP.......
 ........P........`,
    { P: '#d74470', F: '#ff7b99' },
  )
  const board =
    box(0, 0, 32, 28, navy) +
    box(2, 2, 28, 24, white) +
    box(2, 2, 28, 5, blue) +
    box(9, -2, 3, 6, navy) +
    box(20, -2, 3, 6, navy) +
    [9, 15, 21]
      .map((y, i) =>
        at(
          5,
          y,
          box(7, 0, i === 2 ? 10 : 14, 2, sky) +
            path('M0 0h2v1h1v-2h1v-1h2v2H5v1H4v1H3v1H1V2H0Z', '#1abb99'),
        ),
      )
      .join('')
  const clock = draw(`
 ......BBBBBB......
 ....BBWWWWWWBB....
 ...BWWWWWWWWWWB...
 ..BWWWWWDWWWWWWB..
 .BWWWWWWDWWWWWWWB.
 .BWWWWWWDWWWWWWWB.
 BWWWWWWWDWWWWWWWWB
 BWWWWWWWDWWWWWWWWB
 BWWWWWWWDDDWWWWWWB
 BWWWWWWWWWWDDWWWWB
 BWWWWWWWWWWWWDWWWB
 BWWWWWWWWWWWWWWWWB
 .BWWWWWWWWWWWWWWB.
 .BSWWWWWWWWWWWWWB.
 ..BSSWWWWWWWWWBB..
 ...BBSSSSSSSSBB...
 .....BBBBBBBB.....`)
  const train = draw(`
 ....BBBBBBBBBB....
 ..BBWWWWWWWWWWBB..
 .BWWWDDDDDDDDWWWB.
 BWWWWWWWWWWWWWWWWB
 BDDDDDDDDDDDDDDDDB
 BDCCCCCCDDCCCCCCDB
 BDCCCCCCDDCCCCCCDB
 BDCCCCCCDDCCCCCCDB
 BDDDDDDDDDDDDDDDDB
 BWWWWWWWWWWWWWWWWB
 BWWFFFWWWWWWFFFWWB
 BWWFFFWWWWWWFFFWWB
 BBBBBBBBBBBBBBBBBB
 ..DDDDDDDDDDDDDD..
 ...DD........DD...
 ..DD..........DD..
 .DDDDDDDDDDDDDDDD.`)
  const plant = draw(
    `
 ...........GGGG..
 .........GGTTTG..
 .GGGG...GGTTTGG..
 .GTTTGG.GTTTGG...
 .GGTTTGGTTGG.....
 ...GGTTGTG.......
 .....GGGT........
 .......GT........
 ..DDDDDDDDDDDD...
 ..DHHHHHHHHHHD...
 ..DDDDDDDDDDDD...
 ...DFFFFFFFDD....
 ...DFFFFFFFDD....
 ....DFFFFFDD.....
 ....DDDDDDD......`,
    { T: '#37bc89', G: '#158f79' },
  )
  const icons = {
    work: at(40, 11, board),
    relationships: at(39, 7, '<g transform="scale(2)">' + heart + '</g>', 'hovering'),
    scheduling: at(38, 7, '<g transform="scale(2)">' + clock + '</g>'),
    travel: at(38, 7, '<g transform="scale(2)">' + train + '</g>'),
    community: at(40, 11, '<g transform="scale(2)">' + plant + '</g>'),
  }
  const scenes = Array.from(document.querySelectorAll('article'))
  for (const scene of scenes) {
    const pink = scene.id === 'relationships'
    const art =
      star(13, 10, pink ? '#ff8daa' : sky, true) +
      star(32, 18, peach) +
      star(89, 10, blue) +
      star(106, 25, peach, true) +
      box(8, 47, 95, 2, pink ? '#ffd9e7' : '#d5e5ff') +
      box(18, 50, 78, 1, pink ? '#ffe9ed' : '#ebf3ff') +
      at(10, 19, robot()) +
      at(80, 30, buddy, 'hovering') +
      icons[scene.id]
    scene.querySelector('.picture').innerHTML = svg(112, 56, art)
  }
  const links = document.querySelectorAll('.choices a')
  function show(hash) {
    const target = scenes.find((scene) => '#' + scene.id === hash) || scenes[0]
    for (const scene of scenes) scene.hidden = scene !== target
    for (const link of links) {
      if (link.hash === '#' + target.id) link.setAttribute('aria-current', 'true')
      else link.removeAttribute('aria-current')
    }
  }
  for (const link of links)
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      if (location.hash !== link.hash) history.pushState(null, '', link.hash)
      show(link.hash)
    })
  window.addEventListener('hashchange', () => show(location.hash))
  show(location.hash)
}
