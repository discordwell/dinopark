import * as T from 'three'
import { blue, brick, gold, ink, lemon, mint, orange, paper, random, red, sea, tau, type Rect } from './ink.ts'

type Pen = CanvasRenderingContext2D
export const badge: Rect = [0, 0, 440, 416],
  title: Rect = [0, 432, 1024, 240],
  reserve: Rect = [468, 0, 544, 88],
  warning: Rect = [454, 100, 260, 312],
  stripe: Rect = [736, 96, 288, 64],
  banner: Rect = [736, 174, 156, 236],
  arrow: Rect = [0, 688, 240, 108],
  welcome: Rect = [272, 688, 486, 98],
  footprint: Rect = [800, 680, 188, 190],
  cracks: Rect = [0, 820, 512, 200]
function texture(n: number, draw: (c: Pen) => void, night: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = n
  const c = canvas.getContext('2d')!
  draw(c)
  const t = new T.CanvasTexture(canvas)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.generateMipmaps = !night
  t.magFilter = night ? T.NearestFilter : T.LinearFilter
  t.minFilter = night ? T.NearestFilter : T.LinearMipmapLinearFilter
  return t
}

function mark(c: Pen, x: number, y: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}
function lettering(c: Pen, words: string, x: number, y: number, w: number, h: number, color: string, slant = 0) {
  c.save()
  c.translate(x, y)
  c.font = '900 120px "DejaVu Sans",sans-serif'
  c.transform(w / c.measureText(words).width, 0, -slant, h / 88, 0, 0)
  c.fillStyle = color
  c.fillText(words, 0, 0)
  c.restore()
}
function dino(c: Pen) {
  mark(c, 214, 211, 203, ink)
  mark(c, 214, 211, 195, paper)
  mark(c, 214, 211, 180, gold)
  c.save()
  c.translate(214, 211)
  for (let i = 0; i < 17; i++) {
    c.rotate(tau / 17)
    c.fillStyle = lemon
    c.fill(new Path2D('M-16 -179L0 -70 16 -179Z'))
  }
  c.restore()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  function path(d: string, color: string, edge = 0, stroke = ink) {
    const p = new Path2D(d)
    c.fillStyle = color
    c.fill(p)
    if (edge) {
      c.lineWidth = edge
      c.strokeStyle = stroke
      c.stroke(p)
    }
  }
  // Pip, the park's little sun-crowned tyrant.
  path('M81 280 Q17 224 80 206 Q7 122 100 138 Q56 40 161 91 Q181 8 217 95 L175 224Z', red, 10)
  path(
    'M65 317 Q124 274 91 201 C71 123 150 71 209 101 Q241 107 252 140 C329 128 390 110 416 165 Q448 230 373 243 Q362 327 252 331 L250 387 Q142 409 65 317Z',
    blue,
    12,
  )
  path('M120 358Q195 309 174 241Q242 292 322 307L246 324L244 386Q187 396 120 358', paper)
  path('M153 222 Q251 246 388 207 Q351 316 263 308 Q189 302 153 222Z', ink, 8)
  path('M201 274Q250 251 316 295Q249 316 201 274', red)
  path('M177 231L213 260L224 235L252 271L271 231L303 257L318 228L341 241L363 219 Q241 246 177 231', paper, 3, paper)
  path('M136 223 Q147 205 169 212', blue, 8)
  path('M145 190Q131 105 183 117Q222 126 209 189Z', paper, 8)
  mark(c, 188, 166, 20, ink)
  mark(c, 194, 156, 7, paper)
  mark(c, 375, 165, 9, ink)
  mark(c, 350, 168, 6, ink)
  for (const [x, y] of [
    [122, 201],
    [106, 183],
    [136, 259],
    [104, 296],
    [120, 283],
  ] as const)
    mark(c, x, y, 8, mint)
  path('M136 116Q165 74 201 96L164 102Z', ink, 6)
}
export const crowns: Rect[] = [
  [2, 821, 216, 194],
  [230, 821, 216, 194],
  [515, 821, 216, 194],
]
function canopy(c: Pen, variant: number) {
  const r = random(130 + variant)
  const [shadow, dark, mid, light, tip] =
    variant === 2
      ? (['#165d4c', '#23784c', '#41a435', '#74c031', '#cae55b'] as const)
      : variant
        ? (['#115e4d', '#148859', '#36aa53', '#78cb49', '#aedb4a'] as const)
        : (['#337833', '#529d35', '#86c736', '#b7dd44', '#e0ee72'] as const)
  // Each lobe has a cut-out scallop and two smaller colour separations.
  function cluster(x: number, y: number, size: number) {
    const blobs = Array.from({ length: 13 }, (_, i) => {
      const a = (tau * i) / 13,
        rad = size * (0.51 + 0.19 * r())
      return { x: x + rad * Math.sin(a), y: y + 0.78 * rad * Math.cos(a), s: (0.24 + r() * 0.26) * size }
    })
    mark(c, x, y, size * 0.71, shadow)
    for (const b of blobs) mark(c, b.x, b.y, b.s, shadow)
    for (const b of blobs) mark(c, b.x - 1, b.y - 4, b.s * 0.87, dark)
    mark(c, x - 2, y - 4, size * 0.62, dark)
    for (const b of blobs) if (b.y < y + size * 0.22) mark(c, b.x - 3, b.y - 5, b.s * 0.76, mid)
    mark(c, x - 5, y - 10, size * 0.56, mid)
    for (const b of blobs) if (b.y < y - size * 0.22) mark(c, b.x - 4, b.y - 6, b.s * 0.64, light)
    for (let j = 0; j < 6; j++) {
      const px = x - size * 0.52 + r() * size,
        py = y - r() * size * 0.42
      c.fillStyle = j % 3 ? light : tip
      c.fill(new Path2D(`M${px} ${py}q-12 -1 -10 -8 q9 0 10 8 m1 0 q1 -10 9 -9 q0 8 -9 9`))
    }
  }
  if (variant === 2) {
    cluster(102, 128, 54)
    cluster(62, 97, 55)
    cluster(153, 107, 50)
    cluster(97, 69, 46)
    cluster(136, 67, 45)
    cluster(119, 46, 40)
    return
  }
  cluster(85, 121, 55)
  cluster(144, 123, 52)
  cluster(52, 98, 44)
  cluster(164, 88, 43)
  cluster(108, 97, 59)
  cluster(99, 49, 42)
}
export function plates(night: boolean) {
  return texture(
    night ? 512 : 1024,
    (c) => {
      if (night) c.scale(0.5, 0.5)
      function panel([x, y, w, h]: Rect, color: string, draw: (w: number, h: number) => void) {
        c.save()
        c.translate(x, y)
        c.beginPath()
        c.rect(0, 0, w, h)
        c.clip()
        c.fillStyle = color
        c.fillRect(0, 0, w, h)
        draw(w, h)
        c.restore()
      }
      panel(badge, 'transparent', () => dino(c))
      panel(title, red, () => {
        c.fillStyle = orange
        c.fillRect(0, 0, 1024, 13)
        c.fillStyle = brick
        c.fillRect(0, 222, 1024, 18)
        lettering(c, 'CALDERA', 28, 207, 946, 165, brick, 0.17)
        lettering(c, 'CALDERA', 22, 191, 946, 165, paper, 0.17)
      })
      panel(reserve, gold, () => lettering(c, 'R E S E R V E', 30, 70, 484, 53, ink))
      panel(warning, paper, () => {
        lettering(c, '07', 8, 170, 244, 154, ink)
        c.fillStyle = red
        c.fillRect(0, 180, 260, 132)
        lettering(c, 'KEEP', 12, 239, 236, 52, paper)
        lettering(c, 'OUT', 12, 302, 236, 54, paper)
      })
      panel(stripe, gold, () => {
        c.fillStyle = ink
        for (let x = -96; x < 288; x += 96) c.fill(new Path2D(`M${x} 64 l48 -64 h48 l-48 64Z`))
      })
      panel(banner, red, () => {
        c.save()
        c.translate(1, 9)
        c.scale(0.35, 0.35)
        dino(c)
        c.restore()
        lettering(c, 'CALDERA', 6, 198, 144, 30, paper)
        lettering(c, 'RESERVE', 24, 221, 108, 17, lemon)
      })
      panel(arrow, sea, () => {
        c.fillStyle = paper
        c.fill(new Path2D('M19 44H155V17L223 54L155 94V67H19Z'))
      })
      panel(welcome, ink, () => lettering(c, 'WELCOME!', 20, 79, 446, 60, lemon, 0.15))
      panel(footprint, 'transparent', () => {
        c.fillStyle = ink
        c.fill(
          new Path2D(
            'M74 174C68 105 17 121 8 42Q49 45 72 83Q62 37 98 5Q122 45 112 86Q134 54 181 49C171 122 116 104 117 175Q95 188 74 174Z',
          ),
        )
      })
      if (!night) crowns.forEach((rect, i) => panel(rect, 'transparent', () => canopy(c, i)))
      else
        panel(cracks, 'transparent', () => {
          c.strokeStyle = ink
          c.lineWidth = 4
          c.stroke(
            new Path2D(
              'M0 50L139 102L153 98L195 136L225 39L260 0M225 39L387 104L395 98L512 194M195 136L202 200M387 104L327 175',
            ),
          )
          c.fillStyle = '#030e10'
          c.fill(new Path2D('M184 127L200 115L225 39L317 77L282 102L254 99L230 163Z'))
        })
    },
    night,
  )
}

// Wall run-off, tide marks, crazing and overlapping scales. Four separate 128px plates.
export function wear(which: 'wall' | 'skin' | 'grass' | 'path', night: boolean) {
  const n = night ? 128 : 256,
    rng = random(327)
  return texture(
    n,
    (c) => {
      c.scale(n / 128, n / 128)
      const wall = which === 'wall'
      c.fillStyle = which === 'grass' ? '#addb5b' : which === 'path' ? '#ffdfa2' : wall ? '#d4d4d4' : '#a3a3a3'
      c.fillRect(0, 0, 128, 128)
      if (which === 'grass') {
        for (let i = 0; i < 54; i++) {
          const x = rng() * 120 + 4,
            y = rng() * 120 + 4
          c.fillStyle = i % 2 ? '#9ccf54' : '#c2e86c'
          c.fillRect(x, y, 1 + rng() * 3, 1)
          if (i % 4 === 1) {
            c.fillStyle = '#90c950'
            c.fill(new Path2D(`M${x} ${y}l-2 -4l3 2l2 -4l-1 6Z`))
          }
        }
        if (!night) return
      }
      if (which === 'path') {
        for (let j = 0; j < 8; j++)
          for (let i = -1; i < 6; i++) {
            const x = i * 32 + (j % 2) * 16,
              y = j * 16
            c.fillStyle = '#e8b77b'
            c.fillRect(x, y, 32, 16)
            c.fillStyle = '#fff1bd'
            c.fillRect(x, y, 31.5, 15.5)
            c.fillStyle = ['#ffe2ad', '#ffe9b7', '#ffdead', '#ffe3b0'][Math.floor(rng() * 4)]!
            c.fillRect(x + 0.65, y + 0.8, 30.85, 14.7)
          }
        if (!night) return
        for (let i = 0; i < 8; i++) {
          const x = rng() * 128,
            y = rng() * 128
          c.strokeStyle = '#675d4f'
          c.lineWidth = 0.7
          c.stroke(new Path2D(`M${x} ${y}l5 -8l-1 -6l12 -4l8 -10m-8 10l12 3`))
        }
      }
      if (which === 'skin') {
        for (let j = 0; j < 32; j++)
          for (let i = 0; i < 24; i++) {
            const x = (128 / 24) * (i + (j % 2) * 0.5),
              y = 4 * j
            mark(c, x, y, 2.7, '#646464')
            mark(c, x, y - 0.6, 1.8 + rng() * 0.8, '#ededed')
          }
      }
      for (let i = 0; i < 370; i++) {
        const x = rng() * 128,
          y = rng() * 128,
          w = 1 + rng() * (wall ? 7 : 18),
          h = rng() * (wall ? 32 : 8)
        c.fillStyle = i % 4 ? 'rgba(21,31,25,.10)' : 'rgba(255,255,255,.1)'
        for (const dx of [-128, 0])
          for (const dy of [-128, 0]) {
            c.fillRect(x + dx, y + dy, w, h)
            c.fillRect(x + dx, y + dy, w * 0.4, h * 1.5)
          }
      }
      for (let i = 0; i < 740; i++) {
        const x = rng() * 128,
          y = rng() * 128
        c.fillStyle = i % 5 ? '#222c2455' : '#fbfffb66'
        c.fillRect(x, y, rng() * 2 + 1, rng() * 1.5 + 1)
      }
    },
    night,
  )
}
