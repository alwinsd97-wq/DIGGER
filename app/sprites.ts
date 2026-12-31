const colors: Record<string, string> = {
  k: '#192138',
  b: '#343556',
  g: '#62648b',
  r: '#b43832',
  t: '#f26038',
  o: '#ffac43',
  y: '#ffe673',
  w: '#fff9cd',
  a: '#6b422e',
  p: '#975034',
  h: '#dc8b45',
  l: '#ffd19a',
  n: '#1f4763',
  c: '#2998b6',
  e: '#7efcfb',
  u: '#7452c9',
  v: '#a88aff',
}
// Each glyph is a hand-drawn sprite. The ground anchor is the bottom center.
const sprites = [
  `......kkkkkk...
....kkootttrkk.
...kotttttttrrk
..ktttttttrrrrk
..kttttrrrrkkk.
.ktttkkkkkrrrk.
.krrkllllgkrrk.
.krrklklkgkrk..
..kkklllhkkk...
...kyyyyookkk..
..kooorttkhhhk.
..kbbkkbnkhapk.
.kbbncgcnkaapk.
.klkcnncnkhhpk.
..kkaaaakkkak..
...kbbkbbkkk...
...knkkknk.....
..kppk.kppk....
..kkkk.kkkk....`,
  `..k.....k.......
.ktk...ktk......
.kotkkktor.k....
.kttttttrk..kkk.
.kktototkk.kwwk.
klkllklklkkwllk.
kwwkkwwwkktotk..
.klwllwktttrk...
..kwwwtttrrk....
..klwtttrrrk....
..kpkrrrkkk.....
..kkkkkk........`,
  `.k.....k......
.kgk..kgk.....
.kbkkkbbk.....
kbbbbbgbk.....
kybbybbbk.....
kbbobbbbk..kk.
.kbwwbbk..kbk.
..kwwbbbk..kgk
..kwwgbbkkkbk.
..kggbbbbbbk..
.kbbkbgbkkk...
.kkkkkkk......`,
  `..........kk....
.........kvk....
........kvguk...
.......kvuukk...
......kvuuuk....
.....kuuyvuuk...
....kuuuuuuuuk..
..kkkkkkkkkkkkk.
.kvvvvuuuuuuuukk
..kkknennnekkk..
..ykbwlllwbbk...
..hkbgwwwgbuk...
..hkkgwwgkuuk...
..hkuuwyuuuvuk..
..hkvuuwuuuuuk..
..hkuuvuuuuvuk..
.kkkbbkkkkbbkk..
...kkk...kkk....`,
  `.......kk......
......ktyk.....
.......kk......
...kkkkkkkkk...
..kwwllgggggk..
..kwwwwwwwgkk..
..kknnnnnnkgk..
..knekneknkgk..
..knnnnnnnkgk..
..kkwllgggkkk..
....kbbbkk.....
..kkwoootgkkk..
.kgkwwknkgkwk..
.kbkwleekgkgk..
.kgkgllllgkbk..
..kkbkkkbbkk...
...kgk.kggk....
...kkk.kkkk....`,
]
export function sprite(
  ctx: CanvasRenderingContext2D,
  id: number,
  x: number,
  y: number,
  scale: number,
  flip = false,
) {
  if (!sprites[id]) return
  const rows = sprites[id].split('\n')
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  if (flip) ctx.scale(-1, 1)
  // Render at natural resolution first, then enlarge without interpolating colors.
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(...rows.map((r) => r.length))
  canvas.height = rows.length
  const brush = canvas.getContext('2d')!
  rows.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (colors[ch]) {
        brush.fillStyle = colors[ch]
        brush.fillRect(i, j, 1, 1)
      }
    }),
  )
  ctx.imageSmoothingEnabled = false
  const width = Math.round(scale * canvas.width),
    height = Math.round(scale * rows.length)
  ctx.drawImage(canvas, -Math.round(width / 2), -height, width, height)
  ctx.restore()
}
