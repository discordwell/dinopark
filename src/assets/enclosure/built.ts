/**
 * home/world-enclosure, 2026-12-22: the enclosure's built pieces (src/contract/world.ts): the glass fronts and the staff
 * side's boards, gates, stores and yards, in the look's own kit. Fronts face +Z; runs lay one bay along +X. The public side
 * is lit white and painted; the staff side is boards, sheet and concrete under amber bulkhead lamps, so which side you
 * stand on is read before any word.
 */
import { arc, Cut, define, gold, ink, instance, lettering, paper, PI, random, red, sea, sides, tile, type V } from '../looks/brochure/kit.ts'

const TIMBER = ['#5c4b39', '#6b5842', '#7a664c', '#4f4132'] as const
const STEEL = '#667b79'
const DARK = '#1d2a2c'
const ZINC = '#8f9d97'
const YELLOW = '#c9952f'

/** Black and yellow, the staff side's own edge. */
function chevrons(m: Cut, x0: number, x1: number, y: number, h: number, z: number, n: number): void {
  const w = (x1 - x0) / n
  for (let i = 0; i < n; i++) m.quad(i % 2 ? '#161b1c' : YELLOW, [x0 + i * w, y, z], [x0 + (i + 1) * w, y, z], [x0 + (i + 1) * w + h * 0.5 > x1 ? x1 : x0 + (i + 1) * w + h * 0.5, y + h, z], [Math.min(x1, x0 + i * w + h * 0.5), y + h, z])
}

/** Upright boards along x from x0 to x1, foot to top, both faces seen. */
function boards(m: Cut, x0: number, x1: number, y0: number, tall: number, z: number, seed: number, broad = 0.25, gone = -1): void {
  const r = random(37 + seed * 41)
  const n = Math.max(1, Math.round((x1 - x0) / broad))
  const w = (x1 - x0) / n
  for (let i = 0; i < n; i++) {
    const drop = r() * 0.09
    if (i === gone) continue
    m.box(TIMBER[Math.floor(r() * 4)]!, x0 + (i + 0.5) * w, (y0 + tall - drop) / 2, z + (r() - 0.5) * 0.02, w - 0.022, tall - drop - y0, 0.05)
  }
}

const board = define('world.board', (press, variant) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  boards(m, -2, 2, 0.1, 2.75, 0.04, variant, 0.25, variant % 3 === 1 ? 6 : -1)
  for (const y of [0.55, 1.5, 2.4]) m.box('#4a3d2f', 0, y, -0.06, 4, 0.12, 0.08)
  for (const x of [-1.9, 0.1]) m.box('#3b3128', x, 1.42, -0.13, 0.16, 2.84, 0.16)
  m.surface = tile.wicket
  m.box('#262a25', 0, 2.79, 0, 4, 0.07, 0.2)
  m.surface = tile.enamel
  if (variant % 3 === 2) {
    // A notice, its corner lifted.
    m.box('#d8cfae', 0.75, 1.62, 0.09, 0.72, 0.5, 0.02)
    m.box(red, 0.75, 1.8, 0.102, 0.72, 0.13, 0.01)
    for (let i = 0; i < 3; i++) m.box('#5a5444', 0.75, 1.66 - i * 0.08, 0.102, 0.56 - i * 0.1, 0.025, 0.01)
  }
  return instance(m.finish(false))
})

/** A plinth, a steel frame and the glare on its panes: the glass itself is what you see through. */
function front(m: Cut, state: 'whole' | 'cracked' | 'out'): void {
  const out = state === 'out'
  m.surface = tile.outcrop
  if (out) {
    for (const [x, w, h] of [[-1.72, 0.56, 0.62], [1.74, 0.52, 0.5]] as const) m.box('#7d776c', x, h / 2, 0, w, h, 0.5)
    m.at([-0.7, 0.1, 0.9], 0.5, () => m.box('#8f877b', 0, 0, 0, 0.5, 0.24, 0.36))
    m.at([0.9, 0.09, -0.7], 1.1, () => m.box('#6f6d6c', 0, 0, 0, 0.42, 0.2, 0.3))
  } else {
    m.box('#7d776c', 0, 0.4, 0, 4, 0.8, 0.46)
    m.box('#b3a68e', 0, 0.85, 0, 4, 0.12, 0.56)
  }
  m.surface = tile.wicket
  for (const x of [-1.95, 1.95]) m.box('#48605f', x, 1.95, 0, 0.13, 2.2, 0.2)
  if (!out) m.box('#48605f', 0, 1.95, 0, 0.08, 2.2, 0.14)
  if (out) {
    m.beam('#48605f', [-1.95, 3.0, 0], [0.2, 2.72, 0.12], 0.13)
    m.beam('#48605f', [0.2, 2.72, 0.12], [1.95, 3.0, 0], 0.13)
    m.beam('#48605f', [0.05, 2.7, 0.12], [0.42, 1.9, 0.75], 0.08)
  } else m.box('#48605f', 0, 3.02, 0, 4, 0.16, 0.24)
  m.surface = tile.wicket
  const glare = '#24322f'
  if (!out) {
    for (const c of [-0.97, 0.97])
      for (const [x, w] of [[-0.42, 0.14], [-0.14, 0.05]] as const)
        for (const z of [-0.03, 0.03]) m.quad(glare, [c + x, 0.98, z], [c + x + w, 0.98, z], [c + x + w + 0.62, 2.9, z], [c + x + 0.62, 2.9, z])
    // The strip at hand height that keeps guests from walking into it.
    for (let i = 0; i < 9; i++) for (const z of [-0.04, 0.04]) m.panel('#5d6f69', -1.7 + i * 0.425, 1.42, z, 0.17, 0.05)
  } else {
    // What the frame still holds.
    m.surface = tile.wicket
    const shard = (a: V, b: V, c: V): void => { m.tri('#31423f', a, b, c) }
    for (const s of sides) {
      shard([s * 1.88, 0.7, 0], [s * 1.88, 1.9, 0], [s * 1.2, 0.95, 0.03])
      shard([s * 1.88, 2.9, 0], [s * 1.88, 2.1, 0], [s * 1.35, 2.72, 0.02])
      shard([s * 1.4, 0.62, 0], [s * 1.88, 0.62, 0], [s * 1.5, 1.35, 0])
    }
    shard([-1, 2.84, 0.05], [-0.3, 2.76, 0.08], [-0.75, 2.2, 0.05])
  }
  if (state === 'cracked') {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 2 * PI
      const p = (r: number, t: number): V => [0.98 + Math.cos(a + t) * r, 1.7 + Math.sin(a + t) * r, 0.045]
      m.tri('#8fa8a2', p(0.08, 0), p(0.42 + (i % 3) * 0.2, 0.05), p(0.3, 0.16))
    }
  }
}
const glass = define('world.glass', (press, variant) => {
  const m = new Cut(press)
  front(m, variant === 2 ? 'out' : variant === 1 ? 'cracked' : 'whole')
  return instance(m.finish(false))
})

/** The keepers' slip: posts a person walks between. */
const slip = define('world.slip', (press) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  m.box('#7f857e', 0, 0.03, 0, 3, 0.06, 0.8)
  m.surface = tile.wicket
  for (const x of [-1.43, -0.86, -0.29, 0.29, 0.86, 1.43]) {
    m.post('#8d9a94', x, 1.35, 0, 0.09, 2.7, 0.09, 6)
    for (const y of [0.9, 1.5]) m.post(YELLOW, x, y, 0, 0.1, 0.2, 0.1, 6)
  }
  m.box('#5c6b69', 0, 2.72, 0, 3, 0.12, 0.18)
  return instance(m.finish(false))
})

const bridge = define('world.bridge', (press) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  m.box('#3f4b4b', 0, 0.58, 0, 4, 0.92, 0.07)
  for (const x of [-1.95, 0, 1.95]) m.box('#2b3435', x, 0.6, 0, 0.12, 1.2, 0.16)
  m.surface = tile.rail
  m.box('#a9874a', 0, 1.16, 0, 4, 0.1, 0.2)
  return instance(m.finish(false))
})

const deck = define('world.bridge.deck', (press) => {
  const m = new Cut(press)
  m.surface = tile.deck
  const r = random(19)
  const n = 16
  for (let k = 0; k < n; k++) m.box(['#6d5a43', '#7d694e', '#8a7658', '#5e4e3b'][Math.floor(r() * 4)]!, -2 + ((k + 0.5) * 4) / n, 0.0, 0, 4 / n - 0.03, 0.12, 5.9)
  return instance(m.finish(false))
})

const skip = define('world.skip', (press) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  const [w, d, h] = [1.9, 0.95, 1.36]
  const at = (x: number, y: number, z: number): V => { const k = 0.8 + 0.2 * (y / h); return [x * w * k, y + 0.1, z * d * (0.9 + 0.1 * (y / h))] }
  const col = '#7c5a24'
  m.quad(col, at(-1, 0, 1), at(1, 0, 1), at(1, h, 1), at(-1, h, 1))
  m.quad(col, at(1, 0, -1), at(-1, 0, -1), at(-1, h, -1), at(1, h, -1))
  m.quad('#6b4c1e', at(1, 0, 1), at(1, 0, -1), at(1, h, -1), at(1, h, 1))
  m.quad('#6b4c1e', at(-1, 0, -1), at(-1, 0, 1), at(-1, h, 1), at(-1, h, -1))
  for (const x of [-0.66, 0, 0.66]) for (const s of sides) m.beam('#8f6c2f', at(x, 0.02, s * 1.04), at(x, h, s * 1.04), 0.1, 0.06)
  for (const s of sides) { m.box('#a07a38', 0, h + 0.1, s * d, 2 * w + 0.06, 0.12, 0.12); m.box('#a07a38', s * w, h + 0.1, 0, 0.12, 0.12, 2 * d) }
  for (const s of sides) m.at([0, 0.62, s * 0.99], s > 0 ? 0 : PI, () => chevrons(m, -0.9, 0.9, 0, 0.26, 0.05, 8))
  // Straw and cuttings over its rim.
  const r = random(61)
  for (let i = 0; i < 16; i++) {
    const [x, z] = [(r() - 0.5) * 3.1, (r() - 0.5) * 1.3]
    m.tri(i % 3 ? '#8a7440' : '#3d5a34', [x - 0.42, h - 0.02, z], [x + 0.42, h + 0.02, z + 0.2], [x + (r() - 0.5) * 0.4, h + 0.18 + r() * 0.26, z - 0.1])
  }
  return instance(m.finish(false))
})

const pallets = define('world.pallets', (press, variant) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  const pallet = (y: number, turn: number): void => m.at([0, y, 0], turn, () => {
    for (const x of [-0.6, 0, 0.6]) m.box('#5a4833', x, 0.05, 0, 0.12, 0.1, 1.3)
    for (let i = 0; i < 5; i++) m.box(TIMBER[(i + 1) % 4]!, 0, 0.12, -0.56 + i * 0.28, 1.4, 0.035, 0.2)
  })
  if (variant % 2 === 0) {
    pallet(0, 0)
    const sack = ['#a08c64', '#8d7a55', '#b19c72'] as const
    for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) {
      const across = j % 2 === 1
      m.at([across ? 0 : -0.33 + i * 0.66, 0.27 + j * 0.24, across ? -0.33 + i * 0.66 : 0], (across ? PI / 2 : 0) + (i - 0.5) * 0.08, () => m.lathe(sack[(i + j) % 3]!, [[-0.12, 0.2, 0.52], [0, 0.32, 0.64], [0.12, 0.2, 0.52]], 8))
    }
  } else {
    for (let j = 0; j < 9; j++) pallet(j * 0.155, (j % 3 - 1) * 0.06)
    m.box('#6b5842', 0.1, 1.55, 0.05, 0.7, 0.28, 0.5)
  }
  return instance(m.finish(false))
})

/** The pens' straw, stacked over a person's head, one bale fallen. */
const bales = define('world.bales', (press) => {
  const m = new Cut(press)
  const r = random(149)
  const straw = ['#8f7a3f', '#a18a49', '#7f6b37', '#96803f'] as const
  for (let y = 0; y < 5; y++) {
    const across = y % 2 === 1
    const [nx, nz] = across ? [4, 2] : [3, 3]
    const [w, d] = [4 / nx, 2.4 / nz]
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (y === 4 && (i === 0 || (j === 0 && i === nx - 1))) continue
      m.surface = tile.enamel
      m.at([-2 + (i + 0.5) * w + (r() - 0.5) * 0.06, 0.26 + y * 0.52, -1.2 + (j + 0.5) * d + (r() - 0.5) * 0.06], (r() - 0.5) * 0.05, () => {
        m.box(straw[Math.floor(r() * 4)]!, 0, 0, 0, w - 0.04, 0.5, d - 0.04)
        for (const s of sides) m.box('#5b4a28', s * w * 0.22, 0, 0, 0.03, 0.515, d - 0.02)
      })
    }
  }
  m.surface = tile.enamel
  m.at([2.75, 0.24, 0.7], 0.5, () => { m.box('#a18a49', 0, 0, 0, 1.2, 0.48, 0.7); for (const s of sides) m.box('#5b4a28', s * 0.28, 0, 0, 0.03, 0.495, 0.72) })
  return instance(m.finish(false))
})

/** The hunters' feed: split carcasses on hooks, a hand off the ground. */
const meat = define('world.meat', (press) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  const r = random(211)
  for (const s of sides) { m.box('#3a4442', s * 2.75, 1.38, 0, 0.14, 2.76, 0.14); m.beam('#3a4442', [s * 2.75, 0.06, -0.5], [s * 2.75, 0.06, 0.5], 0.1); m.beam('#3a4442', [s * 2.75, 1.9, 0], [s * 2.15, 2.68, 0], 0.08) }
  m.surface = tile.wicket
  m.box('#2a3331', 0, 2.72, 0, 5.6, 0.12, 0.12)
  m.surface = tile.enamel
  const flesh = ['#5a1f1b', '#6e2a22', '#481815'] as const
  const fat = ['#a08468', '#8d735b'] as const
  for (let k = 0; k < 5; k++) {
    if (k === 3) { m.beam('#8f9d97', [0.95, 2.68, 0], [1.0, 2.2, 0.04], 0.04); continue }
    m.at([-1.95 + k * 0.97, 0, (r() - 0.5) * 0.1], (r() - 0.5) * 0.9, () => {
      m.beam('#8f9d97', [0, 2.7, 0], [0, 2.42, 0], 0.04)
      // A haunch, the open ribs, a shoulder: narrow, wide, narrow.
      const rows = [[2.44, 0.09, 0.08], [2.1, 0.24, 0.17], [1.7, 0.2, 0.14], [1.3, 0.3, 0.17], [0.85, 0.29, 0.15], [0.5, 0.17, 0.12], [0.36, 0.07, 0.06]] as const
      m.lathe((i, j) => (i > 2 && i < 5 ? fat[j % 2]! : flesh[(i + j) % 3]!), rows.map(([y, x, z]) => [y, x, z] as [number, number, number]), 8)
      for (let i = 0; i < 5; i++) m.box('#b39a7c', 0, 0.78 + i * 0.13, 0.165, 0.4 - Math.abs(i - 2) * 0.05, 0.035, 0.03)
    })
  }
  return instance(m.finish(false))
})

const cart = define('world.cart', (press) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  m.box('#35524c', 0, 0.62, 0, 1.5, 0.34, 3.3)
  m.box('#3f625a', 0, 0.92, 1.25, 1.42, 0.5, 0.7)
  m.box('#2a4640', 0, 1.02, -0.85, 1.5, 0.3, 1.6)
  m.box('#1a2426', 0, 0.98, 0.35, 1.2, 0.32, 0.6)
  m.box('#1a2426', 0, 1.35, 0.1, 1.2, 0.5, 0.12)
  for (const [x, z] of [[-0.68, 1.5], [0.68, 1.5], [-0.68, 0.02], [0.68, 0.02]] as const) m.box('#1f2b2c', x, 1.62, z, 0.06, 1.1, 0.06)
  m.box('#4d7268', 0, 2.18, 0.75, 1.56, 0.07, 1.7)
  for (const [x, z] of [[-0.72, 1.1], [0.72, 1.1], [-0.72, -1.05], [0.72, -1.05]] as const) m.at([x, 0.34, z], 0, () => m.at([0, 0, 0], 0, () => m.post('#12191a', 0, 0, 0, 0.34, 0.24, 0.34, 9), 1, PI / 2))
  // A bale and a bucket on its bed.
  m.box('#9a8143', -0.12, 1.4, -0.95, 0.95, 0.5, 0.6)
  m.post('#7f8d88', 0.5, 1.33, -0.35, 0.16, 0.34, 0.2, 7)
  m.surface = tile.leaflet
  for (const s of sides) m.panel('#c9c39c', s * 0.52, 0.94, 1.61, 0.22, 0.16)
  return instance(m.finish(false))
})

const tank = define('world.tank', (press) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  m.box('#7f857e', 0, 0.1, 0, 3, 0.2, 3)
  m.lathe((_, j) => (j % 2 ? '#53645a' : '#46574e'), [[0.2, 1.3, 1.3], [0.9, 1.3, 1.3], [0.98, 1.36, 1.36], [1.7, 1.3, 1.3], [1.78, 1.36, 1.36], [2.5, 1.3, 1.3], [3.05, 0.8, 0.8], [3.2, 0.3, 0.3]], 12)
  m.post(STEEL, 1.36, 1.3, 0.5, 0.06, 2.4, 0.06, 6)
  m.box(red, 1.44, 0.75, 0.5, 0.2, 0.2, 0.2)
  return instance(m.finish(false))
})

/** A stall a person can stand in: counter to the front, a door in its back at one end, its shutter half down. */
const stall = define('world.stall', (press, variant) => {
  const m = new Cut(press)
  const [w, d] = [2.4, 1.7]
  const [a, b] = variant % 2 ? [red, '#d9caa0'] : ['#2f6f6a', '#d9caa0']
  m.surface = tile.enamel
  m.box('#4b4a42', 0, 0.02, 0, 2 * w, 0.04, 2 * d)
  for (const s of sides) m.at([s * w, 0, 0], PI / 2, () => boards(m, -d, d, 0, 2.75, 0, 3 + s, 0.34))
  // The back, with its doorway left at local +x.
  boards(m, -w, w - 1.65, 0, 2.75, -d, 8, 0.34)
  m.box(TIMBER[3], w - 0.17, 1.37, -d, 0.35, 2.75, 0.06)
  m.box(TIMBER[1], w - 1, 2.52, -d, 1.4, 0.46, 0.06)
  // Its counter, painted, a worn top, and what was on it.
  m.box(a, 0, 0.53, d - 0.25, 2 * w, 1.02, 0.4)
  for (let i = 0; i < 6; i++) if (i % 2) m.box(b, -w + (i + 0.5) * (2 * w / 6), 0.53, d - 0.04, (2 * w) / 6, 1.0, 0.02)
  m.box('#b9a77d', 0, 1.09, d - 0.2, 2 * w + 0.1, 0.09, 0.62)
  m.box('#9a9486', -1.5, 1.32, d - 0.32, 0.52, 0.38, 0.36)
  m.post('#c9bfa2', 0.7, 1.24, d - 0.24, 0.07, 0.22, 0.09, 7)
  m.at([1.2, 1.18, d - 0.2], 0.4, () => m.post('#c9bfa2', 0, 0, 0, 0.07, 0.2, 0.09, 7), 1, 1.5)
  m.surface = tile.shutter
  m.box('#7f8c88', 0, 2.38, d - 0.06, 2 * w - 0.2, 0.6, 0.06)
  m.surface = tile.enamel
  // A roof, and its awning out over the public.
  m.box('#2c3433', 0, 2.83, -0.1, 2 * w + 0.3, 0.14, 2 * d + 0.3)
  m.surface = tile.awning
  const n = 8
  for (let i = 0; i < n; i++) {
    const x0 = -w - 0.1 + (i * (2 * w + 0.2)) / n
    const x1 = x0 + (2 * w + 0.2) / n
    const col = i % 2 ? b : a
    m.quad(col, [x0, 2.62, d + 1.35], [x1, 2.62, d + 1.35], [x1, 3.1, d - 0.05], [x0, 3.1, d - 0.05])
    m.tri(col, [x0, 2.62, d + 1.35], [(x0 + x1) / 2, 2.4, d + 1.37], [x1, 2.62, d + 1.35])
  }
  m.surface = tile.enamel
  for (const s of sides) m.box('#3b3128', s * (w - 0.05), 1.32, d + 1.28, 0.09, 2.64, 0.09)
  // Shelves behind.
  for (const y of [1.2, 1.75]) m.box('#5a4833', -0.7, y, -d + 0.22, 2.9, 0.05, 0.34)
  for (let i = 0; i < 6; i++) m.box(['#7c3b2f', '#8a7a4a', '#37575a'][i % 3]!, -1.9 + i * 0.46, 1.34, -d + 0.22, 0.24, 0.24, 0.22)
  return instance(m.finish(false))
})

/** The bulb somebody left on in a stall or a shed: its own small piece, so the light is where the bulb is seen. */
const bulb = define('world.lamp.bulb', (press) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  m.box('#1d2422', 0, 2.62, 0, 0.03, 0.3, 0.03)
  m.surface = tile.lit
  m.post('#ffd68a', 0, 2.4, 0, 0.07, 0.16, 0.05, 6)
  return instance(m.finish(false))
}, () => [[0, 2.36, 0, 3.4, 'walk', 'sodium']])

/** A garden's arch: three pairs of ribs, taller than a hedge, met in at the top. */
const ribs = define('world.ribs', (press) => {
  const m = new Cut(press)
  const bone = ['#4a4a40', '#53523f', '#434439'] as const
  for (const [k, z] of [-1.7, 0, 1.7].entries())
    for (const s of sides) {
      const p = (t: number): V => [s * (3.9 * Math.cos(t * 1.32) ** 0.8), 0.1 + 5.3 * Math.sin(t * 1.57) - k * 0.18, z + 0.5 * t]
      for (let j = 0; j < 7; j++) {
        m.surface = tile.wicket
        const w = 0.34 - j * 0.033
        m.beam(bone[(j + k) % 3]!, p(j / 7), p((j + 1.05) / 7), w, w * 0.7)
      }
      m.surface = tile.outcrop
      m.box('#7d776c', s * 3.9, 0.22, z, 0.8, 0.44, 0.8)
    }
  return instance(m.finish(false))
})

/** A shade sail over a viewing place, three posts and a cloth. */
const sail = define('world.sail', (press, variant) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  const posts: V[] = [[-2.9, 3.9, -2.6], [2.9, 3.1, -2.8], [2.7, 4.2, 2.7], [-2.8, 3.0, 2.6]]
  for (const [x, y, z] of posts) m.beam('#2b3534', [x * 1.05, 0, z * 1.05], [x, y, z], 0.13)
  const c: V = [0, 3.1, 0]
  const cloth = variant % 2 ? ['#6f3a2c', '#5e3024'] : ['#2d5a55', '#244a47']
  m.surface = tile.awning
  posts.forEach((p, i) => { const q = posts[(i + 1) % 4]!; const edge: V = [(p[0] + q[0]) * 0.42, (p[1] + q[1]) / 2 - 0.25, (p[2] + q[2]) * 0.42]; m.tri(cloth[i % 2]!, c, p, edge); m.tri(cloth[(i + 1) % 2]!, c, edge, q) })
  return instance(m.finish(false))
})

const shed = define('world.shed', (press) => {
  const m = new Cut(press)
  const [w, d, h] = [2.6, 1.9, 2.9]
  const half = 0.65
  // Corrugated sheet: ribs a hand apart.
  const sheet = (x0: number, x1: number, y0: number, y1: number): void => {
    const n = Math.max(1, Math.round((x1 - x0) / 0.28))
    const s = (x1 - x0) / n
    for (let i = 0; i < n; i++) {
      const x = x0 + i * s
      m.quad(i % 5 === 3 ? '#4c4f45' : '#566158', [x, y0, 0.05], [x + s * 0.5, y0, -0.03], [x + s * 0.5, y1, -0.03], [x, y1, 0.05])
      m.quad('#3f4a45', [x + s * 0.5, y0, -0.03], [x + s, y0, 0.05], [x + s, y1, 0.05], [x + s * 0.5, y1, -0.03])
    }
  }
  m.surface = tile.enamel
  m.box('#6b706a', 0, 0.02, 0, 2 * w, 0.04, 2 * d)
  for (const s of sides) {
    m.at([s * w, 0, 0], PI / 2, () => sheet(-d, d, 0, h))
    m.at([0, 0, s * d], 0, () => { sheet(-w, -half, 0, h); sheet(half, w, 0, h); sheet(-half, half, 2.2, h) })
    for (const x of [-half, half]) m.box('#2f3836', x, 1.1, s * d, 0.1, 2.2, 0.16)
  }
  // Its roof, falling to the back.
  m.quad('#39423f', [-w - 0.3, h + 0.42, d + 0.45], [w + 0.3, h + 0.42, d + 0.45], [w + 0.3, h, -d - 0.3], [-w - 0.3, h, -d - 0.3])
  m.quad('#2b3331', [-w - 0.3, h + 0.34, d + 0.45], [-w - 0.3, h - 0.08, -d - 0.3], [w + 0.3, h - 0.08, -d - 0.3], [w + 0.3, h + 0.34, d + 0.45])
  for (const s of sides) m.box('#2b3331', s * (w + 0.3), h + 0.2, 0.08, 0.06, 0.36, 2 * d + 0.75)
  // Bins of feed along its walls, a rail of hooks.
  for (const s of sides) for (let i = 0; i < 2; i++) { m.box('#5a4833', s * (w - 0.5), 0.45, -0.95 + i * 1.7, 0.8, 0.9, 0.95); m.box('#8a7440', s * (w - 0.5), 0.92, -0.95 + i * 1.7, 0.66, 0.08, 0.8) }
  m.box(STEEL, 0, 2.45, 0, 2 * w, 0.06, 0.06)
  for (const x of [-1.6, -1.2, 1.3]) m.box('#3a302a', x, 2.0, 0, 0.12, 0.8, 0.1)
  m.box(paper, w - 0.62 - 1.2, 1.7, d + 0.08, 0.5, 0.34, 0.02)
  lettering(m, 'FEED', w - 0.62 - 1.2, 1.7, d + 0.1, 0.46, 0.24, ink, 0.035)
  return instance(m.finish(false))
})

/** Zoo control over its room: a low concrete house, its steel doors shut and never opened, the mast through its roof. */
const control = define('world.control', (press) => {
  const m = new Cut(press)
  const [w, d, h] = [5.5, 3.4, 3.1]
  m.surface = tile.cladding
  m.box('#7a8079', 0, h / 2, 0, 2 * w, h, 2 * d)
  m.surface = tile.enamel
  m.box('#545b57', 0, h + 0.16, 0, 2 * w + 0.7, 0.34, 2 * d + 0.7)
  m.box('#3e4643', 0, 0.22, 0, 2 * w + 0.16, 0.44, 2 * d + 0.16)
  for (const s of sides) for (const x of [-4.6, 4.6]) m.box('#69706a', x, h / 2, s * (d + 0.12), 0.7, h, 0.3)
  // The doors, their bar and wheel; and the plate over them.
  m.box('#262f30', 0, 1.3, d + 0.03, 2.9, 2.6, 0.1)
  m.surface = tile.armour
  for (const s of sides) m.box('#55676a', s * 0.67, 1.25, d + 0.1, 1.28, 2.36, 0.1)
  m.box('#8b6a2c', 0, 1.25, d + 0.2, 2.5, 0.16, 0.1)
  m.lathe('#b28a3c', [[-0.03, 0.34, 0.34], [0.03, 0.34, 0.34]], 10, false)
  m.surface = tile.enamel
  m.box('#1c2627', 0, 2.86, d + 0.06, 3.9, 0.42, 0.1)
  m.surface = tile.interlock
  lettering(m, 'ZOO CONTROL', 0, 2.86, d + 0.13, 3.6, 0.4, '#d8cda4', 0.055)
  m.surface = tile.enamel
  // Grilles, a cable tray, the ladder to the roof.
  for (const x of [-3.2, 3.2]) { m.box(DARK, x, 2.1, d + 0.04, 1.3, 0.6, 0.08); for (let i = 0; i < 4; i++) m.box(STEEL, x, 1.9 + i * 0.14, d + 0.1, 1.3, 0.04, 0.05) }
  for (const s of sides) m.at([-2.6, 0, -d - 0.12], 0, () => m.box(ZINC, s * 0.25, 1.75, 0, 0.05, 3.5, 0.05))
  for (let i = 0; i < 9; i++) m.box(ZINC, -2.6, 0.4 + i * 0.36, -d - 0.12, 0.5, 0.04, 0.05)
  m.box('#55605c', 2.6, h + 0.75, 0.6, 1.6, 0.9, 1.2)
  for (let i = 0; i < 4; i++) m.box(DARK, 2.6, h + 0.5 + i * 0.18, 1.22, 1.3, 0.06, 0.04)
  return instance(m.finish(false))
})

/** The play egg: a cracked shell a child, or a person with something after them, sits in. */
const egg = define('world.egg', (press) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  const n = 14
  const rows = [[0, 1.28], [0.5, 1.56], [1.2, 1.64], [2, 1.46], [2.7, 1.04], [3.15, 0.5], [3.3, 0.12]] as const
  const shell = ['#cbbd98', '#d9cca8', '#c0b088'] as const
  const pt = (j: number, i: number, out: number): V => { const [s, c] = arc(i, n); const [y, r] = rows[j]!; return [s * r * out, y, c * r * out] }
  // Open toward +Z from the knee to the crown, its edge broken.
  const gone = (j: number, i: number): boolean => { const k = Math.min(i, n - 1 - i); return j < 4 && (j === 3 ? k < 1 : k < 2) && !(j === 0 && k === 1) }
  for (let j = 0; j + 1 < rows.length; j++)
    for (let i = 0; i < n; i++) {
      if (gone(j, i)) continue
      const spot = (i * 7 + j * 5) % 6 === 0
      m.quad(spot ? '#6f7f63' : shell[(i + j) % 3]!, pt(j, i, 1), pt(j, i + 1, 1), pt(j + 1, i + 1, 1), pt(j + 1, i, 1))
      m.quad('#8f8261', pt(j, i + 1, 0.93), pt(j, i, 0.93), pt(j + 1, i, 0.93), pt(j + 1, i + 1, 0.93))
      if (gone(j, (i + 1) % n)) m.quad('#efe6c8', pt(j, i + 1, 1), pt(j, i + 1, 0.93), pt(j + 1, i + 1, 0.93), pt(j + 1, i + 1, 1))
      if (gone(j, (i + n - 1) % n)) m.quad('#efe6c8', pt(j, i, 0.93), pt(j, i, 1), pt(j + 1, i, 1), pt(j + 1, i, 0.93))
    }
  m.at([0.7, 0.04, 2.5], 0.5, () => { m.tri('#d9cca8', [-0.4, 0, 0], [0.45, 0, 0.2], [0.1, 0.3, -0.3]); m.tri('#8f8261', [-0.4, 0, 0], [0.1, 0.3, -0.3], [-0.2, 0, -0.5]) })
  m.disc('#6a563e', 0, 0.03, 0, 1.9, 1.9, 12)
  return instance(m.finish(false))
})

/** Six metres between posts, a beam over: shut (0), or its leaf rolled half back (1). */
const staffGate = define('world.gate.staff', (press, variant) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  for (const s of sides) { m.box('#4d5a58', s * 3, 1.75, 0, 0.3, 3.5, 0.34); m.at([s * 3, 0.5, 0.18], 0, () => chevrons(m, -0.15, 0.15, 0, 0.9, 0.01, 2)) }
  m.box('#3a4644', 0, 3.42, 0, 6.4, 0.34, 0.3)
  m.box('#20292a', 0, 3.42, 0.17, 2.5, 0.44, 0.06)
  m.box('#20292a', 0, 3.42, -0.17, 2.5, 0.44, 0.06)
  m.surface = tile.interlock
  lettering(m, 'STAFF', 0, 3.42, 0.21, 2.1, 0.44, '#d8a94a', 0.075)
  m.at([0, 3.42, -0.21], PI, () => lettering(m, 'STAFF', 0, 0, 0, 2.1, 0.44, '#d8a94a', 0.075))
  m.surface = tile.enamel
  const leaf = (x0: number, x1: number): void => {
    const n = Math.round((x1 - x0) / 0.3)
    const w = (x1 - x0) / n
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * w
      m.box(i % 2 ? '#4a5b56' : '#526560', x, 1.55, i % 2 ? 0.03 : -0.02, w, 2.7, 0.06)
    }
    for (const y of [0.24, 1.5, 2.86]) m.box('#2c3735', (x0 + x1) / 2, y, 0, x1 - x0, 0.12, 0.16)
    for (const z of [0.09, -0.09]) m.at([0, 0, z], z > 0 ? 0 : PI, () => chevrons(m, z > 0 ? x0 : -x1, z > 0 ? x1 : -x0, 0.98, 0.22, 0, 2 * n))
  }
  if (variant % 2 === 0) { leaf(-2.85, -0.03); leaf(0.03, 2.85); m.box(gold, 0, 1.3, 0.14, 0.36, 0.3, 0.1) }
  else leaf(-2.85, 0)
  m.box('#2c3735', 0, 0.02, 0, 6, 0.05, 0.14)
  return instance(m.finish(false))
})

/** Four metres of the boards with the feed chute's mouth at their foot, its flap in strips. */
const chute = define('world.chute', (press) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  const h = 0.65
  boards(m, -2, -h - 0.12, 0.1, 2.75, 0, 4)
  boards(m, h + 0.12, 2, 0.1, 2.75, 0, 5)
  boards(m, -h - 0.12, h + 0.12, 1.32, 2.75, -0.02, 6)
  m.box('#3b3128', 0, 2.79, 0, 4, 0.07, 0.2)
  m.surface = tile.armour
  for (const s of sides) m.box('#5b6e6c', s * (h + 0.07), 0.62, 0, 0.15, 1.24, 0.6)
  m.box('#5b6e6c', 0, 1.27, 0, 2 * h + 0.3, 0.16, 0.6)
  m.surface = tile.enamel
  m.box('#7a817c', 0, 0.03, 0, 2 * h, 0.06, 1.5)
  for (let i = 0; i < 5; i++) for (const z of [-0.2, 0.2]) m.at([-0.52 + i * 0.26, 1.18, z], 0, () => m.panel('#171d1e', 0, -0.36 + (i % 2) * 0.05, 0, 0.23, 0.72), 1, (i - 2) * 0.04)
  for (const z of [0.07, -0.07]) m.at([0, 1.62, z], z > 0 ? 0 : PI, () => { m.panel('#d2c69c', 0, 0.12, 0, 1.5, 0.62); lettering(m, 'FEED', 0, 0.12, 0.012, 1.36, 0.56, ink, 0.085) })
  return instance(m.finish(false))
})

/** A shade sail's worth of nothing: the wall lamps and the posts. */
const yardLamp = define('world.lamp.yard', (press) => {
  const m = new Cut(press)
  m.surface = tile.lantern
  m.post('#26302f', 0, 2.05, 0, 0.12, 4.1, 0.08, 7)
  m.surface = tile.enamel
  m.post('#26302f', 0, 0.2, 0, 0.24, 0.4, 0.18, 7)
  m.box('#26302f', 0, 4.12, 0.34, 0.09, 0.09, 0.8)
  m.lathe('#33403d', [[4.0, 0.44, 0.44, 0, 0.62], [4.16, 0.2, 0.2, 0, 0.62], [4.26, 0.07, 0.07, 0, 0.62]], 8)
  m.surface = tile.lit
  m.post(paper, 0, 3.96, 0.62, 0.19, 0.12, 0.24, 8)
  return instance(m.finish(false))
}, () => [[0, 3.86, 0.62, 8, 'walk']])

const wallLamp = define('world.lamp.wall', (press) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  m.box('#26302f', 0, 3.05, 0.12, 0.5, 0.34, 0.2)
  m.beam('#26302f', [0, 3.18, 0.1], [0, 3.22, 0.5], 0.07)
  m.quad('#33403d', [-0.34, 3.12, 0.72], [0.34, 3.12, 0.72], [0.3, 3.3, 0.16], [-0.3, 3.3, 0.16])
  m.surface = tile.lit
  m.box('#ffd68a', 0, 3.02, 0.34, 0.34, 0.16, 0.24)
  return instance(m.finish(false))
}, () => [[0, 2.9, 0.55, 5, 'walk', 'sodium']])

/** A souvenir barrow left where the crowd ran. */
const counter = define('world.barrow', (press, variant) => {
  const m = new Cut(press)
  m.surface = tile.enamel
  const col = variant % 2 ? '#7c3b2f' : '#2f5f6a'
  m.box(col, 0, 0.66, 0, 3.2, 0.56, 0.86)
  for (let i = 0; i < 7; i += 2) m.box('#cdbd8f', -1.6 + (i + 0.5) * (3.2 / 7), 0.66, 0, 3.2 / 7, 0.57, 0.87)
  m.box('#a08c64', 0, 0.98, 0, 3.4, 0.08, 1)
  for (const s of sides) m.at([0.9, 0.36, s * 0.5], 0, () => { for (let i = 0; i < 10; i++) { const [a, b] = arc(i, 10); const [c, d] = arc(i + 1, 10); m.beam('#2b3331', [a * 0.36, b * 0.36, 0], [c * 0.36, d * 0.36, 0], 0.06) } m.beam('#2b3331', [-0.34, 0, 0], [0.34, 0, 0], 0.05); m.beam('#2b3331', [0, -0.34, 0], [0, 0.34, 0], 0.05) })
  m.box('#3b3128', -1.2, 0.2, 0, 0.1, 0.4, 0.8)
  // Its wares: plush necks and tails in a row.
  for (let i = 0; i < 6; i++) {
    const x = -1.35 + i * 0.52
    const c = ['#4f8a62', '#a8743a', '#7b5a86'][i % 3]!
    m.lathe(c, [[1.02, 0.13, 0.13, x], [1.2, 0.16, 0.16, x], [1.36, 0.08, 0.08, x + 0.05], [1.5, 0.09, 0.13, x + 0.05, 0.06]], 6)
  }
  m.beam('#3b3128', [-1.55, 0.8, 0], [-2.0, 0.95, 0], 0.07)
  return instance(m.finish(false))
})

export const built = [bulb, ribs, sail, bales, meat, board, glass, slip, bridge, deck, skip, pallets, cart, tank, stall, shed, control, egg, staffGate, chute, yardLamp, wallLamp, counter]
