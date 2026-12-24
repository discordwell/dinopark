/** The corner's pieces drawn: each ground has one thing that lies on all of them, large enough to be seen from over the whole park. */
import { arc, gold, ink, paper, PI, random, tau, tile, type Cut, type V } from '../ink.ts'
import type { CornerHand, Dress, Gable, Stones } from './seam.ts'

const SNOW = '#ffffff', SNOW_SHADE = '#cfe4ef', ICE = '#a6d8ee', STRAW = ['#f0cd7c', '#dcb05a', '#c29243'] as const, TURF = ['#4a9a3a', '#74c04a', '#a8e05a'] as const
const CLAY = ['#c25c33', '#e27c49', '#f5a26c'] as const, BLOOM = ['#8f63d9', '#c39bff', '#ffb3cd'] as const

/** A place on a slope: `t` 0 at the ridge, 1 at the eave, `up` metres over the cloth. */
const onSlope = (g: Gable, s: number, x: number, t: number, up = 0): V => [x, g.ridge + (g.eave - g.ridge) * t + up, s * g.deep * t]
/** The two stretches of a roof either side of its slot, or the one of a whole roof. */
const wings = (g: Gable): readonly (readonly [number, number])[] => (g.slot > 0 ? [[-g.half, -g.slot], [g.slot, g.half]] : [[-g.half, g.half]])

/** A thick cover from the ridge down, its lower edge ragged: `reach` how far down it comes at each of its points. */
function cover(m: Cut, g: Gable, inks: readonly [string, string], step: number, thick: number, reach: (i: number, s: number) => number): void {
  for (const [a, b] of wings(g)) {
    const n = Math.max(2, Math.round((b - a) / step)), x = (i: number): number => a - 0.12 + ((b - a + 0.24) * i) / n
    for (const s of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const lo = reach(i + (a > 0 ? 40 : 0), s), hi = reach(i + 1 + (a > 0 ? 40 : 0), s)
        const p = onSlope(g, s, x(i), 0, thick * 1.15), q = onSlope(g, s, x(i + 1), 0, thick * 1.15), r = onSlope(g, s, x(i + 1), hi, thick), t = onSlope(g, s, x(i), lo, thick)
        m.quad(i % 3 === 1 ? inks[1] : inks[0], p, q, r, t)
        m.quad(inks[1], t, r, onSlope(g, s, x(i + 1), hi + 0.05, 0.01), onSlope(g, s, x(i), lo + 0.05, 0.01))
      }
      for (const [at, i] of [[x(0), 0], [x(n), n]] as const) { const t = reach(i + (a > 0 ? 40 : 0), s); m.tri(inks[1], onSlope(g, s, at, 0, thick * 1.15), onSlope(g, s, at, t, thick), onSlope(g, s, at, 0, -0.02)); m.tri(inks[1], onSlope(g, s, at, 0, -0.02), onSlope(g, s, at, t, thick), onSlope(g, s, at, t, 0)) }
    }
  }
}
/** Something every so often along the eaves. */
function alongEaves(g: Gable, every: number, put: (x: number, y: number, z: number, i: number, s: number) => void): void {
  for (const [a, b] of wings(g)) for (const s of [-1, 1]) {
    const n = Math.max(1, Math.floor((b - a) / every))
    for (let i = 0; i < n; i++) put(a + ((b - a) * (i + 0.5)) / n, g.eave, s * g.deep, i + (a > 0 ? 7 : 0), s)
  }
}
/** A bunch that hangs: three tiers to a point. */
const bunch = (m: Cut, x: number, y: number, z: number, long: number, wide: number, inks: readonly string[]): void =>
  m.lathe((_, j) => inks[j % inks.length]!, [[y - long, 0.02, 0.02, x, z], [y - long * 0.62, wide * 0.62, wide * 0.62, x, z], [y - long * 0.2, wide, wide, x, z], [y + 0.08, wide * 0.5, wide * 0.5, x, z]], 5)

function crownLow(m: Cut, d: Dress, form: number): void {
  const [dark, mid, light] = d.leaves as [string, string, string], roll = random(form * 97 + 5)
  if (d.crown === 'pine') { const n = 1 + (form % 3); for (let i = 0; i < n; i++) { const a = i * 2.4 + form, r = n > 1 ? 0.72 : 0, h = 1.75 - i * 0.35; m.lathe((k, j) => (j === 0 ? dark : (k + i) % 3 ? mid : light), [[0.05, 0.42, 0.42, Math.sin(a) * r, Math.cos(a) * r], [0.35, 0.72, 0.72, Math.sin(a) * r, Math.cos(a) * r], [h, 0.05, 0.05, Math.sin(a) * r, Math.cos(a) * r]], 6) } return }
  const blades = d.crown === 'orchard' ? 0 : 8
  for (let i = 0; i < blades; i++) {
    const [s, c] = arc(i + roll() * 0.4, blades), far = 1.15 + roll() * 0.5, high = 0.7 + roll() * 0.7
    const midst: V = [s * far * 0.5, high, c * far * 0.5], tip: V = [s * far, high * 0.45, c * far]
    for (const u of [-1, 1]) { const side: V = [midst[0] + u * c * 0.26, midst[1] - 0.12, midst[2] - u * s * 0.26]; m.tri(u > 0 ? mid : dark, [0, 0.05, 0], midst, side); m.tri(u > 0 ? light : mid, midst, side, tip) }
  }
  const heads = d.crown === 'orchard' ? 5 : 2 + (form % 2)
  for (let i = 0; i < heads; i++) {
    const a = i * 2.4 + form, r = i ? 0.75 : 0, y = d.crown === 'orchard' ? 0.35 : 0.95 + 0.2 * (i % 2), x = Math.sin(a) * r, z = Math.cos(a) * r, w = d.crown === 'orchard' ? 0.62 : 0.3
    if (d.crown === 'orchard') m.lathe((_, j) => (j ? (i % 2 ? light : mid) : dark), [[0.05, w * 0.7, w * 0.7, x, z], [y + 0.1, w, w, x, z], [y + 0.55, w * 0.55, w * 0.55, x, z]], 6)
    m.lathe(d.flower, [[y + (d.crown === 'orchard' ? 0.5 : 0), 0.12, 0.12, x, z], [y + (d.crown === 'orchard' ? 0.72 : 0.24), w * 0.62 + 0.08, w * 0.62 + 0.08, x, z], [y + (d.crown === 'orchard' ? 0.84 : 0.4), 0.1, 0.1, x, z]], 5)
  }
}
function crownHigh(m: Cut, d: Dress): void {
  const [dark, mid, light] = d.leaves as [string, string, string], bark = '#874e37'
  if (d.crown === 'pine') {
    m.post(bark, 0, 0.5, 0, 0.24, 1, 0.2, 5)
    for (let i = 0; i < 3; i++) { const y = 0.7 + i * 1.15, r = 1.75 - i * 0.42; m.lathe((k, j) => (j === 0 ? dark : (k + i) % 3 === 1 ? light : mid), [[y, r * 0.72, r * 0.72], [y + 0.32, r, r], [y + 1.75, 0.08, 0.08]], 7) }
  } else if (d.crown === 'fan' || d.crown === 'fern') {
    m.lathe(bark, [[0, 0.3, 0.3], [1.6, 0.18, 0.18, 0.12], [3.3, 0.14, 0.14, 0.3]], 5)
    m.at([0.3, 3.3, 0], 0.4, () => { for (let i = 0; i < 9; i++) { const [s, c] = arc(i, 9), h = i % 2 ? 1 : 0.55, mid0: V = [s * 1.05, h, c * 1.05], tip: V = [s * 2.05, h - 1.15, c * 2.05]; for (const u of [-1, 1]) { const e: V = [mid0[0] + u * c * 0.42, mid0[1] - 0.3, mid0[2] - u * s * 0.42]; m.tri(u > 0 ? mid : dark, [0, 0, 0], mid0, e); m.tri(u > 0 ? light : mid, mid0, e, tip) } } })
  } else {
    m.lathe(bark, [[0, 0.3, 0.3], [2, 0.18, 0.18, 0.1]], 5)
    for (const [x, y, z, r] of [[0.1, 2.9, 0, 1.5], [-0.85, 2.3, 0.5, 1.05], [0.95, 2.35, -0.45, 1.05]] as const) m.lathe((k, j) => (j === 0 ? dark : j === 1 ? mid : (k % 3 ? light : mid)), [[y - 0.75, r * 0.6, r * 0.6, x, z], [y - 0.1, r, r, x, z], [y + 0.6, r * 0.86, r * 0.86, x, z], [y + 1.15, r * 0.35, r * 0.35, x, z]], 7)
    for (let i = 0; i < 6; i++) { const [s, c] = arc(i + 0.3, 6); m.lathe(d.flower, [[2.5 + (i % 3) * 0.42, 0.16, 0.16, s * 1.42, c * 1.42], [2.72 + (i % 3) * 0.42, 0.27, 0.27, s * 1.5, c * 1.5], [2.9 + (i % 3) * 0.42, 0.06, 0.06, s * 1.42, c * 1.42]], 5) }
  }
}

export const hand: CornerHand = {
  roof(m, d, g) {
    const small = g.half < 4, hem = small ? 0.24 : 0.36, k = small ? 0.62 : 1
    for (const [a, b] of wings(g)) {
      const n = Math.max(3, Math.round((b - a) / g.stripe) | 1), w = (b - a) / n
      for (let i = 0; i < n; i++) {
        const x0 = a + i * w, x1 = x0 + w, c = d.cloth[i % 2]!, h = i % 2 ? d.board[1] : d.board[0]
        for (const s of [-1, 1]) {
          m.surface = m.night ? tile.awning : tile.enamel
          m.quad(c, onSlope(g, s, x0, 0), onSlope(g, s, x1, 0), onSlope(g, s, x1, 1), onSlope(g, s, x0, 1))
          m.surface = tile.enamel
          m.quad(h, [x0, g.eave - hem, s * g.deep], [x1, g.eave - hem, s * g.deep], [x1, g.eave, s * g.deep], [x0, g.eave, s * g.deep])
          m.tri(h, [x0, g.eave - hem, s * g.deep], [x1, g.eave - hem, s * g.deep], [(x0 + x1) / 2, g.eave - hem - 0.26 * k, s * g.deep])
        }
      }
      m.box(d.trim, (a + b) / 2, g.ridge + 0.02, 0, b - a, 0.14 * k, 0.16 * k)
      for (const x of [a, b]) if (Math.abs(x) > g.half - 0.1) m.tri(d.board[0], [x, g.eave, -g.deep], [x, g.eave, g.deep], [x, g.ridge, 0])
    }
    const roll = random(Math.round(g.half * 91))
    if (d.lies === 'snow') {
      const down = Array.from({ length: 96 }, () => 0.62 + roll() * 0.4)
      cover(m, g, [SNOW, SNOW_SHADE], small ? 0.55 : 0.85, small ? 0.17 : 0.3, (i, s) => down[(i * 2 + (s > 0 ? 1 : 0)) % 96]!)
      alongEaves(g, small ? 0.6 : 0.75, (x, y, z, i) => { const l = (0.3 + ((i * 37) % 10) / 14) * k; m.lathe(ICE, [[y - hem * 0.4 - l, 0.01, 0.01, x, z], [y - hem * 0.2, 0.09 * k + 0.02, 0.09 * k + 0.02, x, z * 1.01]], 4, false) })
    } else if (d.lies === 'turf') {
      const down = Array.from({ length: 96 }, () => 0.45 + roll() * 0.45)
      cover(m, g, [TURF[1], TURF[0]], small ? 0.5 : 0.8, small ? 0.14 : 0.24, (i, s) => down[(i * 2 + (s > 0 ? 1 : 0)) % 96]!)
      for (const [a, b] of wings(g)) for (let x = a + 0.4; x < b; x += small ? 0.75 : 1.15) { const s = roll() < 0.5 ? -1 : 1, t = 0.1 + roll() * 0.5, [px, py, pz] = onSlope(g, s, x, t, 0.2 * k); for (let q = 0; q < 3; q++) m.tri(TURF[2], [px - 0.16 * k + q * 0.16 * k, py, pz], [px + q * 0.16 * k, py, pz + 0.06], [px - 0.1 * k + q * 0.17 * k, py + (0.4 + 0.2 * q) * k, pz]); if (roll() < 0.6) m.lathe(d.flower, [[py + 0.1, 0.1 * k, 0.1 * k, px + 0.3 * k, pz], [py + 0.3 * k, 0.2 * k, 0.2 * k, px + 0.3 * k, pz], [py + 0.42 * k, 0.05, 0.05, px + 0.3 * k, pz]], 5) }
      alongEaves(g, small ? 0.9 : 1.5, (x, y, z, i, s) => { const l = (0.7 + (i % 3) * 0.35) * k; for (let q = 0; q < 3; q++) m.tri(TURF[q % 3]!, [x - 0.24 * k, y + 0.1 - q * l * 0.3, z + s * 0.05], [x + 0.24 * k, y + 0.1 - q * l * 0.3, z + s * 0.05], [x + (q % 2 ? 0.1 : -0.1), y - (q + 1) * l * 0.36, z + s * 0.08]) })
    } else if (d.lies === 'clay') {
      // Round tiles along the ridge and down over the ends, and a row of them along the eaves.
      for (const [a, b] of wings(g)) { const n = Math.round((b - a) / (0.62 * k)); for (let i = 0; i < n; i++) { const x = a + ((b - a) * (i + 0.5)) / n; m.at([x, g.ridge + 0.06, 0], 0, () => m.lathe(CLAY[i % 3]!, [[-0.29 * k, 0.34 * k, 0.34 * k], [0.29 * k, 0.27 * k, 0.27 * k]], 7), 1, PI / 2) } }
      alongEaves(g, 0.62 * k, (x, _y, _z, i, s) => { const p = onSlope(g, s, x, 0.8, 0.05), q = onSlope(g, s, x, 1.05, 0.05); m.beam(CLAY[(i * 2) % 3]!, p, q, 0.44 * k, 0.16 * k) })
    } else if (d.lies === 'sand') {
      // A beach hut's thatch, in two courses with a fringe.
      const down = Array.from({ length: 96 }, () => 0.94 + roll() * 0.2), upper = Array.from({ length: 96 }, () => 0.46 + roll() * 0.14)
      cover(m, g, [STRAW[1], STRAW[2]], small ? 0.42 : 0.6, small ? 0.13 : 0.2, (i, s) => down[(i * 2 + (s > 0 ? 1 : 0)) % 96]!)
      cover(m, { ...g, ridge: g.ridge + 0.16 * k, eave: g.eave + 0.16 * k }, [STRAW[0], STRAW[1]], small ? 0.42 : 0.6, small ? 0.13 : 0.2, (i, s) => upper[(i * 2 + (s > 0 ? 1 : 0)) % 96]!)
    } else if (d.lies === 'petals') {
      for (const [a, b] of wings(g)) { const n = Math.round((b - a) / (0.7 * k)); for (let i = 0; i < n; i++) { const x = a + ((b - a) * (i + 0.5)) / n, r = (0.34 + roll() * 0.14) * k; m.lathe((_, j) => BLOOM[(i + j) % 3]!, [[g.ridge - 0.1, r * 0.7, r * 0.9, x], [g.ridge + 0.16 * k, r, r * 1.3, x], [g.ridge + 0.42 * k, r * 0.4, r * 0.5, x]], 6) } }
      alongEaves(g, small ? 0.62 : 0.92, (x, y, z, i, s) => bunch(m, x, y + 0.05, z + s * 0.1, (0.62 + (i % 3) * 0.3) * k, 0.26 * k + 0.03, BLOOM))
    }
    m.surface = tile.enamel
  },
  lamp(m, d) {
    const night = m.night, body = night ? ink : d.frame
    m.post(body, 0, 0.42, 0, 0.42, 0.84, 0.26)
    m.post(d.trim, 0, 0.92, 0, 0.32, 0.18)
    m.post(night ? ink : d.frame, 0, 3.25, 0, 0.14, 4.6, 0.11)
    if (night) { m.surface = tile.mast; m.lathe(ink, [[0.1, 0.05, 0.05], [6.3, 0.05, 0.05]], 4, false); m.surface = tile.enamel }
    m.post(d.trim, 0, 5.52, 0, 0.3, 0.2, 0.44)
    for (let i = 0; i < 6; i++) { const [s, c] = arc(i, 6); m.beam(ink, [s * 0.44, 5.6, c * 0.44], [s * 0.7, 6.5, c * 0.7], 0.075) }
    m.post(d.cloth[0], 0, 6.66, 0, 0.92, 0.3, 0.22)
    m.post(d.trim, 0, 6.9, 0, 0.13, 0.2, 0.06)
    // The board: the sign's field with its line round a pawmark of the same.
    m.box(d.trim, 0, 5.12, 0, 1.8, 0.1, 0.13)
    m.box(d.board[0], 0, 4.02, 0, 1.56, 2.1, 0.08)
    for (const s of [-1, 1]) {
      const z = s * 0.05
      for (const x of [-0.68, 0.68]) m.panel(d.board[1], x, 4.02, z, 0.1, 1.94)
      for (const y of [3.05, 4.99]) m.panel(d.board[1], 0, y, z, 1.46, 0.1)
      for (const [x, y] of [[-0.34, 0.42], [0, 0.6], [0.34, 0.42]] as const) m.panel(d.board[1], x, 3.82 + y, z, 0.22, 0.3)
      m.panel(d.board[1], 0, 3.82, z, 0.52, 0.46)
    }
    if (d.lies === 'snow') { m.post(SNOW, 0, 6.88, 0, 0.94, 0.26, 0.36, 9); m.box(SNOW, 0, 5.24, 0, 1.86, 0.18, 0.3); m.lathe((_, j) => (j ? SNOW : SNOW_SHADE), [[0, 0.95, 0.9], [0.34, 0.62, 0.6], [0.5, 0.2, 0.2]], 8); for (let i = 0; i < 6; i++) { const [s, c] = arc(i + 0.5, 6); m.lathe(ICE, [[6.12 - (i % 3) * 0.14, 0.01, 0.01, s * 0.84, c * 0.84], [6.56, 0.07, 0.07, s * 0.84, c * 0.84]], 4, false) } }
    else if (d.lies === 'turf') { for (let i = 0; i < 9; i++) { const a = i * 1.15, y = 1.2 + i * 0.42, r = 0.2; m.lathe(TURF[i % 3]!, [[y - 0.18, 0.06, 0.06, Math.sin(a) * r, Math.cos(a) * r], [y, 0.26, 0.26, Math.sin(a) * r, Math.cos(a) * r], [y + 0.2, 0.05, 0.05, Math.sin(a) * r, Math.cos(a) * r]], 5) } m.lathe((_, j) => TURF[j]!, [[0, 0.9, 0.9], [0.4, 0.7, 0.7], [0.66, 0.3, 0.3]], 7) }
    else if (d.lies === 'clay') { m.lathe((_, j) => CLAY[j % 3]!, [[0, 0.5, 0.5], [0.5, 0.82, 0.82], [0.95, 0.72, 0.72], [1.1, 0.84, 0.84]], 9); for (let i = 0; i < 4; i++) { const [s, c] = arc(i, 4); m.lathe((_, j) => (j ? '#93b85a' : '#5f8a3e'), [[1.05, 0.12, 0.12, s * 0.45, c * 0.45], [1.7, 0.2, 0.2, s * 0.62, c * 0.62], [2, 0.03, 0.03, s * 0.66, c * 0.66]], 5) } }
    else if (d.lies === 'sand') { for (let i = 0; i < 5; i++) m.post(i % 2 ? STRAW[2] : STRAW[0], 0, 1.2 + i * 0.16, 0, 0.23, 0.15, 0.23, 7); m.lathe((_, j) => (j ? '#fff0c8' : '#e8c983'), [[0, 1.05, 0.95], [0.25, 0.7, 0.62], [0.42, 0.2, 0.2]], 8); m.lathe((k) => STRAW[k % 3]!, [[6.42, 1.0, 1.0], [6.98, 0.12, 0.12]], 9) }
    else if (d.lies === 'petals') { for (let i = 0; i < 6; i++) { const [s, c] = arc(i, 6); bunch(m, s * 0.8, 6.62, c * 0.8, 0.8 + (i % 2) * 0.35, 0.22, BLOOM) } m.lathe((_, j) => BLOOM[j % 3]!, [[0, 0.85, 0.85], [0.42, 0.72, 0.72], [0.7, 0.25, 0.25]], 7) }
    m.shadowShape((c) => { c.box(ink, 0, 3.1, 0, 0.26, 6.2, 0.26); c.box(ink, 0, 4.02, 0, 1.56, 2.1, 0.08); c.disc(ink, 0, 6.52, 0, 0.9, 0.9, 8) })
  },
  lampGlass(m, d) { m.post(d.light ?? paper, 0, 6.05, 0, 0.41, 0.86, 0.64) },
  plant(m, d, form) {
    const before = m.surface
    if (form < 4) { m.surface = m.night ? tile.garden : tile.brush; crownLow(m, d, form) } else crownHigh(m, d)
    m.surface = before
    if (d.lies === 'snow') { if (form < 4) m.lathe((_, j) => (j ? SNOW : SNOW_SHADE), [[0.45, 0.62, 0.62], [0.78, 0.46, 0.46], [0.98, 0.1, 0.1]], 6); else if (d.crown === 'pine') for (let i = 0; i < 3; i++) { const y = 1.75 + i * 1.15, r = 1.0 - i * 0.22; m.lathe(SNOW, [[y - 0.1, r, r], [y + 0.72, 0.1, 0.1]], 7) } else m.lathe((_, j) => (j ? SNOW : SNOW_SHADE), [[3.45, 1.15, 1.15], [3.9, 0.85, 0.85], [4.2, 0.2, 0.2]], 7) }
    if (form === 4) m.shadowShape((c) => { c.post(ink, 0, 1, 0, 0.3, 2, 0.3, 5); c.disc(ink, 0, 2.8, 0, 1.6, 1.6, 7) })
  },
  stone(m, s, x, z, w, l, roll) {
    const c = s.inks[roll < 0.42 ? 0 : roll < 0.78 ? 1 : 2], flat_ = (col: string, y: number, hw: number, hl: number, ox = 0, oz = 0): void => m.quad(col, [x + ox - hw, y, z + oz + hl], [x + ox + hw, y, z + oz + hl], [x + ox + hw, y, z + oz - hl], [x + ox - hw, y, z + oz - hl])
    flat_(s.joint, -0.012, w / 2, l / 2)
    if (s.lies === 'turf') { const r = Math.min(w, l) * (0.4 + roll * 0.08); m.disc(c, x, 0, z, r * 1.08, r, 7, 0.1); return }
    if (s.lies === 'sand') { flat_(c, 0, w / 2, l / 2 - 0.06); if (roll > 0.86) m.disc('#fff0c8', x, 0.006, z, w * 0.6, l * 0.4, 7, 0.14); return }
    flat_(c, 0, w / 2 - 0.05, l / 2 - 0.05)
    if (s.lies === 'snow' && roll > 0.62) m.disc(SNOW, x, 0.006, z, w * (0.45 + roll * 0.3), l * (0.4 + roll * 0.25), 8, 0.14)
    if (s.lies === 'petals' && roll > 0.55) for (let i = 0; i < 3; i++) { const a = roll * 40 + i * 2.1; m.disc(i % 2 ? '#ffb3cd' : '#fff0fa', x + Math.sin(a) * w * 0.3, 0.006, z + Math.cos(a) * l * 0.3, 0.17, 0.12, 5) }
  },
  verge(m, s, short, roll) {
    const [from, to] = short ? [-3.4, 3.4] : [-12, -4], n = short ? 3 : 4, { soil } = s
    m.surface = tile.paddock
    for (let i = 0; i < n; i++) {
      const z = from + ((to - from) * (i + 0.5)) / n, out = 2.5 + roll() * 1.1
      m.disc(soil.bed, 4 + out * 0.42, 0.004, z, out * 0.6, (to - from) / n * 0.78, 9, 0.1)
      m.disc(soil.floor, 4 + out * 0.36, 0.01, z + roll() * 0.4 - 0.2, out * 0.5, (to - from) / n * 0.66, 9, 0.12)
      if (roll() < 0.7) m.disc(roll() < 0.5 ? soil.light : soil.dust, 4.6 + roll() * 1.2, 0.016, z + roll() - 0.5, 0.55 + roll() * 0.5, 0.4 + roll() * 0.4, 7, 0.14)
    }
    m.surface = tile.enamel
    if (s.lies === 'snow') for (let i = 0; i < 2; i++) { const z = from + (to - from) * (0.2 + 0.6 * roll()), x = 4.5 + roll() * 1.3, r = 0.5 + roll() * 0.5; m.lathe((_, j) => (j ? SNOW : SNOW_SHADE), [[0, r, r * 1.2, x, z], [0.24, r * 0.66, r * 0.8, x, z], [0.36, r * 0.15, r * 0.2, x, z]], 7) }
  },
}
