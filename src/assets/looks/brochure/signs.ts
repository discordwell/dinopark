import { planPrint } from './sign-spacing.ts'
import { stamp } from './effects.ts'
import { penPlaque, plaqueResident, type Resident } from './exhibits.ts'
import { Cut, PI, arc, blue, gold, ink, instance, paper, red, sea, tile, type Press } from './ink.ts'
import { lettering } from './lettering.ts'
import { profile } from './plaque.ts'

export type Stars = 0 | 1 | 2 | 3
// Eight base-42 sorts plus five bits for the portrait and sockets fit in
// a JS integer. No mutable lookup table between the plan and the walk.
const sorts = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-'.?…"
export function signName(text: string) {
  const name = text.normalize('NFKD').replace(/\p{M}/gu, '').toUpperCase()
    .replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().replace(/[^ A-Z0-9'.?-]/gu, '?') || 'PIP'
  return name.length > 8 ? name.slice(0, 7) + '…' : name
}
export function gateSign(animal: Resident, name: string, stars: Stars) {
  let type = 0
  for (const c of signName(name)) type = type * sorts.length + sorts.indexOf(c)
  return type * 32 + (penPlaque(animal, 0, false) / 100 - 2) * 4 + stars
}
export function readGate(variant: number) {
  const v = Math.abs(variant)
  let type = Math.floor(v / 32), name = ''
  while (type && name.length < 8) {
    name = sorts[type % sorts.length] + name
    type = Math.floor(type / sorts.length)
  }
  return { name: name.trim() || 'PIP', animal: plaqueResident(200 + Math.floor(v % 32 / 4) * 100), stars: v % 4 as Stars }
}

export function round(m: Cut, col: string, x: number, y: number, z: number, r: number, h = r, n = 16) {
  m.at([x, y, z], 0, () => m.disc(col, 0, 0, 0, r, h, n), 1, 0, PI / 2)
}

const star = Array.from({ length: 10 }, (_, i) => {
  const [x, y] = arc(i, 10), k = i % 2 ? .48 : 1
  return [x * k, y * k] as const
})
export function starRow(m: Cut, stars: Stars, x: number, y: number, z: number, step: number) {
  for (let i = 0; i < 3; i++) m.at([x + step * (i - 1), y, z], 0, () => {
    stamp(m, star, i < stars ? '#ffca28' : '#507883', step * .49, 0)
  })
}

function pennant(m: Cut, stars: number) {
  const field = [gold, blue, red][stars]!
  m.panel(ink, 4.02, 3.01, 0, 3.14, .32)
  m.panel(gold, 4.08, 3.06, .02, 2.88, .12)
  for (const [i, col] of [ink, field].entries()) {
    const x = 4.1, w = 1.38 - .15 * i, y = .68 + i * .17, z = .04 + i * .03
    m.panel(col, x, (y + 2.95) / 2, z, 2 * w, 2.95 - y)
    for (const s of [-1, 1]) m.tri(col, [x, y, z], [x + s * w, y, z], [x + s * w, y - .64, z])
  }
  m.at([4.1, 1.8, .09], 0, () => {
    if (!stars) {
      for (const s of [-1, 1]) {
        m.quad(ink, [0, -.33, 0], [0, .02, 0], [s * 1.03, .62, 0], [s * .93, .17, 0])
        m.tri(ink, [s * .4, -.06, 0], [s * .67, .07, 0], [s * .88, -.52, 0])
      }
      m.panel(ink, 0, -.46, 0, .25, .62)
    } else if (stars === 1) {
      m.quad(ink, [-.66, -.57, 0], [.66, -.57, 0], [1.04, .35, 0], [-1.04, .35, 0])
      round(m, ink, 0, .37, .01, 1.08, .44)
      round(m, paper, 0, .37, .03, .82, .25)
      round(m, blue, 0, .4, .05, .62, .12)
      m.panel(ink, 0, -.62, .01, 1.43, .21)
    } else {
      for (const s of [-1, 1]) {
        m.quad(paper, [-1.1, 0, 0], [-.43, .64 * s, 0], [.43, .64 * s, 0], [1.1, 0, 0])
      }
      round(m, ink, 0, 0, .02, .44)
      m.at([0, 0, .04], 0, () => {
        m.panel(red, 0, 0, 0, .52, 2.3)
        m.panel(ink, 0, 0, .02, .31, 2.25)
      }, 1, -.77)
    }
  })
}

export function namedBoard(press: Press, variant: number) {
  const { name, animal, stars } = readGate(variant)
  const m = new Cut(press)
  const shift = !m.night && stars < 3 ? -1.2 : 0
  m.surface = m.night ? tile.leaflet : tile.lit
  if (!m.night) for (const side of [-1, 1]) {
    m.panel(ink, side * 2, .5, -.19, .39, 1)
    m.panel(gold, side * 2, .5, -.17, .17, 1)
  }
  const supports = m.vertexCount
  m.box(ink, shift, 1.68, 0, 7.88, 3.36, .22)
  function print() {
    m.panel(sea, .05, 1.63, .12, 7.61, 3.14)
    m.panel(gold, .05, 1.77, .13, 7.57, 2.99)
    m.panel(ink, .05, 1.72, .15, 7.33, 2.82)
    m.panel(paper, 1.31, m.night ? 1.72 : 2.42, .17, 4.77, m.night ? 2.82 : 1.42)
    lettering(m, name, 1.36, m.night ? 1.72 : 2.42, .19, Math.min(4.42, name.length * 1.04), m.night ? 1.53 : 1.07, ink)
    for (const [i, c] of [ink, gold, paper].entries()) round(m, c, -2.43, 1.71, .2 + i * .02, 1.71 - i * .145)
    if (!m.night) {
      for (const s of [-1, 1]) {
        round(m, ink, -2.43 + 1.55 * s, 1.71, .28, .084, .084, 6)
        round(m, paper, -2.43 + 1.55 * s, 1.74, .3, .048, .046, 6)
      }
    }
    profile(m, animal, -2.39, 1.68, .26, .092, .106)
    if (!m.night && stars < 3) m.at([1.15, 0, 0], 0, () => pennant(m, stars))
  }
  m.at([shift, 0, 0], 0, print)
  if (m.night) m.at([0, 0, 0], PI, print)
  else starRow(m, stars, shift + 1.35, 1.02, .21, 1.47)
  const board = m.finish(false)
  // Pop just the new brass star out of its socket. An absolute seek
  // restores the resting cut, even on a released or skipped award.
  const clips = { idle: 1, earn: .58 }
  if (m.night || !stars) {
    if (!m.night) planPrint(board, 5.55, supports)
    return instance(board, clips)
  }
  const pop = new Cut(press)
  pop.surface = tile.lit
  const x = shift + 1.35 + (stars - 2) * 1.47
  pop.at([x, 1.02, .3], 0, () => {
    stamp(pop, star, ink, 1.24, 0)
    stamp(pop, star, '#ffdf45', 1.1, .02)
    for (const s of [-1, 1]) for (const k of [-1, 1])
      pop.tri(paper, [s * .84, k * .76, 0], [s * 1.08, k * .56, 0], [s * 1.56, k * 1.21, 0])
  })
  const flash = pop.finish(false)
  flash.visible = false
  board.add(flash)
  planPrint(board, stars < 3 ? 5.55 : 4.2, supports)
  const p = flash.geometry.getAttribute('position')
  const rest = p.array.slice()
  return instance(board, clips, (clip, t) => {
    const u = Math.max(0, t / clips.earn)
    flash.visible = clip === 'earn' && u < 1
    if (!flash.visible) return
    const wave = Math.sin(PI * Math.sqrt(u)), k = .62 + wave * .48
    for (let i = 0; i < p.count; i++) {
      p.setXY(i, x + (rest[3 * i]! - x) * k, 1.02 + (rest[3 * i + 1]! - 1.02) * k + .41 * wave)
    }
    p.needsUpdate = true
  })
}
