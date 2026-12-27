/** The garden drawn: sturdy shapes with their light on top, since they are looked at from above and mostly small. */
import { arc, type Cut, gold, green, ink as dark, lime, paper, PI, random, sea, tau, tile, type V } from '../ink.ts'
import { broadleaf, clump, cup, shrub, spray } from '../foliage.ts'
import { lampLight, type GardenHand, type Joins } from './seam.ts'

const LEAF = ['#0f5b47', '#1c7f4c', '#4aa643', '#93cf3f'] as const
const WOOD = '#a4562f', WOOD_LIGHT = '#cf7c3e', STONE = '#e6d8b8', STONE_DARK = '#b7a68a', WATER = '#2ec4c7', FOAM = '#d8fbf4'

/** One arm of something that runs: a bar along x or z from one end to the other, by its profile (half width, height). */
function bar(m: Cut, alongX: boolean, from: number, to: number, profile: readonly (readonly [number, number])[], cols: readonly string[]): void {
  const p = (at: number, side: number, up: number): V => (alongX ? [at, up, side] : [side, up, at])
  for (const s of [-1, 1]) {
    for (let i = 1; i < profile.length; i++) {
      const [w0, h0] = profile[i - 1]!, [w1, h1] = profile[i]!
      const a = p(from, s * w0, h0), b = p(to, s * w0, h0), c = p(to, s * w1, h1), d = p(from, s * w1, h1)
      if ((s > 0) === alongX) m.quad(cols[i - 1]!, a, b, c, d)
      else m.quad(cols[i - 1]!, b, a, d, c)
    }
  }
  const [w, h] = profile[profile.length - 1]!, top = cols[cols.length - 1]!
  if (alongX) m.quad(top, p(from, w, h), p(to, w, h), p(to, -w, h), p(from, -w, h))
  else m.quad(top, p(from, -w, h), p(from, w, h), p(to, w, h), p(to, -w, h))
  // Both ends shut.
  for (const [at, s] of [[from, -1], [to, 1]] as const) {
    for (let i = 1; i < profile.length; i++) {
      const [w0, h0] = profile[i - 1]!, [w1, h1] = profile[i]!
      const a = p(at, w0, h0), b = p(at, -w0, h0), c = p(at, -w1, h1), d = p(at, w1, h1)
      if ((s > 0) === alongX) m.quad(cols[i - 1]!, a, b, c, d)
      else m.quad(cols[i - 1]!, b, a, d, c)
    }
  }
}
const arms = (j: Joins, half: number): { alongX: boolean; from: number; to: number }[] => {
  const out: { alongX: boolean; from: number; to: number }[] = []
  if (j.east || j.west) out.push({ alongX: true, from: j.west ? -3 : -half, to: j.east ? 3 : half })
  if (j.north || j.south) out.push({ alongX: false, from: j.north ? -3 : -half, to: j.south ? 3 : half })
  return out
}

function flower(m: Cut, x: number, y: number, z: number, r: number, col: string): void {
  m.disc(col, x, y, z, r, r, 5)
  m.disc(col === gold ? '#fff5d5' : gold, x, y + 0.02, z, r * 0.42, r * 0.42, 5)
}

export const garden: GardenHand = {
  leaves: ['#0f5b47', '#1f8a4d', '#63b63e', '#b0de45'],
  hedge(m, joins, col) {
    const roll = random(7), plain = col === '#fff5d5'
    // By night he creeps along it with his face in it: leaves, as the land's own hedges have (at a metre off it was painted board).
    const leaves = m.night ? tile.leafage : tile.enamel
    for (const { alongX, from, to } of arms(joins, 1.2)) {
      m.surface = leaves
      bar(m, alongX, from, to, [[1.05, 0], [1.2, 0.5], [1.2, 2.25], [0.82, 2.8]], [LEAF[0], LEAF[1], LEAF[2], LEAF[3]])
      // Tufts on the faces and the top, so that it is leaves and not a wall.
      for (let k = 0; k < (to - from) * 4; k++) {
        const at = from + 0.2 + roll() * (to - from - 0.4), s = roll() < 0.5 ? -1 : 1, y = 0.5 + roll() * 1.6, d = 0.26 + roll() * 0.18
        const p = (u: number, v: number, out: number): V => (alongX ? [at + u, y + v, s * (1.2 + out)] : [s * (1.2 + out), y + v, at + u])
        const c = roll() < 0.5 ? LEAF[2] : roll() < 0.5 ? LEAF[0] : LEAF[3]
        m.surface = leaves
        // Not by night: its leaves are printed on it then, and these stood out of it before his face (far-7, 499 to 594: "a pale leaf-less triangle sticking out"; the land's own had them off for the same).
        if (!m.night && (s > 0) === alongX) m.tri(c, p(-d, -d * 0.6, 0.02), p(d, -d * 0.6, 0.02), p(0, d, 0.12))
        else if (!m.night) m.tri(c, p(d, -d * 0.6, 0.02), p(-d, -d * 0.6, 0.02), p(0, d, 0.12))
        const tx = from + 0.3 + roll() * (to - from - 0.6), tz = (roll() - 0.5) * 1.3
        const [x, z] = alongX ? [tx, tz] : [tz, tx]
        if (k % 3 !== 0) m.surface = tile.enamel
        if (k % 3 === 0) m.lathe(roll() < 0.5 ? '#7cc142' : '#b3dc4e', [[2.76, 0.42, 0.42, x, z], [2.98, 0.2, 0.2, x, z]], 5)
        else if (!plain || k % 3 === 1) flower(m, x, 2.88, z, plain ? 0.26 : 0.33, plain ? '#fff5d5' : col)
        m.surface = leaves
        // On its faces too, where it wears a colour.
        if (!plain && !m.night && k % 2) { const f = p(0, 0.35, 0.16), g = 0.3; if ((s > 0) === alongX) m.tri(col, [f[0] - (alongX ? g : 0), f[1], f[2] - (alongX ? 0 : g)], [f[0] + (alongX ? g : 0), f[1], f[2] + (alongX ? 0 : g)], [f[0], f[1] + g * 1.5, f[2]]); else m.tri(col, [f[0] + (alongX ? g : 0), f[1], f[2] + (alongX ? 0 : g)], [f[0] - (alongX ? g : 0), f[1], f[2] - (alongX ? 0 : g)], [f[0], f[1] + g * 1.5, f[2]]) }
      }
    }
    m.surface = tile.enamel
    m.shadowShape((c) => { for (const { alongX, from, to } of arms(joins, 1.2)) c.box(dark, alongX ? (from + to) / 2 : 0, 1.4, alongX ? 0 : (from + to) / 2, alongX ? to - from : 2.4, 2.8, alongX ? 2.4 : to - from) })
  },
  wall(m, joins, look, col) {
    const trim = col === gold ? sea : gold
    for (const { alongX, from, to } of arms(joins, 0.4)) {
      bar(m, alongX, from, to, [[0.36, 0], [0.36, 0.55]], [sea, sea])
      bar(m, alongX, from, to, [[0.28, 0.55], [0.28, 4.2]], [col, col])
      bar(m, alongX, from, to, [[0.46, 4.2], [0.46, 4.42], [0.12, 4.62]], [trim, trim, trim])
      for (const s of [-1, 1]) {
        const z = s * 0.3, p = (u: number, v: number, out = 0): V => (alongX ? [u, v, z + s * out] : [z + s * out, v, u])
        const tri = (c: string, a: V, b: V, d: V): void => { if ((s > 0) === alongX) m.tri(c, a, b, d); else m.tri(c, b, a, d) }
        const span = to - from
        if (look === 1) {
          // Hills, and leaves before them.
          tri('#2f9e6b', p(from, 0.6, 0.01), p(to, 0.6, 0.01), p(from + span * 0.3, 2.9, 0.01))
          tri('#148363', p(from + span * 0.2, 0.6, 0.02), p(to, 0.6, 0.02), p(to - span * 0.2, 2.3, 0.02))
          for (let i = 0; i < 5; i++) { const u = from + ((i + 0.5) * span) / 5; tri(i % 2 ? '#93cf3f' : '#0f5b47', p(u - 0.55, 0.6, 0.03), p(u + 0.35, 0.6, 0.03), p(u + (i % 2 ? 0.5 : -0.4), 2 + (i % 3) * 0.35, 0.03)) }
        } else if (look === 2) {
          // A long back with plates walks along it.
          const mid = (from + to) / 2
          tri(sea, p(from, 1.2, 0.01), p(to, 1.2, 0.01), p(mid, 3, 0.01))
          for (let i = -2; i <= 2; i++) tri(trim, p(mid + i * 0.55 - 0.3, 2.9 - Math.abs(i) * 0.5, 0.02), p(mid + i * 0.55 + 0.3, 2.9 - Math.abs(i) * 0.5, 0.02), p(mid + i * 0.55, 3.75 - Math.abs(i) * 0.55, 0.02))
          tri(sea, p(from + 0.5, 0.6, 0.01), p(from + 1.1, 0.6, 0.01), p(from + 0.9, 1.5, 0.01))
          tri(sea, p(to - 1.1, 0.6, 0.01), p(to - 0.5, 0.6, 0.01), p(to - 0.9, 1.5, 0.01))
        } else {
          for (let u = from + 0.5; u < to; u += 1) tri(trim, p(u - 0.28, 3.2, 0.01), p(u + 0.28, 3.2, 0.01), p(u, 3.75, 0.01))
          // Something's tracks go along it at eye height: with the teeth over his head and his nose to the paint, a player at night took it for a
          // building with no door (playtest two-4, 1225 to 1280).
          for (let u = from + 0.7, i = 0; u < to - 0.4; u += 1.15, i++) {
            const v = 1.35 + (i % 2) * 0.42
            for (const d of [-0.24, 0, 0.24]) tri(trim, p(u - 0.1, v + d * 0.35 - 0.055, 0.01), p(u + 0.36 - Math.abs(d) * 0.4, v + d, 0.01), p(u - 0.1, v + d * 0.35 + 0.055, 0.01))
            tri(trim, p(u - 0.3, v, 0.01), p(u - 0.04, v - 0.14, 0.01), p(u - 0.04, v + 0.14, 0.01))
          }
        }
      }
    }
    m.shadowShape((c) => { for (const { alongX, from, to } of arms(joins, 0.4)) c.box(dark, alongX ? (from + to) / 2 : 0, 2.3, alongX ? 0 : (from + to) / 2, alongX ? to - from : 0.8, 4.6, alongX ? 0.8 : to - from) })
  },
  roof(m, joins) {
    const roll = random(23), y = 6.42
    for (const x of [-10.8, 10.8]) for (const z of [-10.8, 10.8]) { m.beam(WOOD, [x, 0, z], [x, 5.7, z], 0.75); m.box(gold, x, 0.4, z, 1.2, 0.8, 1.2) }
    m.box(WOOD, 0, 5.8, 0, 24, 0.5, 24)
    m.box('#3f9d4c', 0, 6.22, 0, 24, 0.4, 24)
    const edge = (on: boolean, x: number, z: number, w: number, d: number): void => { if (!on) { m.box(WOOD_LIGHT, x, 6.1, z, w, 1.1, d); m.box('#ffdd99', x, 6.68, z, w, 0.1, d) } }
    edge(joins.north, 0, -11.75, 24, 0.6); edge(joins.south, 0, 11.75, 24, 0.6); edge(joins.west, -11.75, 0, 0.6, 24); edge(joins.east, 11.75, 0, 0.6, 24)
    // Meadow in broad patches, beds in drifts of one colour, and a few bushes that stand over them.
    for (let i = 0; i < 9; i++) m.disc(['#57b04a', '#7cc447', '#93cf3f'][i % 3]!, ((i % 3) - 1) * 7 + (roll() - 0.5) * 3, y + 0.01 + i * 0.004, (Math.floor(i / 3) - 1) * 7 + (roll() - 0.5) * 3, 3.4 + roll() * 1.4, 2.8 + roll() * 1.4, 8, 0.16)
    for (const [cx, cz, c] of [[-6.5, -5, '#ff6fa3'], [5.5, -6.5, '#fff5d5'], [-3.5, 6, gold], [7, 4.5, '#ed4034']] as const) for (let i = 0; i < 13; i++) {
      const x = cx + (roll() - 0.5) * 5.4, z = cz + (roll() - 0.5) * 4.2
      m.lathe(c, [[y + 0.05, 0.12, 0.12, x, z], [y + 0.5, 0.45, 0.45, x, z], [y + 0.66, 0.2, 0.2, x, z]], 5, false)
      m.disc(c === gold ? '#ed4034' : gold, x, y + 0.67, z, 0.2, 0.2, 5)
    }
    for (const [x, z, c] of [[0.5, -1.5, '#ff793a'], [-9, 1.5, '#fff5d5'], [2.5, 9.2, '#ff6fa3'], [9.5, -1, gold]] as const) m.at([x, y, z], x, () => cup(m, 1.5, 1.7, 0.3, c))
    m.shadowShape((c) => c.box(dark, 0, 6, 0, 24, 1.1, 24))
  },
  flowers(m, joins, col) {
    const roll = random(11), edge = [joins.west, joins.east, joins.north, joins.south] as const
    m.box(LEAF[1], 0, 0.16, 0, 6, 0.32, 6)
    // A low sill of stone round the field, and none between two beds.
    const sill = (x: number, z: number, w: number, d: number): void => { m.box(STONE, x, 0.24, z, w, 0.48, d) }
    if (!edge[0]) sill(-2.82, 0, 0.36, 6)
    if (!edge[1]) sill(2.82, 0, 0.36, 6)
    if (!edge[2]) sill(0, -2.82, 6, 0.36)
    if (!edge[3]) sill(0, 2.82, 6, 0.36)
    // Tufts of green, then heads in drifts: most in the bed's colour, some paler, a gold eye here and there.
    // By night he lies down among them (551): leaves then, and no head as high as his eyes.
    for (let i = 0; i < 12; i++) {
      const x = (roll() - 0.5) * 5, z = (roll() - 0.5) * 5, up = roll() * 0.2
      if (m.night) clump(m, x, 0.28, z, 0.5, 0.66, i * 5 + 3, 5)
      else m.lathe(i % 2 ? LEAF[2] : LEAF[3], [[0.3, 0.62, 0.62, x, z], [0.62 + up, 0.2, 0.2, x, z]], 5, false)
    }
    const pale = col === '#fff5d5' ? '#ffe49a' : '#fff5d5'
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.88 + (roll() - 0.5) * 0.5, z = (j - 2.5) * 0.88 + (roll() - 0.5) * 0.5, tall = roll(), h = m.night ? 0.42 + tall * 0.16 : 0.62 + tall * 0.42, k = roll(), c = k < 0.68 ? col : k < 0.88 ? pale : gold
      const w = (0.34 + roll() * 0.13) * (m.night ? 0.62 : 1)
      m.lathe((_, n) => (n ? c : LEAF[1]), [[0.34, 0.1, 0.1, x, z], [h, w, w, x, z], [h + 0.16, w * 0.5, w * 0.5, x, z]], 5, false)
      m.disc(c === gold ? '#ed4034' : k < 0.3 ? pale : gold, x, h + 0.165, z, w * 0.5, w * 0.5, 5)
    }
    m.shadowShape((c) => c.box(dark, 0, 0.4, 0, 5.8, 0.8, 5.8))
  },
  trees(m, look) {
    for (const [x, z] of [[-1.7, 1.6], [1.7, 1.5], [-1.6, -1.6], [1.7, -1.7], [0, 0]] as const) {
      // 551 (playtest far-11, 2026-12-27: "creeping left behind the clump I went INTO the rock and saw it from inside, hollow, painted walls"): one creeps into the shrubs round them by night (OWN_SOLIDS), so they are leaves then.
      if (m.night) clump(m, x, -0.05, z, 1.1, 1.35, Math.round(x * 7 + z * 13) + 60, 8)
      else m.at([x, 0, z], x * 3, () => cup(m, 1.3, 1.25, 0.2))
    }
    if (look === 0) {
      for (const [x, z, h] of [[-1.45, 0.3, 9], [1.45, -0.3, 8.3], [0, 0.1, 8.7]] as const) {
        m.post(WOOD, x, 0.5, z, 0.2, 1, 0.18, 5)
        m.lathe((i, k) => (k === 0 ? LEAF[0] : k === 1 ? (i < 4 ? LEAF[1] : LEAF[2]) : i < 4 ? LEAF[2] : LEAF[3]), [[0.6, 0.6, 0.6, x, z], [h * 0.35, 1.25, 1.25, x, z], [h * 0.75, 0.85, 0.85, x, z], [h, 0.06, 0.06, x, z]], 7)
      }
    } else if (look === 1) {
      for (const [x, z, h, t] of [[-1.3, 0.8, 8, 0], [1.3, -0.7, 7, 1.3]] as const) {
        m.beam(WOOD_LIGHT, [x, 0, z], [x + 0.3, h, z], 0.36)
        for (let i = 0; i < 9; i++) {
          const a = t + (i * tau) / 9, c = Math.cos(a), s = Math.sin(a)
          m.tri(i % 2 ? LEAF[2] : LEAF[3], [x + 0.3, h, z], [x + 0.3 + c * 1.4 - s * 0.5, h + 0.75, z + s * 1.4 + c * 0.5], [x + 0.3 + c * 2.7, h - 0.7, z + s * 2.7])
          m.tri(LEAF[1], [x + 0.3, h, z], [x + 0.3 + c * 2.7, h - 0.7, z + s * 2.7], [x + 0.3 + c * 1.4 + s * 0.5, h + 0.75, z + s * 1.4 - c * 0.5])
        }
        for (let i = 0; i < 3; i++) m.lathe(WOOD, [[h - 0.6, 0.22, 0.22, x + 0.5 + i * 0.1, z + (i - 1) * 0.35], [h - 0.2, 0.1, 0.1, x + 0.5 + i * 0.1, z + (i - 1) * 0.35]], 5)
      }
    } else {
      const cols = look === 2 ? ['#c44f86', '#ff6fa3', '#ff9dc0', '#ffd6e4'] : ['#87323b', '#c54a28', '#f46b24', '#ffb341']
      for (const [x, z, h, r] of [[-1.1, 0.6, 6.2, 2.1], [1.2, -0.6, 7.1, 2]] as const) {
        m.beam(WOOD, [x, 0, z], [x, h - 1, z], 0.42)
        m.lathe((_, k) => cols[k]!, [[h - 1.9, r * 0.55, r * 0.55, x, z], [h - 0.8, r, r * 0.95, x, z], [h + 0.5, r * 0.88, r * 0.84, x, z], [h + 1.4, r * 0.45, r * 0.42, x, z], [h + 1.7, 0.1, 0.1, x, z]], 7)
      }
    }
    m.shadowShape((c) => { for (const [x, z] of [[-1.3, 0.4], [1.3, -0.4]] as const) { c.post(dark, x, 4, z, 1.3, 8, 0.5, 6) } })
  },
  bench(m, col) {
    m.disc(STONE, 0, 0.03, 0, 2.8, 1.9, 14)
    for (const s of [-1, 1]) {
      m.box(sea, s * 2.35, 0.45, -0.3, 0.95, 0.9, 1.1)
      shrub(m, s * 2.35, 0.8, -0.3, 0.75, 1.05, col)
    }
    for (const s of [-1, 1]) { m.box(dark, s * 1.35, 0.3, 0, 0.16, 0.6, 0.9); m.beam(dark, [s * 1.35, 0.6, -0.4], [s * 1.35, 1.5, -0.62], 0.14) }
    for (const z of [-0.28, 0.02, 0.32]) m.box(col, 0, 0.66, z, 3.5, 0.12, 0.24)
    for (const y of [1.02, 1.36]) m.box(col, 0, y, -0.55 - (y - 1) * 0.15, 3.5, 0.24, 0.1)
    m.shadowShape((c) => { c.box(dark, 0, 0.6, 0, 3.5, 0.2, 1); c.box(dark, -2.35, 0.9, -0.3, 1.2, 1.6, 1.1); c.box(dark, 2.35, 0.9, -0.3, 1.2, 1.6, 1.1) })
  },
  lamp(m, col) {
    m.post(sea, 0, 0.35, 0, 0.75, 0.7, 0.5)
    m.post(gold, 0, 0.8, 0, 0.42, 0.2, 0.42)
    m.post(dark, 0, 3.2, 0, 0.16, 4.8, 0.13)
    for (const s of [-1, 1]) { m.beam(dark, [0, 4.6, 0], [s * 1.35, 5.1, 0], 0.13); m.post(gold, s * 1.35, 5.2, 0, 0.3, 0.18, 0.36); m.post(col, s * 1.35, 6.2, 0, 0.62, 0.26, 0.12) }
    m.post(gold, 0, 5.7, 0, 0.32, 0.2, 0.4)
    m.post(col, 0, 6.85, 0, 0.72, 0.32, 0.12)
    m.shadowShape((c) => { c.box(dark, 0, 3, 0, 0.25, 6, 0.25); c.disc(dark, 0, 6, 0, 1.8, 0.7, 8) })
  },
  lampGlass(m, col) {
    const glass = lampLight(col) ?? '#fff0b8'
    for (const [x, y, r] of [[-1.35, 5.68, 0.46], [1.35, 5.68, 0.46], [0, 6.25, 0.54]] as const) m.lathe(glass, [[y - 0.44, r * 0.6, r * 0.6, x], [y, r, r, x], [y + 0.44, r * 0.7, r * 0.7, x]], 7)
  },
  stall(m, look, col, roof) {
    m.box(sea, 0, 0.12, 0, 5, 0.24, 4)
    m.box(paper, 0, 0.9, 1.1, 4.4, 1.35, 1)
    m.box(col, 0, 1.68, 1.2, 4.7, 0.2, 1.4)
    for (let i = 0; i < 5; i++) m.panel(i % 2 ? col : paper, -1.76 + i * 0.88, 0.88, 1.61, 0.88, 1.2)
    m.box(paper, 0, 1.9, -1.5, 4.4, 3.4, 0.3)
    for (const x of [-2.15, 2.15]) for (const z of [-1.5, 1.6]) m.box(gold, x, 1.85, z, 0.22, 3.5, 0.22)
    if (roof) roof({ ridge: 4.45, eave: 3.4, half: 2.72, deep: 2.3, slot: 0, stripe: 0.68 })
    else for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 0.68, c = i % 2 ? paper : col
      m.quad(c, [x - 0.34, 3.35, 2.45], [x + 0.34, 3.35, 2.45], [x + 0.34, 4.45, -0.2], [x - 0.34, 4.45, -0.2])
      m.quad(c, [x + 0.34, 3.5, -2.1], [x - 0.34, 3.5, -2.1], [x - 0.34, 4.45, -0.2], [x + 0.34, 4.45, -0.2])
      m.tri(c, [x - 0.34, 3.35, 2.45], [x, 2.98, 2.45], [x + 0.34, 3.35, 2.45])
    }
    if (look === 0) { m.lathe(gold, [[4.3, 0.1, 0.1], [5.4, 0.6, 0.6]], 7); m.lathe('#ff6fa3', [[5.3, 0.6, 0.6], [5.8, 0.72, 0.72], [6.3, 0.35, 0.35]], 7); m.lathe(paper, [[6.2, 0.4, 0.4], [6.6, 0.44, 0.44], [6.9, 0.12, 0.12]], 7) }
    else if (look === 1) for (const [x, y, c] of [[-1.6, 5.6, '#ed4034'], [-0.9, 6.2, gold], [-0.2, 5.7, '#2ec4c7'], [0.6, 6.4, '#ff6fa3'], [1.3, 5.7, lime]] as const) { m.beam(dark, [0, 4.2, 0], [x, y, 0], 0.05); m.lathe(c, [[y, 0.12, 0.12, x], [y + 0.5, 0.5, 0.5, x], [y + 1, 0.2, 0.2, x]], 7) }
    else { m.lathe('#ed4034', [[4.3, 0.55, 0.55], [6, 0.75, 0.75]], 8); m.lathe(paper, [[6, 0.82, 0.82], [6.2, 0.82, 0.82]], 8); m.beam(gold, [0.2, 6.1, 0], [0.7, 7.1, 0], 0.14) }
    for (let i = 0; i < 4; i++) m.box([gold, '#ed4034', lime, '#ff6fa3'][i]!, -1.5 + i, 1.95, 1.2, 0.5, 0.35, 0.5)
    m.shadowShape((c) => c.box(dark, 0, 2.1, 0, 5, 4.2, 4.2))
  },
  fountain(m, style, col) {
    // The night's: its two styles with the water off.
    const look = style % 2, dry = style > 1
    m.disc(STONE, 0, 0.04, 0, 5.8, 5.8, 20)
    m.lathe((_, k) => (k === 0 ? sea : k === 1 ? STONE : STONE_DARK), [[0, 4.9, 4.9], [0.8, 4.9, 4.9], [1.05, 5.15, 5.15], [1.1, 4.5, 4.5]], 16, false)
    for (let i = 0; i < 16; i++) { const [s, c] = arc(i + 0.5, 16); m.at([s * 4.95, 0.45, c * 4.95], (i + 0.5) * tau / 16, () => m.panel(i % 2 ? col : gold, 0, 0, 0.02, 0.9, 0.45)) }
    m.surface = tile.pond
    m.disc(WATER, 0, dry ? 0.4 : 0.85, 0, 4.6, 4.6, 16)
    m.surface = tile.enamel
    if (look === 0) {
      m.post(STONE, 0, 1.6, 0, 0.75, 2, 0.45)
      m.lathe((_, k) => (k ? WATER : STONE), [[2.4, 0.5, 0.5], [2.9, 2.2, 2.2], [2.92, 1.9, 1.9]], 12, false)
      if (!dry) m.disc(FOAM, 0, 2.93, 0, 1.95, 1.95, 12)
      m.post(STONE, 0, 3.6, 0, 0.36, 1.5, 0.24)
      m.lathe((_, k) => (k ? WATER : STONE), [[4.2, 0.25, 0.25], [4.55, 1.15, 1.15], [4.57, 1, 1]], 10, false)
      if (!dry) m.lathe(FOAM, [[4.5, 0.3, 0.3], [6, 0.12, 0.12], [6.3, 0.02, 0.02]], 6)
      for (let i = 0; i < (dry ? 0 : 8); i++) { const [s, c] = arc(i, 8); m.tri(FOAM, [s * 2.1, 2.85, c * 2.1], [s * 2.65 + c * 0.16, 1, c * 2.65 - s * 0.16], [s * 2.65 - c * 0.16, 1, c * 2.65 + s * 0.16]); m.tri(FOAM, [s * 2.1, 2.85, c * 2.1], [s * 2.65 - c * 0.16, 1, c * 2.65 + s * 0.16], [s * 2.65 + c * 0.16, 1, c * 2.65 - s * 0.16]) }
    } else {
      m.lathe(STONE_DARK, [[0.6, 1.8, 1.8], [1.8, 1.1, 1.1]], 8)
      m.lathe(col, [[1.6, 1, 1.3], [2.8, 1.15, 1.5], [3.6, 0.6, 0.8]], 8)
      m.beam(col, [0, 3, 0.6], [0, 5.4, 1.7], 0.8)
      m.box(col, 0, 5.6, 2.1, 0.8, 0.7, 1.6)
      m.beam(col, [0, 2.2, -1], [0, 1.6, -3], 0.55)
      for (const s of [-1, 1]) { m.box(dark, s * 0.42, 5.8, 2, 0.06, 0.2, 0.25); if (dry) continue; m.tri(FOAM, [0, 5.6, 2.9], [s * 0.25, 1, 4], [0, 1, 4.2]); m.tri(FOAM, [0, 5.6, 2.9], [0, 1, 4.2], [s * 0.25, 1, 4]) }
    }
    for (let i = 0; i < (dry ? 0 : 6); i++) { const [s, c] = arc(i + 0.3, 6); m.lathe(FOAM, [[0.86, 0.35, 0.35, s * 3.2, c * 3.2], [1.9, 0.05, 0.05, s * 3, c * 3]], 5) }
    m.shadowShape((c) => { c.post(dark, 0, 0.5, 0, 5, 1, 5, 14); c.post(dark, 0, 2.8, 0, 1.4, 4.5, 0.5, 7) })
  },
  arch(m, look, col) {
    for (const s of [-1, 1]) { m.box(sea, s * 5.2, 0.5, 0, 1.5, 1, 1.7); m.box(gold, s * 5.2, 1.08, 0, 1.6, 0.18, 1.8) }
    if (look === 0) {
      // Two great ribs that meet, and a skull at the top.
      const bone = '#fff1cd'
      for (const s of [-1, 1]) for (const z of [-0.45, 0.45]) {
        const pts: V[] = Array.from({ length: 6 }, (_, i) => { const a = (i / 5) * (PI / 2) * 0.96; return [s * (5.2 * Math.cos(a) + 0.25), 1.1 + 6.3 * Math.sin(a), z] })
        for (let i = 1; i < pts.length; i++) m.beam(i % 2 ? bone : '#f2dcae', pts[i - 1]!, pts[i]!, 0.75 - i * 0.06)
      }
      m.box(bone, 0, 7.7, 0, 1.9, 1.2, 1.9); m.box('#f2dcae', 0, 7.1, 0.9, 1.3, 0.8, 1.2)
      for (const s of [-1, 1]) { m.box(dark, s * 0.55, 7.8, 0.98, 0.5, 0.42, 0.05); m.beam(bone, [s * 0.7, 8.2, 0], [s * 1.6, 9, 0.5], 0.28) }
      m.box(col, 0, 5.75, 0, 4.6, 0.9, 0.25); m.box(gold, 0, 5.75, 0, 4.9, 0.18, 0.2)
    } else {
      const roll = random(5)
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * PI, x = Math.cos(a) * 5.2, y = 1.2 + Math.sin(a) * 6.4
        m.at([x, y, 0], a, () => cup(m, 1.15, 1.3, roll()))
        for (const z of [-0.7, 0.7]) m.lathe(i % 3 === 1 ? '#fff5d5' : i % 3 ? col : gold, [[y + 0.2, 0.2, 0.2, x + (roll() - 0.5), z], [y + 0.6, 0.42, 0.42, x + (roll() - 0.5), z], [y + 0.8, 0.12, 0.12, x, z]], 6)
      }
    }
    m.shadowShape((c) => { for (const s of [-1, 1]) c.box(dark, s * 5.1, 2.6, 0, 1, 5.2, 1); c.box(dark, 0, 7, 0, 8, 1.2, 1) })
  },
  tub(m) {
    m.box(WOOD_LIGHT, 0, 0.35, 0, 5.2, 0.7, 5.2)
    m.box(gold, 0, 0.72, 0, 5.5, 0.14, 5.5)
    m.box(LEAF[2], 0, 0.76, 0, 5, 0.12, 5)
    const roll = random(9)
    for (let i = 0; i < 14; i++) { const q = i % 4, t = (roll() - 0.5) * 4.2, [x, z] = q === 0 ? [t, 2.1] : q === 1 ? [t, -2.1] : q === 2 ? [2.1, t] : [-2.1, t]; flower(m, x, 0.95, z, 0.3, i % 3 ? '#fff5d5' : '#ff6fa3') }
  },
  plinth(m, look) {
    const [a, b, c] = look === 1 ? [gold, '#ffd66b', '#c9821c'] : look === 2 ? [sea, '#2ec4c7', gold] : [STONE, '#fff1d2', STONE_DARK]
    m.box(c!, 0, 0.25, 0, 7.4, 0.5, 7.4)
    m.box(a!, 0, 0.72, 0, 6.8, 0.44, 6.8)
    m.box(a!, 0, 1.8, 0, 6.1, 1.8, 6.1)
    m.box(b!, 0, 2.95, 0, 6.8, 0.5, 6.8)
    for (let q = 0; q < 4; q++) m.at([0, 0, 0], (q * PI) / 2, () => { m.box(dark, 0, 1.75, 3.1, 5.5, 1.4, 0.16); m.box(paper, 0, 1.75, 3.17, 5.2, 1.14, 0.18) })
  },
  rack(m, col) {
    m.box(WOOD, 0, 0.35, 0, 5.4, 0.7, 2.2)
    m.box('#e8c24a', 0, 0.75, 0, 5, 0.3, 1.8)
    for (const s of [-1, 1]) for (const z of [-0.9, 0.9]) m.beam(WOOD_LIGHT, [s * 2.4, 0, z], [s * 2.4, 3.4, 0], 0.26)
    m.beam(col, [-2.7, 3.4, 0], [2.7, 3.4, 0], 0.3)
    for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) m.beam(WOOD_LIGHT, [i * 0.52, 0.9, 0.2 * s], [i * 0.52, 3, s * 0.85], 0.12)
    for (let i = 0; i < 8; i++) spray(m, -2 + i * 0.57, 1.4, 0, 0.8, 1.2, 5)
    m.shadowShape((c) => c.box(dark, 0, 1.5, 0, 5.2, 2.8, 1.8))
  },
  pool(m, look) {
    m.disc('#ffe2a0', 0, 0.05, 0, 5.8, 5.6, 16, 0.12)
    m.surface = tile.pond
    m.disc(WATER, 0, 0.09, 0, 4.9, 4.6, 16, 0.12)
    m.surface = tile.enamel
    const roll = random(3 + look)
    for (let i = 0; i < 9; i++) {
      const [s, c] = arc(i + roll() * 0.6, 9)
      if (i % 3 === 0) m.lathe(look ? '#c98d5a' : STONE_DARK, [[0, 0.9, 0.7, s * 5.2, c * 5], [0.9 + roll(), 0.6, 0.45, s * 5.2, c * 5]], 6)
      else spray(m, s * 5.1, 0, c * 4.9, 0.9, 1.7, 6)
    }
    m.shadowShape(() => {})
  },
  shade(m, look) {
    m.at([0, 0, 0], 0, () => broadleaf(m, look), 1.55)
    m.shadowShape((c) => { c.post(dark, 0, 2.5, 0, 0.6, 5, 0.3, 4); c.disc(dark, 0, 7, 0, 5, 4.6, 12, 0.09) })
  },
  post(m, look) {
    m.disc('#d9b06a', 0, 0.04, 0, 2.6, 2.4, 11, 0.15)
    if (look === 0) {
      m.lathe((i) => (i % 2 ? WOOD : WOOD_LIGHT), [[0, 0.9, 0.9], [2.4, 0.72, 0.72, 0.1], [4.4, 0.62, 0.62, 0.3]], 9)
      m.beam(WOOD, [0.2, 2.6, 0], [1.6, 3.8, 0.4], 0.35)
      m.disc('#f0c07c', 0.3, 4.42, 0, 0.5, 0.5, 9)
    } else {
      m.lathe((i, k) => (k ? '#d99a62' : i % 2 ? '#b8703f' : '#c98d5a'), [[0, 1.9, 1.5], [1.9, 1.5, 1.2, 0.2], [3.8, 0.8, 0.7, 0.4]], 7)
    }
    m.shadowShape((c) => c.post(dark, 0, 2, 0, 0.9, 4, 0.6, 6))
  },
}
