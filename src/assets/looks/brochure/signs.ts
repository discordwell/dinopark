import { invisiblePivot } from './definition.ts'
import { cloth } from './ui/pennants.ts'
import { planPrint } from './sign-spacing.ts'
import { stamp } from './effects.ts'
import { residentOrder, type Resident } from './exhibits.ts'
import { Cut, PI, arc, gold, ink, instance, paper, red, sea, tile, type V, type Press } from './ink.ts'
import { lettering } from './lettering.ts'
import { profile, profileOf } from './plaque.ts'
import { PEN_LOOKS } from './pen-look.ts'
import { ROSTER } from '../../../core/data/risk.ts'

export type Stars = 0 | 1 | 2 | 3
// Eight base-42 sorts plus six bits for portrait, sockets and flag fit in
// a JS integer. No mutable lookup table between the plan and the walk.
const sorts = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-'.?…"
export function signName(text: string) {
  const name =
    text
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toUpperCase()
      .replace(/[’‘]/g, "'")
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/[^ A-Z0-9'.?-]/gu, '?') || 'PIP'
  return name.length > 8 ? name.slice(0, 7) + '…' : name
}
// Leave all eight existing portraits and both ordinary and broken
// boards in their original number ranges. No ninth species on paper.
const broken = sorts.length ** 8 * 64
const landed = 2 * broken
type Portrait = Resident | 'mammoth'

// R301: the player's own board stands three such ranges further on for each of its looks (pen-look.ts), under 2 ** 53.
const own = 3 * broken

/** Omit the pennant when this round asks nothing more of the pen. */
export function gateSign(animal: Portrait, name: string, stars: Stars, pennant = true, look = 0): number {
  const portrait = animal === 'mammoth' ? landed : residentOrder.indexOf(animal) * 4
  return look * own + wreathName(name) * 64 + (pennant ? 0 : 32) + portrait + stars
}

export function wreathName(name: string) {
  let type = 0
  for (const c of signName(name)) type = type * sorts.length + sorts.indexOf(c)
  return type
}
/** The wreath for one of the men: his whole name, though it is longer than a sign may be (far-8, D271: "LINDQVI..."); by his place in the roster, below nought. */
export const wreathOf = (name: string): number => { const i = ROSTER.indexOf(name); return i >= 0 && name.length > 8 ? -1 - i : wreathName(name) }
export const readWreath = (variant: number): string => ROSTER[-1 - variant]?.toUpperCase() ?? readName(Math.abs(variant))
// The unused ninth sort marks a broken board. Its low pair of bits
// stores the need independently, since all three sockets are empty.
export function brokenSign(animal: Resident, name: string, lack: 'path' | 'bowl' | 'eye' | null) {
  return broken + gateSign(animal, name, lack === 'path' ? 0 : lack === 'bowl' ? 1 : lack === 'eye' ? 2 : 3)
}

export function readName(type: number) {
  let name = ''
  while (type && name.length < 8) {
    name = sorts[type % sorts.length] + name
    type = Math.floor(type / sorts.length)
  }
  return name.trim() || 'PIP'
}

export function readGate(all: number) {
  const look = Math.floor(Math.abs(all) / own), variant = Math.abs(all) - look * own
  const v = Math.abs(variant) % broken
  const name = readName(Math.floor(v / 64))
  const stars = (v % 4) as Stars
  const fallen = variant >= broken && variant < landed
  return {
    name,
    animal: variant >= landed ? 'mammoth' as const : residentOrder[Math.floor((v % 32) / 4)]!,
    stars: fallen ? (0 as const) : stars,
    pennant: fallen ? stars !== 3 : v % 64 < 32,
    ...(look ? { look } : {}),
    ...(fallen ? { need: stars } : {}),
  }
}

export function round(m: Cut, col: string, x: number, y: number, z: number, r: number, h = r, n = 16) {
  m.at([x, y, z], 0, () => m.disc(col, 0, 0, 0, r, h, n), 1, 0, PI / 2)
}

const star = Array.from({ length: 10 }, (_, i) => {
  const [x, y] = arc(i, 10),
    k = i % 2 ? 0.48 : 1
  return [x * k, y * k] as const
})
export function starRow(m: Cut, stars: Stars, x: number, y: number, z: number, step: number) {
  for (let i = 0; i < 3; i++)
    m.at([x + step * (i - 1), y, z], 0, () => {
      stamp(m, star, i < stars ? '#ffca28' : '#507883', step * 0.49, 0)
    })
}

function pennant(m: Cut, stars: number) {
  const { field, cuts } = cloth[stars]!
  m.panel(ink, 4.02, 3.01, 0, 3.14, 0.32)
  m.panel(gold, 4.08, 3.06, 0.02, 2.88, 0.12)
  for (const [i, col] of [ink, field].entries()) {
    const x = 4.1,
      w = 1.38 - 0.15 * i,
      y = 0.68 + i * 0.17,
      z = 0.04 + i * 0.03
    m.panel(col, x, (y + 2.95) / 2, z, 2 * w, 2.95 - y)
    for (const s of [-1, 1]) m.tri(col, [x, y, z], [x + s * w, y, z], [x + s * w, y - 0.64, z])
  }
  for (const [i, [col, points]] of cuts.entries()) {
    const v = points.map(([x, y]): V => [4.1 + x * 0.1, 2.89 - y * 0.1, 0.09 + 0.012 * i])
    for (let j = 2; j < v.length; j++) m.tri(col, v[0]!, v[j]!, v[j - 1]!)
  }
}

// Hang a works plate on the surviving strap. The eye costs a third
// star, but only the path and bowl can keep the crew away.
function worksPlate(m: Cut, animal: Portrait, name: string, need: Stars) {
  const crew = need >= 2
  const shift = need === 3 ? 1.18 : 0
  m.at([shift, 0, 0], 0, () => {
    m.panel(ink, -0.55, 1.8, 0, 6.97, 3.55)
    m.panel(red, -0.55, 1.83, 0.03, 6.58, 3.13)
    m.panel(paper, 0.33, 2.61, 0.06, 4.85, 1.5)
    lettering(m, name, 0.42, 2.61, 0.08, Math.min(4.44, name.length * 1.04), 1.1, ink)
    profile(m, animal, -1.12, 1.05, 0.08, 0.054, 0.058, paper)
    for (const x of [0.14, 1.19, 2.24]) {
      m.at([x, 1.05, 0.09], 0, () => {
        stamp(m, star, paper, 0.52, 0)
        stamp(m, star, '#b33a36', 0.35, 0.02)
      })
    }
    if (need !== 3) m.at([0, 0.23, -0.05], 0, () => pennant(m, need))
    // The bolted disc can be read even before the name comes into focus.
    for (const [i, col] of [ink, paper, crew ? gold : red].entries())
      round(m, col, -3.81, 1.87, 0.13 + 0.03 * i, 1.87 - 0.17 * i)
    if (crew) {
      m.at([-3.81, 1.87, 0.23], 0, () => {
        m.panel(ink, 0, -0.31, 0, 0.52, 2.03)
        m.panel(ink, -0.23, 0.72, 0, 1.53, 0.7)
        m.quad(ink, [0.46, 1.07, 0], [1.02, 0.63, 0], [1.23, 0.15, 0], [0.45, 0.38, 0])
        m.panel(gold, -0.65, 0.72, 0.01, 0.12, 0.73)
      }, 1, -0.49)
    } else {
      for (const s of [-1, 1])
        m.at([-3.81, 1.87, 0.24 + s * 0.02], 0, () => {
          m.panel('#ad2c28', 0, -0.07, 0, 2.55, 0.76)
          m.panel(paper, 0, 0, 0.01, 2.52, 0.61)
          for (const x of [-1, 1]) round(m, ink, x, 0, 0.02, 0.078, 0.078, 5)
        }, 1, s * PI / 4)
    }
  })
}

/** The words of core/view/controlWords.ts MANEATER_TAG, in the sign's capitals. */
export const signTag = (killed: number): string => (killed > 1 ? `MANEATER X ${killed}` : 'MANEATER')

export function namedBoard(press: Press, variant: number) {
  const { name, animal, stars, pennant: flag, need, look } = readGate(variant)
  const own = look ? PEN_LOOKS.sign[look] : null, { field, line, ground } = own ? { ...own, ground: own.field } : { field: sea, line: gold, ground: ink }
  const clips = { idle: 1, earn: 0.58 }
  if (press.night && animal === 'mammoth') return invisiblePivot(press, clips)
  const m = new Cut(press)
  const shift = !m.night && stars < 3 && flag ? -1.2 : 0
  m.surface = m.night ? tile.leaflet : tile.lit
  if (!m.night)
    for (const side of [-1, 1]) {
      m.panel(ink, side * 2, 0.5, -0.19, 0.39, 1)
      m.panel(gold, side * 2, 0.5, -0.17, 0.17, 1)
    }
  const supports = m.vertexCount
  // R451: the red board over the name of one that has killed, whether its pen stands or lies broken.
  const killed = m.night ? 0 : press.traits?.killed ?? 0
  const tagged = (x: number): void => {
    if (!killed) return
    const says = signTag(killed)
    m.panel(ink, x, 4.16, 0.1, 7.88, 1.5)
    m.panel(red, x, 4.16, 0.13, 7.6, 1.24)
    lettering(m, says, x, 4.16, 0.16, Math.min(7.1, says.length * 0.66), 0.86, paper)
  }
  if (!m.night && need !== undefined) {
    worksPlate(m, animal, name, need)
    tagged(-0.55)
    const board = m.finish(false)
    planPrint(board, flag ? 5.68 : 4.5, supports, false, true)
    return instance(board, clips)
  }
  m.box(ink, shift, 1.68, 0, 7.88, 3.36, 0.22)
  function print() {
    m.panel(field, 0.05, 1.63, 0.12, 7.61, 3.14)
    m.panel(line, 0.05, 1.77, 0.13, 7.57, 2.99)
    m.panel(ground, 0.05, 1.72, 0.15, 7.33, 2.82)
    m.panel(paper, 1.31, m.night ? 1.72 : 2.42, 0.17, 4.77, m.night ? 2.82 : 1.42)
    lettering(
      m,
      name,
      1.36,
      m.night ? 1.72 : 2.42,
      0.19,
      Math.min(4.42, name.length * 1.04),
      m.night ? 1.53 : 1.07,
      ink,
    )
    for (const [i, c] of [ink, line, paper].entries())
      round(m, c, -2.43, 1.71, 0.2 + i * 0.02, 1.71 - i * 0.145)
    if (!m.night) {
      for (const s of [-1, 1]) {
        round(m, ink, -2.43 + 1.55 * s, 1.71, 0.28, 0.084, 0.084, 6)
        round(m, paper, -2.43 + 1.55 * s, 1.74, 0.3, 0.048, 0.046, 6)
      }
    }
    profile(m, animal, -2.39, 1.68, 0.26, 0.092, 0.106)
    profileOf(m, animal, press.traits, -2.39, 1.68, 0.26, 0.092, 0.106)
    if (!m.night && stars < 3 && flag) m.at([1.15, 0, 0], 0, () => pennant(m, need ?? stars))
  }
  m.at([shift, 0, 0], 0, print)
  tagged(shift + 0.05)
  if (m.night) m.at([0, 0, 0], PI, print)
  else starRow(m, stars, shift + 1.35, 1.02, 0.21, 1.47)
  const board = m.finish(false)
  // Pop just the new brass star out of its socket. An absolute seek
  // restores the resting cut, even on a released or skipped award.
  if (m.night || !stars) {
    if (!m.night) planPrint(board, flag ? 5.55 : 4.2, supports)
    return instance(board, clips)
  }
  const pop = new Cut(press)
  pop.surface = tile.lit
  const x = shift + 1.35 + (stars - 2) * 1.47
  pop.at([x, 1.02, 0.3], 0, () => {
    stamp(pop, star, ink, 1.24, 0)
    stamp(pop, star, '#ffdf45', 1.1, 0.02)
    for (const s of [-1, 1])
      for (const k of [-1, 1])
        pop.tri(paper, [s * 0.84, k * 0.76, 0], [s * 1.08, k * 0.56, 0], [s * 1.56, k * 1.21, 0])
  })
  const flash = pop.finish(false)
  flash.visible = false
  board.add(flash)
  planPrint(board, stars < 3 && flag ? 5.55 : 4.2, supports)
  const p = flash.geometry.getAttribute('position')
  const rest = p.array.slice()
  return instance(board, clips, (clip, t) => {
    const u = Math.max(0, t / clips.earn)
    flash.visible = clip === 'earn' && u < 1
    if (!flash.visible) return
    const wave = Math.sin(PI * Math.sqrt(u)),
      k = 0.62 + wave * 0.48
    for (let i = 0; i < p.count; i++) {
      p.setXY(i, x + (rest[3 * i]! - x) * k, 1.02 + (rest[3 * i + 1]! - 1.02) * k + 0.41 * wave)
    }
    p.needsUpdate = true
  })
}
