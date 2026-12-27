/** Round eleven, the built world: the props of a plan, each drawn to the solid the rules give it (src/core/data/houses/props.ts), its front +Z. */
import type { PropName } from '../../../../contract/houses.ts'
import { gold, ink, paper, tile, type Cut, type V } from '../ink.ts'
import { clump } from '../foliage.ts'
import { HEART_PROPS } from './hearts.ts'
import { PLACE_PROPS } from './places.ts'
import { cream, deep, steel, teal } from './walls.ts'

const rust = '#a5432c'
const wood = '#7d6040'
const bone = '#d8cdaa'
const boneDark = '#a2977a'

function top(m: Cut): void {
  m.lathe(paper, [[0, 0.6, 0.6], [0.07, 0.62, 0.62]], 12)
  m.lathe(rust, [[0.005, 0.63, 0.63], [0.05, 0.63, 0.63]], 12, false)
}

function stool(m: Cut, x: number, z: number, tipped: boolean): void {
  const draw = () => {
    m.lathe(gold, [[0.42, 0.19, 0.19], [0.48, 0.2, 0.2]], 8)
    m.box(ink, 0, 0.21, 0, 0.07, 0.42, 0.07)
    m.lathe(ink, [[0, 0.16, 0.16], [0.03, 0.16, 0.16]], 8)
  }
  if (tipped) m.at([x, 0.19, z], x * 3, draw, 1, Math.PI / 2)
  else m.at([x, 0, z], 0, draw)
}

/** A carousel's animal: a small long-necked beast, its saddle, its brass pole to the canopy. */
function mount(m: Cut, seed: number): void {
  const hide = ['#2d7f86', '#8a5a2e', '#5f8240', '#7f3a30'][seed % 4]!
  const belly = '#d8c998'
  const saddle = seed % 2 === 0 ? '#a53a2c' : gold
  m.post(gold, 0, 1.75, 0, 0.045, 3.5, 0.045, 6)
  const horned = seed % 3 === 0
  m.box(hide, 0, 0.82, 0, 0.46, 0.5, 1.02)
  m.box(belly, 0, 0.6, 0, 0.36, 0.14, 0.86)
  m.box(saddle, 0, 1.09, -0.05, 0.52, 0.1, 0.46)
  m.box(paper, 0, 1.16, -0.28, 0.44, 0.16, 0.09)
  for (const s of [-1, 1]) for (const z of [-0.34, 0.36]) m.beam(hide, [s * 0.17, 0.66, z], [s * 0.21, 0.12, z + (z > 0 ? 0.16 : -0.12)], 0.15)
  m.beam(hide, [0, 0.9, -0.46], [0, 0.72, -0.98], 0.2, 0.2)
  if (horned) {
    m.box(hide, 0, 0.98, 0.74, 0.36, 0.36, 0.5)
    m.at([0, 1.12, 0.5], 0, () => m.box(saddle, 0, 0.08, 0, 0.72, 0.62, 0.08), 1, 0, -0.3)
    for (const s of [-1, 1]) m.beam(paper, [s * 0.14, 1.14, 0.78], [s * 0.2, 1.36, 1.1], 0.06)
  } else {
    m.beam(hide, [0, 0.96, 0.42], [0, 1.42, 0.72], 0.2, 0.22)
    m.box(hide, 0, 1.46, 0.84, 0.22, 0.2, 0.4)
    for (let k = 0; k < 4; k++) m.tri(saddle, [0, 1.0 + k * 0.12, 0.34 + k * 0.08], [0, 1.18 + k * 0.12, 0.28 + k * 0.08], [0, 1.1 + k * 0.12, 0.46 + k * 0.08])
  }
  for (const s of [-1, 1]) m.box(paper, s * (horned ? 0.19 : 0.12), horned ? 1.04 : 1.5, horned ? 0.86 : 0.9, 0.03, 0.07, 0.07)
}

/** A long-neck's bones: the thing the great house is known by. Its length runs along z, its head +Z and up. */
function skeleton(m: Cut): void {
  m.box('#7c8172', 0, 0.42, 0, 3, 0.84, 10.8)
  m.box('#a9a587', 0, 0.89, 0, 3.16, 0.12, 10.96)
  for (let z = -4.4; z < 5; z += 2.2) for (const s of [-1, 1]) m.box(gold, s * 1.53, 0.5, z, 0.04, 0.34, 0.9)
  const spine: V[] = []
  const at = (t: number): V => {
    // From the tail's tip (t 0) over the hips and the back to the skull (t 1).
    const z = -5.1 + 10.4 * t + (t > 0.78 ? (t - 0.78) * 1.6 : 0)
    const y = t < 0.3 ? 1.5 + 5.2 * t : t < 0.6 ? 3.06 + 0.5 * Math.sin(((t - 0.3) / 0.3) * Math.PI) : 3.06 + 3.3 * Math.pow((t - 0.6) / 0.4, 1.35)
    return [0, y, z]
  }
  for (let i = 0; i <= 34; i++) spine.push(at(i / 34))
  spine.forEach((p, i) => {
    const s = i < 9 ? 0.09 + i * 0.012 : i < 21 ? 0.24 : 0.24 - (i - 21) * 0.008
    m.box(i % 2 === 0 ? bone : boneDark, p[0], p[1], p[2], s, s, 0.27)
    if (i > 6 && i < 24) m.box(bone, 0, p[1] + s * 0.9, p[2], 0.07, s * 1.3, 0.13)
  })
  // The ribs: two bent bars each.
  for (let i = 11; i < 20; i++) {
    const [, y, z] = spine[i]!
    const r = 0.95 - Math.abs(i - 15) * 0.07
    for (const s of [-1, 1]) {
      m.beam(bone, [0, y, z], [s * r, y - 0.55, z + 0.06], 0.08)
      m.beam(bone, [s * r, y - 0.55, z + 0.06], [s * r * 0.86, y - 1.25, z + 0.02], 0.075)
      if (i % 2 === 1) m.beam(boneDark, [s * r * 0.86, y - 1.25, z + 0.02], [s * r * 0.3, y - 1.5, z], 0.06)
    }
  }
  // The four legs, to the plinth.
  for (const [i, lean] of [[10, -0.1], [20, 0.12]] as const) {
    const [, y, z] = spine[i]!
    for (const s of [-1, 1]) {
      m.box(boneDark, s * 0.42, y - 0.2, z, 0.5, 0.42, 0.34)
      m.beam(bone, [s * 0.62, y - 0.3, z], [s * 0.74, y - 1.12, z + lean], 0.17)
      m.beam(bone, [s * 0.74, y - 1.12, z + lean], [s * 0.7, 1.05, z - lean], 0.13)
      m.box(boneDark, s * 0.7, 1.02, z - lean + 0.06, 0.32, 0.14, 0.4)
    }
  }
  const head = spine[34]!
  m.at([0, head[1] + 0.06, head[2] + 0.28], 0, () => {
    m.box(bone, 0, 0.06, 0.06, 0.34, 0.3, 0.46)
    m.box(bone, 0, -0.02, 0.44, 0.26, 0.18, 0.4)
    m.box(boneDark, 0, -0.17, 0.3, 0.22, 0.07, 0.62)
    for (const s of [-1, 1]) m.box(ink, s * 0.17, 0.09, 0.12, 0.03, 0.13, 0.15)
  }, 1, 0, 0.35)
  for (const z of [-2.2, 1.6]) m.post('#3c4d50', 0, 2, z, 0.05, 2.2, 0.04, 6)
}

function wheels(m: Cut, w: number, d: number, r = 0.16): void {
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) m.box(ink, x, r, z, 0.09, r * 2, r * 2)
}

const DRAW: Readonly<Record<PropName, (m: Cut, seed: number, lit: boolean) => void>> = {
  ...HEART_PROPS,
  ...PLACE_PROPS,
  table(m, seed) {
    m.box(ink, 0, 0.36, 0, 0.1, 0.72, 0.1)
    m.lathe(ink, [[0, 0.3, 0.3], [0.05, 0.28, 0.28]], 8)
    m.at([0, 0.71, 0], 0, () => top(m))
    for (let i = 0; i < 4; i++) if ((seed + i) % 5 !== 0) stool(m, Math.sin(i * 1.57 + 0.6) * 0.98, Math.cos(i * 1.57 + 0.6) * 0.98, (seed + i) % 3 === 0)
  },
  tableOver(m, seed) {
    // On its side, the top a shield; its foot out behind.
    m.at([0, 0.62, 0.05], 0, () => top(m), 1, 0, Math.PI / 2)
    m.box(ink, 0, 0.62, -0.32, 0.1, 0.1, 0.66)
    m.at([0, 0.62, -0.66], 0, () => m.lathe(ink, [[0, 0.3, 0.3], [0.05, 0.28, 0.28]], 8), 1, 0, Math.PI / 2)
    stool(m, 0.9, -0.5, true)
    if (seed % 2 === 0) stool(m, -0.8, 0.7, true)
  },
  bench(m) {
    for (const s of [-1, 1]) {
      m.box(teal, s * 0.72, 0.22, 0, 0.1, 0.44, 0.46)
      m.box(teal, s * 0.72, 0.64, -0.22, 0.1, 0.5, 0.08)
    }
    for (const z of [-0.15, 0, 0.15]) m.box(wood, 0, 0.46, z, 1.74, 0.05, 0.12)
    for (const y of [0.66, 0.82]) m.box(wood, 0, y, -0.25, 1.74, 0.11, 0.04)
  },
  stall(m, seed) {
    const stripe = seed % 2 === 0 ? rust : teal
    m.box(deep, 0, 0.55, 0.55, 2.7, 1.0, 0.44)
    for (let x = -1.2; x < 1.3; x += 0.48) m.box(paper, x, 0.56, 0.78, 0.22, 0.86, 0.03)
    m.box(gold, 0, 1.0, 0.55, 2.84, 0.1, 0.52)
    m.box(paper, 0, 1.1, 0.55, 2.9, 0.1, 0.6)
    for (const s of [-1, 1]) {
      m.box(deep, s * 1.45, 0.55, -0.08, 0.14, 1.1, 1.28)
      m.box(teal, s * 1.42, 1.25, 0.72, 0.1, 2.5, 0.1)
      m.box(teal, s * 1.42, 1.25, -0.72, 0.1, 2.5, 0.1)
    }
    for (let i = 0; i < 8; i++) {
      const [a, b] = [-1.68 + i * 0.42, -1.26 + i * 0.42]
      const torn = (seed + i) % 6 === 0
      const c = i % 2 === 0 ? stripe : cream
      m.quad(c, [a, 2.76, -0.2], [b, 2.76, -0.2], [b, 2.36, 1.3], [a, 2.36, 1.3])
      m.quad(c, [a, 2.36, 1.3], [b, 2.36, 1.3], [b, torn ? 1.7 : 2.12, 1.3], [a, 2.12, 1.3])
      if (!torn) m.quad(c, [a, 2.76, -0.2], [b, 2.76, -0.2], [b, 2.4, -0.95], [a, 2.4, -0.95])
    }
    m.box('#93a5a3', 0.5, 1.3, 0.5, 0.5, 0.34, 0.36)
    m.box(rust, -0.6, 1.24, 0.55, 0.36, 0.2, 0.28)
  },
  bin(m, seed) {
    m.lathe((i) => (i % 2 === 0 ? teal : deep), [[0, 0.27, 0.27], [0.86, 0.33, 0.33]], 8)
    m.lathe(gold, [[0.84, 0.36, 0.36], [0.94, 0.36, 0.36]], 8, false)
    m.lathe(ink, [[0.92, 0.32, 0.32], [1.05, 0.12, 0.12]], 8)
    if (seed % 2 === 0) for (let i = 0; i < 3; i++) m.at([0.5 + i * 0.2, 0.03, 0.2 - i * 0.24], i, () => m.box(paper, 0, 0, 0, 0.3, 0.02, 0.22))
  },
  mount,
  skeleton,
  rack(m, seed) {
    for (const x of [-0.82, 0.82]) for (const z of [-0.26, 0.26]) m.box('#3c4d50', x, 0.98, z, 0.07, 1.96, 0.07)
    for (const y of [0.12, 0.72, 1.32, 1.92]) m.box(steel, 0, y, 0, 1.72, 0.05, 0.6)
    const stuff = [teal, '#8a6b45', gold, '#93a5a3', rust]
    for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) {
      const r = (seed * 5 + k * 7 + i * 3) % 7
      const h = 0.36 + (r % 3) * 0.06
      m.box(stuff[r % 5]!, -0.54 + i * 0.54, 0.15 + k * 0.6 + h / 2, 0, 0.48, h, 0.5)
      m.box(ink, -0.54 + i * 0.54, 0.15 + k * 0.6 + h * 0.6, 0.255, 0.22, 0.09, 0.02)
    }
  },
  cart(m) {
    wheels(m, 1.1, 0.66)
    m.box('#93a5a3', 0, 0.42, 0, 1.44, 0.08, 0.84)
    m.box(teal, 0, 0.74, 0, 1.36, 0.54, 0.78)
    m.box(gold, 0, 1.0, 0, 1.42, 0.08, 0.84)
    m.box('#241f14', 0, 1.03, 0, 1.24, 0.06, 0.66)
    for (const x of [-0.36, 0.3]) m.lathe(steel, [[1.0, 0.16, 0.16, x], [1.24, 0.2, 0.2, x]], 8)
    m.beam(ink, [0.7, 0.6, 0.3], [1.0, 1.05, 0.3], 0.05)
    m.beam(ink, [0.7, 0.6, -0.3], [1.0, 1.05, -0.3], 0.05)
    m.box(ink, 1.0, 1.06, 0, 0.06, 0.06, 0.66)
  },
  cage(m, seed) {
    m.box(ink, 0, 0.08, 0, 1.5, 0.16, 1.24)
    m.box(ink, 0, 1.68, 0, 1.5, 0.12, 1.24)
    m.box('#4a3b28', 0, 0.18, 0, 1.34, 0.06, 1.1)
    for (const x of [-0.72, 0.72]) for (const z of [-0.58, 0.58]) m.box(ink, x, 0.88, z, 0.09, 1.6, 0.09)
    for (let x = -0.56; x < 0.7; x += 0.2) for (const z of [-0.58, 0.58]) m.box(steel, x, 0.88, z, 0.045, 1.5, 0.045)
    for (let z = -0.42; z < 0.5; z += 0.2) for (const x of [-0.72, 0.72]) m.box(steel, x, 0.88, z, 0.045, 1.5, 0.045)
    // The far side is boarded, so it hides what is behind it as the rules have it.
    m.box(seed % 2 === 0 ? teal : '#6f5538', 0, 0.9, 0, 0.06, 1.44, 1.1)
    m.box(gold, 0, 1.2, 0.62, 0.5, 0.3, 0.03)
  },
  urn(m, seed) {
    m.lathe('#8b8a74', [[0, 0.5, 0.5], [0.14, 0.56, 0.56], [0.5, 0.74, 0.74], [0.62, 0.74, 0.74]], 10)
    m.lathe(teal, [[0.3, 0.68, 0.68], [0.42, 0.73, 0.73]], 10, false)
    for (let i = 0; i < 4; i++) clump(m, 0.2 * Math.sin(i * 1.7), 0.56, 0.2 * Math.cos(i * 1.7), 0.66, 0.8, seed + i * 9, 8)
  },
  turnstile(m) {
    m.box(teal, -0.36, 0.52, 0, 0.3, 1.04, 0.46)
    m.box(paper, -0.36, 1.06, 0, 0.36, 0.08, 0.54)
    m.box(gold, -0.36, 0.7, 0.24, 0.2, 0.14, 0.02)
    for (const a of [0.2, 2.3, 4.4]) m.beam(steel, [-0.2, 0.84, 0], [-0.2 + 0.72 * Math.abs(Math.cos(a * 0.4)), 0.84 + 0.42 * Math.sin(a), 0.42 * Math.cos(a)], 0.055)
  },
  lampPost(m) {
    m.lathe(ink, [[0, 0.3, 0.3], [0.2, 0.24, 0.24], [0.42, 0.12, 0.12]], 8)
    m.post(teal, 0, 2.2, 0, 0.09, 4, 0.075, 8)
    m.box(gold, 0, 1.06, 0, 0.2, 0.12, 0.2)
    m.box(ink, 0, 4.22, 0, 0.3, 0.1, 0.3)
  },
  vending(m, seed, lit) {
    m.box(seed % 2 === 0 ? rust : teal, 0, 0.98, 0, 1.28, 1.94, 0.76)
    m.box(ink, 0, 0.09, 0, 1.3, 0.18, 0.78)
    const was = m.surface
    // One still on its battery: its front is the only light on its street.
    if (lit && m.night) m.surface = tile.lens
    m.box(lit ? '#9fd6c6' : '#10201f', -0.16, 1.2, 0.385, 0.8, 1.2, 0.03)
    for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) if ((k * 3 + i * 5 + seed) % 4 !== 0) m.box([gold, rust, '#58853c', cream][(k + i) % 4]!, -0.46 + i * 0.2, 0.74 + k * 0.28, 0.405, 0.12, 0.18, 0.03)
    m.surface = was
    for (const s of [0.2, 0.56]) m.quad('#5d8f8c', [-0.16 - s, 0.64, 0.42], [-0.08 - s + 0.02, 0.64, 0.42], [0.3 - s + 0.1, 1.76, 0.42], [0.2 - s + 0.1, 1.76, 0.42])
    m.box(paper, 0.44, 1.24, 0.39, 0.22, 0.5, 0.03)
    m.box(ink, -0.14, 0.38, 0.39, 0.7, 0.2, 0.03)
  },
  barrier(m) {
    for (const x of [-1.05, 1.05]) m.box(steel, x, 0.55, 0, 0.07, 1.1, 0.07)
    m.box(steel, 0, 1.08, 0, 2.16, 0.07, 0.07)
    m.box(steel, 0, 0.24, 0, 2.16, 0.06, 0.06)
    for (let x = -0.9; x < 1; x += 0.2) m.box(steel, x, 0.66, 0, 0.035, 0.8, 0.035)
    for (const x of [-0.95, 0.95]) m.box(ink, x, 0.03, 0, 0.1, 0.06, 0.6)
    m.box(gold, 0, 0.92, 0.03, 1.1, 0.24, 0.02)
  },
  ferry(m) {
    // The river boat on its cradle, along x: a flat hull, an awning's four posts.
    for (const x of [-1.6, 1.6]) {
      m.box('#5d452b', x, 0.2, 0, 0.26, 0.4, 1.8)
      for (const s of [-1, 1]) m.beam('#5d452b', [x, 0.3, s * 0.85], [x, 0.95, s * 0.98], 0.13)
    }
    const hull = (y: number, w: number, l: number): V[] => [[-l, y, -w * 0.7], [l * 0.7, y, -w], [l, y, 0], [l * 0.7, y, w], [-l, y, w * 0.7]]
    const [low, high] = [hull(0.42, 0.62, 2.5), hull(1.42, 0.98, 3.1)]
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5
      const mid = (p: V, q: V): V => [p[0] + (q[0] - p[0]) * 0.62, p[1] + (q[1] - p[1]) * 0.62, p[2] + (q[2] - p[2]) * 0.62]
      m.quad(rust, low[i]!, low[j]!, mid(low[j]!, high[j]!), mid(low[i]!, high[i]!))
      m.quad(cream, mid(low[i]!, high[i]!), mid(low[j]!, high[j]!), high[j]!, high[i]!)
      m.beam(gold, high[i]!, high[j]!, 0.1)
      m.tri('#4d3a24', [0, 0.95, 0], [high[i]![0], 0.95, high[i]![2] * 0.9], [high[j]![0], 0.95, high[j]![2] * 0.9])
    }
    for (const x of [-1.9, 1.3]) for (const s of [-1, 1]) m.box(teal, x, 2, s * 0.72, 0.08, 1.3, 0.08)
    for (let i = 0; i < 6; i++) if (i !== 3) m.quad(i % 2 === 0 ? rust : cream, [-2.1 + i * 0.6, 2.62, -0.86], [-1.5 + i * 0.6, 2.62, -0.86], [-1.5 + i * 0.6, 2.68, 0.86], [-2.1 + i * 0.6, 2.68, 0.86])
  },
}

/** `lit`: a machine whose front still glows (a `glow` lamp of the plan beside it). */
export const drawProp = (m: Cut, what: PropName, seed: number, lit = false): void => DRAW[what](m, seed, lit)
