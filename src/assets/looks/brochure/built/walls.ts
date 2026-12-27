/**
 * Round eleven, the built world: how a house's walls, floors, stairs, rails and roofs are cut (src/contract/houses.ts). The
 * parts are the rules' own, so every solid here stands where the rules have it; what sticks out of a face (a sill, a
 * cornice, a frame) is under a hand's width. Heights that a player reads by: the gold band of a wall is at the height of
 * low cover (H.cover), so what a crouching person fits behind is told by it on every wall, counter and parapet.
 */
import type { Opening, Part, WallSkin } from '../../../../contract/houses.ts'
import { HEIGHTS } from '../../../../core/data/ground.ts'
import { wallPieces } from '../../../../level/built.ts'
import { gold, ink, paper, random, tile, type Cut, type V } from '../ink.ts'

export const teal = '#1d6b78'
export const deep = '#154a57'
export const cream = '#d6cba4'
export const steel = '#6f8283'
export const pale = '#b7c9b8'
const brick = '#85452f'
const mortar = '#5f3021'
export const stone = '#7c8172'
export const frost = '#bfe3da'

type Of<K extends Part['k']> = Extract<Part, { readonly k: K }>

/** A face's bands from the ground up: a colour, to a height, how far it stands out of the wall. */
type Band = readonly [colour: string, to: number, out: number]
const SKINS: Readonly<Record<WallSkin, { readonly bands: readonly Band[]; readonly cap: string; readonly every: number; readonly rib: string }>> = {
  panel: { bands: [['#12303a', 0.24, 0.05], [teal, 0.98, 0], [gold, 1.12, 0.035], ['#c9bf9a', 9, 0]], cap: ink, every: 3, rib: '#a99f7c' },
  tile: { bands: [['#17353a', 0.2, 0.04], ['#2f7d7d', 0.98, 0], ['#a3502c', 1.12, 0.03], [pale, 9, 0]], cap: '#2f7d7d', every: 2, rib: '#8fa595' },
  brick: { bands: [[stone, 0.5, 0.07], [brick, 1.0, 0], ['#b9a77c', 1.14, 0.05], [brick, 9, 0]], cap: '#b9a77c', every: 4, rib: '#b9a77c' },
  glasshouse: { bands: [['#5d3426', 0.98, 0.04], ['#c7d6c4', 1.15, 0.1], ['#c7d6c4', 9, 0]], cap: '#c7d6c4', every: 0, rib: '#c7d6c4' },
  steel: { bands: [['#27393d', 0.3, 0.03], [steel, 9, 0]], cap: '#27393d', every: 1.2, rib: '#556667' },
  timber: { bands: [['#5e4630', 9, 0]], cap: '#8b6c49', every: 1.2, rib: '#8b6c49' },
  zone: { bands: [['#3d4a48', 0.7, 0.09], ['#87948a', 1.4, 0], [teal, 2.5, 0.03], ['#87948a', 9, 0]], cap: '#27393d', every: 4, rib: '#6a776f' },
  skirt: { bands: [['#6b5136', 9, 0]], cap: '#8b6c49', every: 0, rib: '#8b6c49' },
  // The hearts': the hotel's own white with its red cap, its papered rooms, a barn's boards, a stall's, a lodge's logs, a gun room's stone, a plane's skin.
  hotel: { bands: [['#22363b', 0.34, 0.05], ['#a9b3a3', 0.98, 0], ['#8c3529', 1.12, 0.035], ['#b7bfae', 9, 0]], cap: '#8c3529', every: 5.5, rib: '#8f9a8b' },
  papered: { bands: [['#33201c', 0.16, 0.03], ['#5e2f2a', 0.98, 0], ['#a98d45', 1.1, 0.03], ['#8b7a58', 9, 0]], cap: '#5e2f2a', every: 0, rib: '#5e2f2a' },
  barn: { bands: [['#33302a', 0.4, 0.05], ['#6d3428', 9, 0]], cap: '#c4b88f', every: 3, rib: '#4f261f' },
  stall: { bands: [['#6a4f33', 9, 0]], cap: '#9a7a4e', every: 3.3, rib: '#4b3724' },
  log: { bands: [['#503423', 9, 0]], cap: '#39251a', every: 0, rib: '#39251a' },
  stone: { bands: [['#4f5650', 0.4, 0.06], ['#757c73', 9, 0]], cap: '#8b9187', every: 0, rib: '#4f5650' },
  hull: { bands: [['#9aa8a6', 1.0, 0], ['#8c3529', 1.14, 0.02], ['#b9c4bc', 9, 0]], cap: '#8c9a98', every: 1.4, rib: '#8c9a98' },
}

/**
 * 590 (playtest day-6, 2026-12-27, in both barns: "black boards in black", its screen turned up): by night one joint in three of a barn's boards has shrunk open from over a man's knee to the eaves, and the strip of sky that is left
 * under the cloud (R416) stands in it: which side is out, and that something goes by out there. A board is `thick` then, so that a gap is seen through from aslant too; the rules' wall is as thick as ever, and nothing sees or is seen through it.
 */
const GAPS = { joint: 0.6, wide: 0.06, from: 0.55, thick: 0.1 } as const
const gapsOf = (a: number, b: number): number[] => {
  const out: number[] = []
  for (let k = Math.ceil((a + 0.25) / GAPS.joint); k * GAPS.joint < b - 0.25; k++) if ((k * 7 + Math.floor(k / 5)) % 3 === 0) out.push(k * GAPS.joint)
  return out
}

/** The hearts' faces, broken up along their height or their length as what they are made of is: papers in stripes, boards and logs in courses, stones in their beds. */
function grain(m: Cut, skin: WallSkin, a: number, b: number, from: number, to: number, thick: number, foot: number, gaps: readonly number[] = []): void {
  const [mid, run] = [(a + b) / 2, b - a]
  if (skin === 'papered') {
    const low = Math.max(from, foot + 1.12)
    if (to - low > 0.3) for (let x = Math.ceil((a + 0.1) / 0.62) * 0.62; x < b - 0.1; x += 0.62) m.box('#6f5f42', x, (low + to) / 2, 0, 0.16, to - low, thick + 0.014)
  } else if (skin === 'stall') {
    for (let y = Math.ceil((from + 0.05) / 0.32) * 0.32; y < to - 0.06; y += 0.32) m.box('#2c2016', mid, y, 0, run, 0.035, thick + 0.012)
  } else if (skin === 'barn') {
    for (let x = Math.ceil((a + 0.05) / 0.6) * 0.6; x < b - 0.05; x += 0.6) if (!gaps.some((g) => Math.abs(g - x) < 0.1)) m.box('#3c1d18', x, (from + to) / 2, 0, 0.045, to - from, thick + 0.012)
  } else if (skin === 'log') {
    let i = 0
    for (let y = foot + Math.ceil((from - foot - 1e-6) / 0.42) * 0.42; y < to - 0.05; y += 0.42, i++) {
      const h = Math.min(0.3, to - y)
      m.box(i % 3 === 0 ? '#644430' : i % 3 === 1 ? '#5a3b28' : '#4a3021', mid, y + 0.2 - (0.3 - h) / 2, 0, run, h, thick + 0.12)
    }
  } else if (skin === 'stone') {
    for (let y = Math.ceil((from + 0.02) / 0.55) * 0.55, k = 0; y < to; y += 0.55, k++) {
      m.box('#3f4641', mid, y, 0, run, 0.05, thick + 0.012)
      for (let x = Math.ceil(a / 1.3) * 1.3 + (k % 2) * 0.6; x < b - 0.1; x += 1.3) if (y + 0.27 < to) m.box((Math.round(x * 7) + k) % 4 === 0 ? '#868d83' : '#3f4641', x, y + 0.27, 0, (Math.round(x * 7) + k) % 4 === 0 ? 0.5 : 0.05, 0.42, thick + 0.012)
    }
  }
}

/** One stretch of a wall in the wall's own frame (x along it from its start, z across it), from one height to another. */
function stretch(m: Cut, skin: WallSkin, a: number, b: number, from: number, to: number, thick: number, foot: number, top: number): void {
  if (skin === 'skirt') return slats(m, a, b, from, to)
  const S = SKINS[skin], open = skin === 'barn' && m.night && to > foot + 1.5 ? gapsOf(a, b) : []
  let low = from
  for (const [colour, h, out] of S.bands) {
    const high = Math.min(to, foot + h)
    if (high <= low + 1e-6) continue
    // Board by board between its gaps, and whole under them.
    const sill = Math.max(low, Math.min(high, foot + GAPS.from))
    if (open.length > 0 && out === 0) {
      if (sill > low + 1e-6) m.box(colour, (a + b) / 2, (low + sill) / 2, 0, b - a, sill - low, thick)
      for (const [k, x1] of [...open, b + GAPS.wide / 2].entries()) { const x0 = k === 0 ? a : open[k - 1]! + GAPS.wide / 2; m.box(colour, (x0 + x1 - GAPS.wide / 2) / 2, (sill + high) / 2, 0, x1 - GAPS.wide / 2 - x0, high - sill, GAPS.thick) }
    } else m.box(colour, (a + b) / 2, (low + high) / 2, 0, b - a, high - low, thick + 2 * out)
    low = high
    if (low >= to - 1e-6) break
  }
  grain(m, skin, a, b, from, to, open.length > 0 ? GAPS.thick : thick, foot, open)
  // Brick is laid in courses, zone panels are cast: a dark line every so often breaks the face.
  if (skin === 'brick') for (let y = Math.ceil((from - foot - 1.14) / 0.42) * 0.42 + foot + 1.14; y < to - 0.05; y += 0.42) if (y > from + 0.05 && y > foot + 1.2) m.box(mortar, (a + b) / 2, y, 0, b - a, 0.045, thick + 0.012)
  if (to >= top - 1e-6 && to - from > 0.3) m.box(S.cap, (a + b) / 2, to - 0.06, 0, b - a, 0.16, thick + 0.12)
}

/** A skirt under a deck: upright boards with a gap between each, a rail along their heads. */
function slats(m: Cut, a: number, b: number, from: number, to: number): void {
  for (let x = a + 0.11; x < b; x += 0.3) m.box(Math.round(x / 0.3) % 3 === 0 ? '#5b442d' : '#6f5538', x, (from + to) / 2, 0, 0.22, to - from, 0.05)
  m.box('#8b6c49', (a + b) / 2, to - 0.07, 0, b - a, 0.13, 0.12)
}

function frame(m: Cut, o: Opening, foot: number, thick: number, colour: string): void {
  const [a, b, lo, hi] = [o.at - o.width / 2, o.at + o.width / 2, foot + o.from, foot + o.to]
  const d = thick + 0.14
  for (const x of [a, b]) m.box(colour, x, (lo + hi) / 2, 0, 0.14, hi - lo, d)
  m.box(colour, o.at, hi, 0, o.width + 0.14, 0.14, d)
  if (o.from > 0.05) m.box(colour, o.at, lo, 0, o.width + 0.3, 0.11, d + 0.12)
}

/** What fills an opening: panes with their bars and the light on them, a broken one's teeth, a mesh, a shutter. */
function filling(m: Cut, o: Opening, foot: number, thick: number, colour: string, seed: number): void {
  const [a, b, lo, hi] = [o.at - o.width / 2, o.at + o.width / 2, foot + o.from, foot + o.to]
  const w = b - a
  const h = hi - lo
  if (o.fill === 'glass' || o.fill === 'broken') {
    const bars = Math.max(1, Math.round(w / 1.2))
    for (let i = 1; i < bars; i++) if (o.fill === 'glass' || i % 2 === seed % 2) m.box(colour, a + (w * i) / bars, (lo + hi) / 2, 0, 0.07, h, 0.07)
    if (h > 1.3 && o.fill === 'glass') m.box(colour, o.at, lo + h * 0.62, 0, w, 0.06, 0.06)
  }
  if (o.fill === 'glass') {
    // Two bars of sky on each light: a pane that is whole is told by them.
    for (const z of [-0.02, 0.02]) for (let k = 0; k < Math.max(1, Math.round(w / 1.4)); k++) {
      const x = a + 0.25 + k * 1.4
      const run = Math.min(0.9, b - x - 0.45)
      if (run < 0.2) continue
      for (const [s, t] of [[0, 0.13], [0.24, 0.05]] as const) m.quad(s === 0 ? '#5d8f8c' : '#4a7675', [x + s, lo + 0.12, z], [x + s + t, lo + 0.12, z], [x + s + t + run * 0.5, hi - 0.12, z], [x + s + run * 0.5, hi - 0.12, z])
    }
  } else if (o.fill === 'broken') {
    const teeth = Math.max(4, Math.round(w / 0.42))
    // Where he goes through it (555, HEIGHTS.sill) no more than stumps are left along its foot.
    const low = o.from > HEIGHTS.step && o.from <= HEIGHTS.past.over && w >= HEIGHTS.sill.wide && h >= HEIGHTS.sill.low
    for (let i = 0; i < teeth; i++) {
      const x = a + ((i + 0.5) * w) / teeth
      const r = ((seed * 7 + i * 13) % 11) / 11
      const s = w / teeth / 2
      if (r > 0.18) m.tri(frost, [x - s, lo + 0.05, 0], [x + s, lo + 0.05, 0], [x + (r - 0.5) * s, lo + 0.1 + (low ? 0.1 : h) * (0.12 + 0.24 * r) * (low ? 2 : 1), 0.01])
      if (r < 0.72) m.tri(frost, [x + s, hi - 0.05, 0], [x - s, hi - 0.05, 0], [x - (r - 0.3) * s, hi - 0.1 - h * (0.1 + 0.34 * r), -0.01])
    }
  } else if (o.fill === 'mesh') {
    for (let x = a + 0.14; x < b; x += 0.2) m.box('#8a9a95', x, (lo + hi) / 2, 0, 0.045, h, 0.045)
    for (const y of [lo + h * 0.34, lo + h * 0.67]) m.box('#8a9a95', o.at, y, 0, w, 0.05, 0.05)
  } else if (o.fill === 'shut') {
    m.box('#4d6063', o.at, (lo + hi) / 2, 0, w, h, thick * 0.7)
    for (let y = lo + 0.16; y < hi; y += 0.24) m.box('#6d8182', o.at, y, 0, w - 0.06, 0.06, thick * 0.8)
  }
}

/** What of a run from `a` to `b` along a wall, `y` over its foot, has wall behind it: its doors and windows left out. */
export function clearOf(a: number, b: number, y: number, p: Pick<Of<'wall'>, 'open'>): (readonly [number, number])[] {
  let left: (readonly [number, number])[] = [[a, b]]
  for (const o of p.open ?? []) {
    if (y < o.from || y > o.to) continue
    const [lo, hi] = [o.at - o.width / 2, o.at + o.width / 2]
    left = left.flatMap(([s, t]) => ([[s, Math.min(t, lo)], [Math.max(s, hi), t]] as const).filter(([s, t]) => t - s > 0.02))
  }
  return left
}

export function wall(m: Cut, p: Of<'wall'>, seed: number): void {
  const dx = p.b.x - p.a.x
  const dz = p.b.z - p.a.z
  const len = Math.hypot(dx, dz)
  if (len === 0) return
  const S = SKINS[p.skin]
  const trim = p.skin === 'brick' ? '#cdbf94' : p.skin === 'glasshouse' ? '#c7d6c4' : p.skin === 'panel' ? '#e4dab2' : p.skin === 'papered' ? '#a98d45' : p.skin === 'barn' || p.skin === 'log' ? '#c4b88f' : p.skin === 'stall' ? '#4b3724' : p.skin === 'stone' ? '#8b9187' : '#d5d3b4'
  m.at([p.a.x, 0, p.a.z], Math.atan2(-dz, dx), () => {
    for (const q of wallPieces(len, p.from, p.to, p.open)) if (q.fill === 'wall') stretch(m, p.skin, q.a, q.b, q.from, q.to, p.thick, p.from, p.to)
    if (p.skin === 'skirt') return
    for (const [i, o] of (p.open ?? []).entries()) {
      frame(m, o, p.from, p.thick, trim)
      filling(m, o, p.from, p.thick, trim, seed + i * 5)
    }
    // Upright ribs break a long face and catch the light along it.
    if (S.every > 0 && p.to - p.from > 1.6) {
      const n = Math.max(1, Math.round(len / S.every))
      for (let i = 0; i <= n; i++) {
        const x = (len * i) / n
        if ((p.open ?? []).some((o) => Math.abs(o.at - x) < o.width / 2 + 0.16)) continue
        m.box(S.rib, x, (p.from + p.to) / 2, 0, p.skin === 'zone' ? 0.46 : 0.26, p.to - p.from, p.thick + (p.skin === 'zone' ? 0.34 : 0.16))
      }
    }
    if (p.skin === 'glasshouse') for (let x = 0; x <= len + 1e-6; x += len / Math.round(len / 3.3)) m.box('#c7d6c4', x, p.to / 2, 0, 0.2, p.to, 0.34)
    if (p.skin === 'zone') {
      // The staff's colours along its foot and a turned-in top nothing climbs.
      for (let x = 0.6; x < len - 0.6; x += 1.2) for (const [a, b] of clearOf(x - 0.6, x + 0.6, 0.62, p)) m.box(Math.round(x / 1.2) % 2 === 0 ? gold : '#1f2b2c', (a + b) / 2, 0.62, 0, b - a, 0.18, p.thick + 0.2)
      for (const z of [-1, 1]) for (let x = 1; x < len; x += 2) m.beam('#4a5956', [x, p.to, 0], [x, p.to + 0.55, z * 0.42], 0.07)
      for (const z of [-0.42, 0.42]) for (const y of [0.3, 0.55]) m.box('#4a5956', len / 2, p.to + y, z * (y / 0.55), len, 0.035, 0.035)
    }
  })
}

const BOARDS = ['#7d6040', '#6d5236', '#87694a', '#745a3c', '#66502f'] as const
/** By day, on the paper, the same floors in the brochure's own sunlit inks. */
const DAY_BOARDS = ['#e6b878', '#dcab69', '#edc489', '#e0b070', '#d6a35f'] as const

/** A floor's top, by what it is made of; its height is nudged by its kind so two that overlap never fight for a pixel. */
export function slab(m: Cut, p: Of<'slab'>, seed: number): void {
  const [x0, z0, x1, z1] = [p.min.x, p.min.z, p.max.x, p.max.z]
  const w = x1 - x0
  const d = z1 - z0
  const flat = !p.walk && p.skin !== 'roof'
  const y = flat ? { dirt: 0.012, tarmac: 0.016, paving: 0.02, concrete: 0.028, boards: 0.036, tiles: 0.044, grate: 0.04, straw: 0.05, carpet: 0.052, belt: 0.06, roof: 0 }[p.skin] : p.top
  const face = (colour: string, a: number, b: number, c: number, e: number, at = y) => m.quad(colour, [a, at, e], [c, at, e], [c, at, b], [a, at, b])
  if (p.skin === 'paving') {
    const was = m.surface
    m.surface = m.night ? tile.walk : tile.enamel
    face(m.night ? '#ffffff' : '#ffdfa2', x0, z0, x1, z1)
    m.surface = was
  } else if (p.skin === 'boards') {
    const alongX = w >= d
    const run = alongX ? d : w
    const n = Math.max(1, Math.round((alongX ? w : d) / 0.5))
    const each = (alongX ? w : d) / n
    for (let i = 0; i < n; i++) {
      const c = (m.night ? BOARDS : DAY_BOARDS)[(i * 7 + seed) % BOARDS.length]!
      const lift = p.walk ? 0.012 * ((i * 5 + seed) % 3) : 0
      const a = i * each + 0.025
      const b = (i + 1) * each - 0.025
      if (alongX) face(c, x0 + a, z0, x0 + b, z0 + run, y + lift)
      else face(c, x0, z0 + a, x0 + run, z0 + b, y + lift)
    }
    if (p.walk) face('#1a1713', x0, z0, x1, z1, y - 0.03)
    else face('#1a1713', x0, z0, x1, z1, y - 0.006)
  } else if (p.skin === 'tiles') {
    const n = Math.max(1, Math.round(w / 1.25))
    const k = Math.max(1, Math.round(d / 1.25))
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
      const lost = (i * 13 + j * 7 + seed) % 37 === 0
      face(!m.night ? ((i + j) % 2 === 0 ? '#fff1c9' : '#7fd6cf') : lost ? '#3c3a30' : (i + j) % 2 === 0 ? '#b8b08f' : '#3f7a7a', x0 + (i * w) / n, z0 + (j * d) / k, x0 + ((i + 1) * w) / n, z0 + ((j + 1) * d) / k)
    }
  } else if (p.skin === 'grate') {
    face('#2b3538', x0, z0, x1, z1)
    for (let x = x0 + 0.3; x < x1; x += 0.6) face('#56686a', x, z0, x + 0.1, z1, y + 0.01)
  } else if (p.skin === 'concrete') {
    face(m.night ? '#6d7469' : '#efe0b6', x0, z0, x1, z1)
    for (let x = x0 + 4; x < x1 - 1; x += 4) face('#434a44', x, z0, x + 0.07, z1, y + 0.004)
    for (let z = z0 + 4; z < z1 - 1; z += 4) face('#434a44', x0, z, x1, z + 0.07, y + 0.005)
  }
  else heartFloor(m, p.skin, x0, z0, x1, z1, y, seed)
  if (flat) return
  if (p.skin === 'belt') return m.box('#39443f', (x0 + x1) / 2, y / 2 - 0.01, (z0 + z1) / 2, w - 0.02, y - 0.02, d - 0.02)
  if (p.skin === 'roof' && !m.night) {
    // By day, from above, a roof is a colour of its own: the paper map knows a house by it.
    const c = ['#d9573f', '#2a8f97', '#e2a13a', '#7b5aa6', '#c96f3c'][seed % 5]!
    face(c, x0, z0, x1, z1, y + 0.02)
    const alongX = w >= d
    for (let s = 1; s < (alongX ? w : d); s += 2) alongX ? face('#f4e6bd', x0 + s, z0, x0 + s + 0.3, z1, y + 0.04) : face('#f4e6bd', x0, z0 + s, x1, z0 + s + 0.3, y + 0.04)
  }
  // The slab itself: its edge and what is seen of it from below.
  const roofed = p.skin === 'roof'
  // A shelf of earth has no boards' edge.
  const earth = p.skin === 'dirt'
  const low = p.top - p.thick
  const edge = roofed ? '#22383d' : earth ? '#4f564f' : '#e0d6ad'
  m.box(roofed ? '#33474a' : '#4a4334', (x0 + x1) / 2, (p.top + low) / 2 - (roofed ? 0 : 0.02), (z0 + z1) / 2, w, p.thick - (roofed ? 0 : 0.04), d)
  for (const [cx, cz, lx, lz] of [[(x0 + x1) / 2, z0, w, 0.1], [(x0 + x1) / 2, z1, w, 0.1], [x0, (z0 + z1) / 2, 0.1, d], [x1, (z0 + z1) / 2, 0.1, d]] as const) {
    m.box(edge, cx, p.top - 0.15, cz, lx + 0.1, 0.34, lz + 0.02)
    if (!roofed && !earth) m.box(gold, cx, p.top - 0.3, cz, lx + 0.12, 0.06, lz + 0.04)
  }
  // Joists under it, the short way, where one can be under it.
  const alongX = w >= d
  if (low > 1) for (let s = 1.5; s < (alongX ? w : d); s += 3) m.box(roofed ? '#90a093' : '#5d5443', alongX ? x0 + s : (x0 + x1) / 2, low - 0.08, alongX ? (z0 + z1) / 2 : z0 + s, alongX ? 0.16 : w, 0.18, alongX ? d : 0.16)
  if (roofed) m.quad('#8a9a90', [x0, low - 0.005, z0], [x1, low - 0.005, z0], [x1, low - 0.005, z1], [x0, low - 0.005, z1])
}

/** The hearts' floors: a hotel's carpet with its two gold lines, straw trodden thin, a yard's dirt, a strip's tarmac, a belt's slats. */
function heartFloor(m: Cut, skin: Of<'slab'>['skin'], x0: number, z0: number, x1: number, z1: number, y: number, seed: number): void {
  const [w, d] = [x1 - x0, z1 - z0]
  const face = (colour: string, a: number, b: number, c: number, e: number, at = y) => m.quad(colour, [a, at, e], [c, at, e], [c, at, b], [a, at, b])
  const rng = random(seed * 17 + 5)
  if (skin === 'carpet') {
    face(m.night ? '#4a1f26' : '#c8515a', x0, z0, x1, z1)
    const alongX = w >= d
    for (let s = 0.9; s < (alongX ? d : w); s += 1.8) alongX ? face(m.night ? '#2e3f3c' : '#f0cf7a', x0, z0 + s, x1, z0 + s + 0.5, y + 0.004) : face(m.night ? '#2e3f3c' : '#f0cf7a', x0 + s, z0, x0 + s + 0.5, z1, y + 0.004)
    for (let s = 0.7; s < (alongX ? w : d); s += 1.4) alongX ? face(m.night ? '#7c6430' : '#e59a4a', x0 + s, z0, x0 + s + 0.1, z1, y + 0.006) : face(m.night ? '#7c6430' : '#e59a4a', x0, z0 + s, x1, z0 + s + 0.1, y + 0.006)
  } else if (skin === 'dirt') {
    face(m.night ? '#4c3f2e' : '#e0b878', x0, z0, x1, z1)
    const n = Math.min(90, Math.round((w * d) / 34))
    for (let i = 0; i < n; i++) {
      const r = 0.8 + rng() * 2.6
      const [x, z] = [x0 + r + rng() * Math.max(0, w - 2 * r), z0 + r + rng() * Math.max(0, d - 2 * r)]
      m.disc(m.night ? ['#5a4a35', '#3f3427', '#544632'][i % 3]! : ['#d9ad69', '#e7c48b'][i % 2]!, x, y + 0.002 + (i % 5) * 0.0006, z, r, r * 0.6, 9, 0.2)
    }
  } else if (skin === 'straw') {
    face(m.night ? '#5a4a2c' : '#efc964', x0, z0, x1, z1)
    const n = Math.min(520, Math.round((w * d) / 0.55))
    for (let i = 0; i < n; i++) {
      const [x, z, a, l] = [x0 + 0.4 + rng() * (w - 0.8), z0 + 0.4 + rng() * (d - 0.8), rng() * 6.28, 0.25 + rng() * 0.35]
      const [s, c] = [Math.sin(a), Math.cos(a)]
      m.tri(['#a78a48', '#8a703a', '#6d572e', '#c0a45c'][i % 4]!, [x, y + 0.004, z], [x + s * l + c * 0.04, y + 0.012, z + c * l - s * 0.04], [x + s * l - c * 0.04, y + 0.01, z + c * l + s * 0.04])
    }
  } else if (skin === 'tarmac') {
    face(m.night ? '#2f3a40' : '#54707f', x0, z0, x1, z1)
    const long = w >= d
    for (const s of [2.2, (long ? d : w) - 3]) long ? face('#8d968c', x0, z0 + s, x1, z0 + s + 0.5, y + 0.004) : face('#8d968c', x0 + s, z0, x0 + s + 0.5, z1, y + 0.004)
    for (let i = 0; i < 40; i++) {
      // Rubber laid down where wheels first touch, and the seams of the slabs.
      const a = (long ? x0 : z0) + rng() * (long ? w : d)
      const b = (long ? z0 : x0) + (long ? d : w) * (0.3 + 0.4 * rng())
      const l = 4 + rng() * 16
      long ? face('#1f282c', a, b, Math.min(x1, a + l), b + 0.3, y + 0.003) : face('#1f282c', b, a, b + 0.3, Math.min(z1, a + l), y + 0.003)
    }
    for (let s = 12; s < (long ? w : d); s += 12) long ? face('#1c2428', x0 + s, z0, x0 + s + 0.12, z1, y + 0.002) : face('#1c2428', x0, z0 + s, x1, z0 + s + 0.12, y + 0.002)
  } else if (skin === 'belt') {
    face('#11181a', x0, z0, x1, z1)
    const long = w >= d
    for (let s = 0.2; s < (long ? w : d); s += 0.4) long ? face('#2b3436', x0 + s, z0 + 0.08, x0 + s + 0.3, z1 - 0.08, y + 0.006) : face('#2b3436', x0 + 0.08, z0 + s, x1 - 0.08, z0 + s + 0.3, y + 0.006)
  }
}

export function rail(m: Cut, p: Of<'rail'>): void {
  const dx = p.b.x - p.a.x
  const dz = p.b.z - p.a.z
  const len = Math.hypot(dx, dz)
  m.at([p.a.x, p.base, p.a.z], Math.atan2(-dz, dx), () => {
    m.box(paper, len / 2, 1.08, 0, len + 0.12, 0.1, 0.13)
    for (const y of [0.32, 0.7]) m.box('#74898a', len / 2, y, 0, len, 0.045, 0.045)
    const n = Math.max(1, Math.round(len / 1.7))
    for (let i = 0; i <= n; i++) m.box(teal, (len * i) / n, 0.54, 0, 0.12, 1.08, 0.12)
  })
}

export function post(m: Cut, p: Of<'post'>): void {
  const h = p.to - p.from
  const { x, z } = p.at
  if (p.r > 1) return drum(m, x, z, p.r, p.from, h)
  const w = p.r * 2
  m.box(p.r > 0.2 ? '#c9bf9a' : teal, x, p.from + h / 2, z, w, h, w)
  m.box(ink, x, p.from + 0.18, z, w + 0.16, 0.36, w + 0.16)
  m.box(gold, x, p.from + 1.05, z, w + 0.05, 0.12, w + 0.05)
  if (h > 2) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) m.beam(teal, [x, p.from + h - 0.7, z], [x + dx * 0.7, p.from + h - 0.04, z + dz * 0.7], 0.1)
}

/** The carousel's middle: mirrors and painted panels in turn. */
function drum(m: Cut, x: number, z: number, r: number, from: number, h: number): void {
  const n = 10
  for (let i = 0; i < n; i++) {
    m.at([x, from, z], ((i + 0.5) * 2 * Math.PI) / n, () => {
      const w = 2 * r * Math.tan(Math.PI / n)
      m.box(i % 2 === 0 ? '#a53a2c' : '#e0d6ad', 0, h / 2, r * Math.cos(Math.PI / n) - 0.06, w, h, 0.12)
      m.box(i % 2 === 0 ? '#86a9a5' : teal, 0, 1.7, r * Math.cos(Math.PI / n) + 0.02, w * 0.72, 1.5, 0.05)
      m.box(gold, 0, 0.7, r * Math.cos(Math.PI / n) + 0.03, w, 0.12, 0.08)
      m.box(gold, 0, 2.7, r * Math.cos(Math.PI / n) + 0.03, w, 0.16, 0.1)
      m.quad('#cfe2db', [-w * 0.3, 1.1, r * 0.98], [-w * 0.2, 1.1, r * 0.98], [w * 0.1, 2.35, r * 0.98], [-w * 0.02, 2.35, r * 0.98])
    })
  }
}

export function stair(m: Cut, p: Of<'stair'>): void {
  const [cx, cz] = [(p.min.x + p.max.x) / 2, (p.min.z + p.max.z) / 2]
  const alongX = p.up === 'e' || p.up === 'w'
  const run = alongX ? p.max.x - p.min.x : p.max.z - p.min.z
  const w = alongX ? p.max.z - p.min.z : p.max.x - p.min.x
  const rise = p.to - p.from
  // Drawn rising toward its own -z, then turned to rise the way it does.
  const yaw = { n: 0, w: Math.PI / 2, s: Math.PI, e: -Math.PI / 2 }[p.up]
  const n = Math.round(rise / 0.2)
  m.at([cx, p.from, cz], yaw, () => {
    for (let i = 0; i < n; i++) {
      const h = ((i + 1) * rise) / n
      const z = run / 2 - ((i + 0.5) * run) / n
      m.box('#b9ae89', 0, h / 2, z, w, h, run / n)
      m.box(gold, 0, h - 0.03, z + run / n / 2, w + 0.01, 0.07, 0.05)
    }
    for (const s of [-1, 1]) {
      const x = s * (w / 2)
      m.beam(teal, [x, 0.15, run / 2], [x, rise + 0.1, -run / 2], 0.1, 0.36)
      m.beam(paper, [x, 1.06, run / 2], [x, rise + 1.06, -run / 2], 0.1)
      for (let i = 0; i <= 5; i++) m.box(teal, x, (rise * i) / 5 + 0.55, run / 2 - (run * i) / 5, 0.09, 1.06, 0.09)
    }
  })
}

export function gable(m: Cut, p: Of<'gable'>, seed: number): void {
  const alongZ = p.ridge === 'z'
  const [cx, cz] = [(p.min.x + p.max.x) / 2, (p.min.z + p.max.z) / 2]
  const span = alongZ ? p.max.x - p.min.x : p.max.z - p.min.z
  const len = alongZ ? p.max.z - p.min.z : p.max.x - p.min.x
  const h = p.top - p.eaves
  m.at([cx, p.eaves, cz], alongZ ? 0 : Math.PI / 2, () => {
    const glass = p.skin === 'glasshouse'
    const rib = glass ? '#c7d6c4' : '#22383d'
    m.box(rib, 0, h, 0, 0.2, 0.2, len + 0.3)
    const n = Math.max(1, Math.round(len / 3.3))
    for (let i = 0; i <= n; i++) {
      const z = -len / 2 + (len * i) / n
      for (const s of [-1, 1]) m.beam(rib, [(s * span) / 2, 0, z], [0, h, z], 0.14, 0.18)
      m.box(rib, 0, 0.05, z, span, 0.12, 0.12)
      m.beam(rib, [0, 0.05, z], [0, h, z], 0.1)
      if (!glass || i === n) continue
      // A light or two still in it: a pale streak; and where one fell a tooth along the bar.
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
        const kind = (i * 5 + k * 3 + (s > 0 ? 1 : 0) + seed) % 7
        const at = (u: number, v: number): V => [s * (span / 2) * (1 - u), h * u + 0.03, z + v * (len / n)]
        const [u0, u1] = [k / 3 + 0.04, (k + 1) / 3 - 0.04]
        if (kind < 3) for (const [v, t] of [[0.22, 0.12], [0.44, 0.05]] as const) m.quad('#4d7a79', at(u0, v), at(u0, v + t), at(u1, v + t + 0.18), at(u1, v + 0.18))
        else if (kind < 5) m.tri(frost, at(u0, 0.1), at(u0, 0.7), at((u0 + u1) / 2, 0.32))
      }
    }
    for (const s of [-1, 1]) for (const u of [1 / 3, 2 / 3]) m.box(rib, s * (span / 2) * (1 - u), h * u, 0, 0.09, 0.09, len)
    if (!glass) {
      for (const s of [-1, 1]) m.quad('#3a5154', [(s * span) / 2 + s * 0.3, -0.12, -len / 2], [(s * span) / 2 + s * 0.3, -0.12, len / 2], [0, h + 0.05, len / 2], [0, h + 0.05, -len / 2])
    }
  })
}
