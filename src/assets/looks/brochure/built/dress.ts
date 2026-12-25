/** Round eleven, the built world: what is drawn and stops nobody: what the break left on floors, the names over doors, the lamps' fittings. */
import type { DressName, PlanLamp } from '../../../../contract/houses.ts'
import { lettering } from '../lettering.ts'
import { gold, ink, paper, random, tile, type Cut } from '../ink.ts'
import { badge, banner } from '../plates.ts'
import { HEART_DRESS } from './hearts.ts'
import { PLACE_DRESS } from './places.ts'
import { cream, deep, frost, teal } from './walls.ts'

const rust = '#a5432c'

/** A board with a word on it, both sides framed. */
function board(m: Cut, text: string, w: number, h: number, back = deep, size = 0.62): void {
  m.box(ink, 0, h / 2, 0, w + 0.2, h + 0.2, 0.16)
  m.box(back, 0, h / 2, 0.02, w, h, 0.17)
  const was = m.surface
  m.surface = m.night ? tile.leaflet : tile.enamel
  // A stroke no thicker than a third of its letter: thicker, a long word on a narrow board runs together at the night's rows.
  const wide = w * (text.length > 4 ? 0.9 : 0.82)
  lettering(m, text, 0, h / 2, 0.112, wide, h * size, paper, Math.min(0.12, (wide / text.length) * 0.3))
  m.surface = was
}

/** The compact heart's four posts (plans.ts, in the order of their `size`): each board's turn from the post's own, to the food court, the gift shop and the washroom. */
const ARROWS: readonly (readonly [number, number, number])[] = [[2.08, -1.7, -2.82], [1.21, -2.81, 1.44], [0.16, 2.3, 0.35], [0.88, 1.3, 0.87]]
/** What the posters say, two lines each, and the menu's three columns under their heads. */
const POSTERS: readonly (readonly [string, string])[] = [['FEEDING', 'TODAY AT 4'], ['MEET THE', 'RAPTORS'], ['BRING THE', 'CHILDREN']]
const MENU: readonly (readonly string[])[] = [['HOT', 'BURGER', 'FRIES', 'PIE'], ['COLD', 'COLA', 'JUICE', 'TEA'], ['SWEET', 'CONE', 'CAKE', 'FUDGE']]

/** The keepers' mark for a hatch, as on its own block and on the map: a ring, and a wheel's three spokes; lying flat, `r` across half. */
function lidMark(m: Cut, r: number): void {
  for (let i = 0; i < 12; i++) {
    const [a, b] = [(i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2]
    const p = (t: number, by: number): [number, number, number] => [Math.sin(t) * by, 0.004, Math.cos(t) * by]
    m.quad(ink, p(a, r), p(b, r), p(b, r * 0.76), p(a, r * 0.76))
  }
  for (let i = 0; i < 3; i++) {
    const a = Math.PI + (i * Math.PI * 2) / 3, [s, c] = [Math.sin(a), Math.cos(a)], w = r * 0.13
    m.quad(ink, [c * w, 0.006, -s * w], [s * r * 0.8 + c * w, 0.006, c * r * 0.8 - s * w], [s * r * 0.8 - c * w, 0.006, c * r * 0.8 + s * w], [-c * w, 0.006, s * w])
  }
}

const DRAW: Readonly<Record<DressName, (m: Cut, seed: number, size: number) => void>> = {
  ...HEART_DRESS,
  ...PLACE_DRESS,
  shards(m, seed) {
    const r = random(seed + 3)
    for (let i = 0; i < 16; i++) {
      const [x, z, s, a] = [(r() - 0.5) * 2.4, (r() - 0.5) * 1.7, 0.07 + r() * 0.17, r() * 6]
      const p = (k: number): [number, number, number] => [x + s * Math.sin(a + k), 0.06 + (k === 0 ? 0.03 : 0), z + s * Math.cos(a + k)]
      m.tri(i % 3 === 0 ? '#e6f4ee' : frost, p(0), p(2.2), p(4.1))
    }
  },
  leaves(m, seed) {
    const r = random(seed + 9)
    for (let i = 0; i < 26; i++) {
      const [x, z, s, a] = [(r() - 0.5) * 3.4, (r() - 0.5) * 2.6, 0.1 + r() * 0.12, r() * 6]
      const c = ['#4d5a26', '#5f4a22', '#38512a', '#6d5a2a'][i % 4]!
      m.quad(c, [x, 0.055, z], [x + s * Math.sin(a + 0.6), 0.07, z + s * Math.cos(a + 0.6)], [x + 2 * s * Math.sin(a), 0.055, z + 2 * s * Math.cos(a)], [x + s * Math.sin(a - 0.6), 0.06, z + s * Math.cos(a - 0.6)])
    }
  },
  cables(m, seed) {
    // Three lines hanging from what broke above, one with its fitting still on it.
    for (let k = 0; k < 3; k++) {
      const x0 = -1.2 + k * 1.1
      const drop = 0.7 + ((seed + k * 5) % 4) * 0.32
      let last: [number, number, number] = [x0, 0.1, 0]
      for (let i = 1; i <= 5; i++) {
        const t = i / 5
        const next: [number, number, number] = [x0 + 0.5 * t * (k - 1), 0.1 - drop * Math.sin((t * Math.PI) / 2), 0.25 * Math.sin(t * 2 + k)]
        m.beam('#0f1a1c', last, next, 0.05)
        last = next
      }
      if (k === 1) m.box('#93a5a3', last[0], last[1] - 0.06, last[2], 1.1, 0.1, 0.2)
    }
  },
  paper(m, seed) {
    const r = random(seed + 21)
    for (let i = 0; i < 9; i++) m.at([(r() - 0.5) * 3, 0.055 + i * 0.002, (r() - 0.5) * 2.2], r() * 6, () => m.box(i % 4 === 0 ? '#c98a55' : '#c9bf9a', 0, 0, 0, 0.2 + 0.12 * r(), 0.012, 0.3))
  },
  poster(m, seed, size) {
    const [w, h] = [1.5 * size, 2 * size]
    m.box(ink, 0, h / 2, 0, w + 0.16, h + 0.16, 0.08)
    m.box(['#8a4730', '#23606b', '#8d6a1d'][seed % 3]!, 0, h / 2, 0.02, w, h, 0.08)
    m.label(seed % 2 === 0 ? badge : banner, 0, h * 0.58, 0.075, w * 0.84, seed % 2 === 0 ? w * 0.8 : h * 0.7)
    POSTERS[seed % 3]!.forEach((line, k) => lettering(m, line, 0, h * 0.18 - k * 0.17 * size, 0.068, Math.min(w * 0.86, line.length * 0.15 * size), 0.17 * size, cream, 0.028 * size))
  },
  menu(m, _seed, size) {
    m.at([0, 0, 0], 0, () => {
      m.box(ink, 0, 0.6, 0, 2.8, 1.2, 0.1)
      MENU.forEach((column, i) => column.forEach((word, k) => lettering(m, word, -0.9 + i * 0.9, 1 - k * 0.25, 0.058, word.length * 0.12, k === 0 ? 0.2 : 0.16, k === 0 ? gold : cream, 0.028)))
    }, size)
  },
  awning(m, seed, size) {
    const n = Math.max(4, Math.round(12 * size))
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i - n / 2) * 0.8, (i - n / 2 + 1) * 0.8]
      const c = i % 2 === 0 ? rust : cream
      const torn = (i * 5 + seed) % 7 === 0
      m.quad(c, [a, 0.55, -0.6], [b, 0.55, -0.6], [b, 0, 0.9], [a, 0, 0.9])
      m.quad(c, [a, 0, 0.9], [b, 0, 0.9], [b, torn ? -0.8 : -0.3, 0.9], [a, -0.3, 0.9])
    }
  },
  lampOut(m) {
    m.box('#4d5a58', 0, 0, 0, 1.4, 0.1, 0.24)
  },
  pipes(m) {
    for (const [y, c] of [[0, '#8a4730'], [0.22, '#93a5a3'], [0.4, teal]] as const) m.box(c, 0, y, 0.12, 9, 0.12, 0.12)
    for (const x of [-4, -1.4, 1.4, 4]) m.box(ink, x, 0.2, 0.1, 0.12, 0.62, 0.2)
  },
  planks(m, seed) {
    for (let i = 0; i < 6; i++) m.at([-0.9 + i * 0.36, 0.09 + 0.05 * (i % 2), 0.2 * ((i * 3 + seed) % 3) - 0.2], 0.3 * ((i + seed) % 4) - 0.4, () => m.box(i % 2 === 0 ? '#87694a' : '#66502f', 0, 0, 0, 0.24, 0.05, 1.9), 1, 0.06 * ((i % 3) - 1))
  },
  canopy(m) {
    // The carousel's round: its deck's rim and its painted top, on eight posts.
    const n = 16
    const p = (r: number, y: number, k: number): [number, number, number] => [r * Math.sin((k * 2 * Math.PI) / n), y, r * Math.cos((k * 2 * Math.PI) / n)]
    for (let k = 0; k < n; k++) {
      const c = k % 2 === 0 ? rust : cream
      m.quad(c, p(7.4, 3.9, k), p(7.4, 3.9, k + 1), p(1.9, 5.7, k + 1), p(1.9, 5.7, k))
      m.tri(c, p(1.9, 5.7, k), p(1.9, 5.7, k + 1), [0, 6.6, 0])
      const cut = k === 5 || k === 11 ? 3.0 : 3.5
      m.quad(k % 2 === 0 ? teal : gold, p(7.4, cut, k), p(7.4, cut, k + 1), p(7.4, 4, k + 1), p(7.4, 4, k))
      m.quad(ink, p(7.3, 3.88, k), p(7.3, 3.88, k + 1), p(1.7, 4.4, k + 1), p(1.7, 4.4, k))
      m.quad(teal, p(7, 0, k), p(7, 0, k + 1), p(7, 0.29, k + 1), p(7, 0.29, k))
      m.quad(gold, p(7.02, 0.2, k), p(7.02, 0.2, k + 1), p(7.02, 0.29, k + 1), p(7.02, 0.29, k))
      m.quad('#6d5236', p(7, 0.285, k), p(7, 0.285, k + 1), p(1.6, 0.285, k + 1), p(1.6, 0.285, k))
      if (k % 2 === 0) {
        const [x, , z] = p(6.75, 0, k + 0.5)
        m.post(paper, x, 2.1, z, 0.07, 3.6, 0.07, 6)
        m.box(gold, x, 3.6, z, 0.26, 0.26, 0.26)
      }
    }
    m.box(gold, 0, 6.8, 0, 0.3, 0.5, 0.3)
  },
  drip(m, seed) {
    // Rain through the roof, standing on the floor.
    const was = m.surface
    m.surface = m.night ? tile.walk : tile.enamel
    const pts = Array.from({ length: 9 }, (_, i): [number, number, number] => {
      const a = (i / 9) * Math.PI * 2
      const r = 1 + 0.35 * Math.sin(i * 2.3 + seed)
      return [r * 1.3 * Math.sin(a), 0.06, r * Math.cos(a)]
    })
    pts.forEach((q, i) => m.tri(m.night ? '#ffffff' : '#7fb3ab', [0, 0.06, 0], q, pts[(i + 1) % 9]!))
    m.surface = was
  },
  streamer(m, seed) {
    // A string of flags fallen from between two poles, one end still up.
    let last: [number, number, number] = [-4, 2.6, 0]
    for (let i = 1; i <= 14; i++) {
      const t = i / 14
      const y = Math.max(0.09, 2.6 - 3.4 * t + 0.4 * Math.sin(t * 5))
      const next: [number, number, number] = [-4 + 8 * t, y, 0.5 * Math.sin(t * 4 + seed)]
      m.beam(ink, last, next, 0.035)
      const c = [rust, gold, teal, cream][i % 4]!
      if (y > 0.4) m.tri(c, last, next, [(last[0] + next[0]) / 2, y - 0.4, next[2]])
      else m.tri(c, [next[0], 0.07, next[2]], [next[0] + 0.3, 0.07, next[2] + 0.12], [next[0] + 0.1, 0.07, next[2] + 0.42])
      last = next
    }
    m.post(teal, -4, 1.4, 0, 0.06, 2.8, 0.05, 6)
  },
  shopSign(m) {
    m.at([0, 0.35, 0], 0, () => board(m, 'SHOP', 4.4, 1.2, rust))
    for (const x of [-1.6, 1.6]) m.box(ink, x, 0.2, -0.1, 0.12, 0.5, 0.12)
  },
  foodSign(m) {
    m.at([0, 0.2, 0], 0, () => board(m, 'FOOD', 4.6, 1.3, teal))
    // A cone twice a man's height beside it, tipped.
    m.at([4.2, 0, 0.1], 0, () => {
      m.lathe((i) => (i % 2 === 0 ? '#a9743a' : '#7f5526'), [[0, 0.06, 0.06], [1.5, 0.55, 0.55]], 10)
      m.lathe(cream, [[1.45, 0.62, 0.62], [1.8, 0.66, 0.66], [2.15, 0.44, 0.44], [2.35, 0.1, 0.1]], 10)
      m.lathe(rust, [[2.1, 0.46, 0.46], [2.4, 0.3, 0.3], [2.55, 0.06, 0.06]], 10)
    }, 1, 0.24)
  },
  reptileSign(m, _seed, size) {
    m.at([0, 0, 0], 0, () => {
      m.box(ink, 0, 0.55, 0, 7.4, 1.1, 0.24)
      m.box(teal, 0, 0.55, 0.02, 7.2, 0.9, 0.26)
      m.box(gold, 0, 0.08, 0.02, 7.4, 0.12, 0.3)
      m.label(badge, 0, 0.72, 0.17, 1.9, 1.8)
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.tri(i % 2 === 0 ? cream : gold, [s * (1.5 + i * 0.55), 0.3, 0.17], [s * (1.9 + i * 0.55), 0.3, 0.17], [s * (1.7 + i * 0.55), 0.84 - i * 0.07, 0.17])
    }, size)
  },
  staffSign(m) {
    board(m, 'STAFF', 1.9, 0.48, ink, 0.72)
  },
  // Lit from within, the lid's mark on every side one comes from: seen along a wall as well as from before it.
  hatchSign(m, _seed, size) {
    const post = size === 2, y = post ? 1.9 : 0.34, z = post ? 0 : 0.27
    if (post) m.post(ink, 0, 0.76, 0, 0.09, 1.52, 0.07, 6)
    else m.box(ink, 0, y, 0.03, 0.4, 0.3, 0.1)
    m.box(ink, 0, y, z, 0.66, 0.66, 0.44)
    for (const [k, up] of [[0.4, y + 0.36], [0.4, y - 0.36]] as const) {
      m.box(ink, 0, up, z, 0.74, 0.09, 0.52)
      for (let i = 0; i < 5; i++) m.box('#ffc23d', -0.31 + i * 0.155, up, z, 0.075, 0.095, k + 0.13)
    }
    const face = (x: number, dz: number, yaw: number): void => m.at([x, y, z + dz], yaw, () => {
      const was = m.surface
      m.surface = m.night ? tile.lit : tile.enamel
      m.box('#ffffff', 0, 0, 0, yaw % Math.PI === 0 ? 0.6 : 0.4, 0.6, 0.02)
      m.surface = was
      m.at([0, 0, 0.012], 0, () => lidMark(m, yaw % Math.PI === 0 ? 0.28 : 0.19), 1, 0, Math.PI / 2)
    })
    face(0, 0.225, 0)
    face(0.335, 0, Math.PI / 2)
    face(-0.335, 0, -Math.PI / 2)
    if (post) face(0, -0.225, Math.PI)
  },
  // `size`: which of ARROWS: where the heart's food, shop and washroom lie from there. It had bars for words (playtest two-1, 097).
  arrowsSign(m, _seed, size) {
    m.post(ink, 0, 1.35, 0, 0.07, 2.7, 0.06, 6)
    ARROWS[size - 1]!.forEach((turn, k) => m.at([0, 2.4 - k * 0.42, 0], turn, () => {
      const c = [teal, rust, '#8d6a1d'][k]!
      m.box(c, 0.72, 0, 0, 1.34, 0.36, 0.07)
      for (const s of [1, -1]) {
        const p = (x: number, y: number): [number, number, number] => [x, y, s * 0.035]
        if (s > 0) m.tri(c, p(1.39, -0.18), p(1.68, 0), p(1.39, 0.18))
        else m.tri(c, p(1.39, 0.18), p(1.68, 0), p(1.39, -0.18))
        const text = ['FOOD', 'SHOP', 'TOILETS'][k]!
        m.at([0.72, 0, 0], s > 0 ? 0 : Math.PI, () => lettering(m, text, 0, 0, 0.042, text.length > 4 ? 1.14 : 0.78, 0.25, cream, 0.035))
      }
    }))
  },
}

export const drawDress = (m: Cut, what: DressName, seed: number, size: number): void => DRAW[what](m, seed, size)

/** The glass of a bulb or a tube with light in it. */
export const litGlass = (m: Cut, kind: 'bulb' | 'tube'): void => {
  const was = m.surface
  m.surface = tile.lit
  if (kind === 'bulb') m.box('#ffe9b0', 0, 0, 0, 0.2, 0.2, 0.2)
  else m.box('#ffffff', 0, 0, 0, 1.42, 0.12, 0.18)
  m.surface = was
}

/** A lamp's fitting, lit or dead. One that comes and goes hangs dead here; its lit glass is there while it burns (builtView.ts houseMovers). */
export function fitting(m: Cut, l: PlanLamp): void {
  if (l.kind === 'glow' || l.kind === 'lit' || l.kind === 'ember') return
  const lit = m.night ? l.on && l.beat === undefined : true
  const was = m.surface
  const glow = (colour: string, draw: () => void) => {
    m.surface = lit && m.night ? tile.lit : tile.enamel
    void colour
    draw()
    m.surface = was
  }
  const { x, z } = l.at
  const y = l.y
  const glass = lit ? '#ffffff' : '#3c4a48'
  if (l.kind === 'beam') {
    // A car's lamp: its glass, and the first metres of its light in the wet air.
    m.at([x, y, z], l.turn ?? 0, () => {
      glow(glass, () => m.box('#fff0c4', 0, 0, 0.06, 0.26, 0.2, 0.05))
    })
  } else if (l.kind === 'tube') {
    m.box('#3c4d50', x, y + 0.1, z, 1.6, 0.08, 0.3)
    glow(glass, () => m.box(glass, x, y, z, 1.4, 0.1, 0.16))
  } else if (l.kind === 'bulb') {
    m.box(ink, x, y + 0.36, z, 0.05, 0.4, 0.05)
    m.lathe(teal, [[y + 0.02, 0.4, 0.4, x, z], [y + 0.2, 0.1, 0.1, x, z]], 10, false)
    glow(glass, () => m.box(lit ? '#ffe9b0' : glass, x, y, z, 0.18, 0.18, 0.18))
  } else if (l.kind === 'lantern') {
    if (y > 4.5) m.post(teal, x, y - 1.2, z, 0.06, 2.4, 0.06, 6)
    m.box(ink, x, y + 0.36, z, 0.56, 0.1, 0.56)
    m.box(teal, x, y + 0.48, z, 0.3, 0.16, 0.3)
    for (const dx of [-0.2, 0.2]) for (const dz of [-0.2, 0.2]) m.box(ink, x + dx, y + 0.06, z + dz, 0.05, 0.5, 0.05)
    glow(glass, () => m.box(lit ? '#fff0c4' : glass, x, y + 0.06, z, 0.32, 0.44, 0.32))
  } else {
    m.box(ink, x, y, z, 0.3, 0.3, 0.3)
    const at = m.surface
    m.surface = m.night ? tile.stop : tile.enamel
    m.box('#ed4034', x, y, z, 0.2, 0.22, 0.34)
    m.surface = at
  }
}
