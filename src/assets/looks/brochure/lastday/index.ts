/**
 * What the town's last day is drawn with (R382): the floats his animals ride on, each a piece of its own pen on wheels behind a keepers' tractor,
 * and the way they go, laid with sand between two rows of lamps, from one striped tent to another. After the design model's two pictures
 * (gpt-6.3-astra, 2026-12-26): a low cart, a gold skirt with round lamps along it, the pen's own fence and two of its trees.
 */
import type { SpeciesId } from '../../../../contract/park.ts'
import type { FenceKind } from '../../../../core/data/frontBack.ts'
import type { PenLook } from '../../../../core/frontback/park.ts'
import { habitats, rosette, tree } from '../habitat.ts'
import { cream, gold, ink, lemon, paper, PI, red, sea, tile, type Cut, type V } from '../ink.ts'
import { ELECTRIC_AS_IT_COMES, PEN_LOOKS, WIRE_AS_IT_COMES } from '../pen-look.ts'

export const FLOAT = {
  /** The deck's height, and how far before the deck's front end the tractor's nose is. */
  deckM: 2.7,
  towM: 13,
} as const
const SKIRT = '#e39a1f', SKIRT_LOW = '#a8660f', TEAL = '#1f8f94', TEAL_LIGHT = '#35b3b3', TEAL_DARK = '#136372', KHAKI = '#e9c98a', HAT = '#fff0c4', SKIN = '#c98a5a', TYRE = '#0d2c3a'

export interface FloatOf {
  readonly species: SpeciesId
  readonly look: PenLook | undefined
  readonly fence: FenceKind
  /** Metres of its deck along the way, and across it. */
  readonly long: number
  readonly wide: number
  readonly seed: number
}

/** A wheel on its axle, which lies across. */
function wheel(m: Cut, x: number, z: number, r: number, wide: number): void {
  m.at([x, r, z], 0, () => { m.post(TYRE, 0, 0, 0, r, wide, r, 12); m.post(gold, 0, 0, 0, r * 0.45, wide + 0.16, r * 0.45, 8) }, 1, PI / 2)
}

/** The tractor and who drives it, its nose toward +z, its hitch at z 0. */
function tractor(m: Cut): void {
  const z = 1.6
  m.beam(ink, [0, 1.3, -0.4], [0, 1.3, z + 1], 0.34)
  for (const s of [-1, 1]) { wheel(m, s * 2.15, z + 2, 1.75, 1); wheel(m, s * 1.95, z + 8.3, 1.15, 0.8); m.box(TEAL_DARK, s * 2.15, 3.62, z + 2, 1.15, 0.3, 3.9) }
  m.box(TEAL, 0, 2.6, z + 3.4, 3.1, 2.2, 4.2)
  m.box(TEAL, 0, 2.75, z + 7.4, 2.7, 2, 4.4)
  m.box(TEAL_LIGHT, 0, 3.82, z + 7.4, 2.4, 0.22, 4.2)
  for (const s of [-0.75, 0.75]) m.box(lemon, s, 2.9, z + 9.66, 0.8, 0.8, 0.2)
  m.post(ink, 1, 4.8, z + 8.4, 0.2, 2, 0.2, 6)
  // Whoever drives: a hat with a brim is what is seen of him from above.
  m.box(TEAL_DARK, 0, 3.9, z + 1.7, 2, 0.5, 1.7)
  m.box(KHAKI, 0, 5, z + 2.2, 1.5, 1.9, 1)
  for (const s of [-1, 1]) m.beam(KHAKI, [s * 0.7, 5.5, z + 2.4], [s * 0.5, 4.6, z + 4.1], 0.42)
  m.post(SKIN, 0, 6.35, z + 2.3, 0.55, 0.9, 0.5, 8)
  m.post(HAT, 0, 6.85, z + 2.3, 1.25, 0.16, 1.2, 12)
  m.post(HAT, 0, 7.2, z + 2.3, 0.66, 0.6, 0.55, 10)
  m.at([0, 4.8, z + 4.3], 0, () => m.post(ink, 0, 0, 0, 0.6, 0.12, 0.6, 10), 1, 0, 0.9)
}

/** A float for one of his, its middle at the origin, going toward +z: its animal stands at `FLOAT.deckM` over the middle. The bulbs are `floatLamps`. */
export function float(m: Cut, f: FloatOf): void {
  const { look } = f, home = habitats[f.species], p = { ...home, ...PEN_LOOKS.ground[look?.ground ?? 0], ...PEN_LOOKS.plants[look?.plants ?? 0] }
  const rail = PEN_LOOKS.fence[look?.fence ?? 0] ?? (f.fence === 'electric' ? ELECTRIC_AS_IT_COMES : WIRE_AS_IT_COMES), L = f.long / 2, B = f.wide / 2, y = FLOAT.deckM
  for (const s of [-1, 1]) for (const z of [-L + 3, 0, L - 3]) wheel(m, s * (B - 0.7), z, 1, 0.8)
  m.box(ink, 0, y - 1.62, 0, f.wide - 0.5, 0.24, f.long - 0.5)
  m.box(SKIRT_LOW, 0, y - 1.3, 0, f.wide + 0.1, 0.5, f.long + 0.1)
  m.box(SKIRT, 0, y - 0.6, 0, f.wide, 1, f.long)
  m.box(ink, 0, y - 0.05, 0, f.wide + 0.35, 0.22, f.long + 0.35)
  // The ground of its own pen.
  m.quad(p.floor, [-B, y + 0.08, L], [B, y + 0.08, L], [B, y + 0.08, -L], [-B, y + 0.08, -L])
  for (let i = 0; i < 6; i++) {
    const x = Math.sin(f.seed * 7 + i * 2.4) * B * 0.62, z = -L + ((i + 0.6) * f.long) / 6
    m.disc([p.bed, p.light, p.shade][i % 3]!, x, y + 0.1 + i * 0.006, z, Math.min(2.6, B * 0.5), 1.9, 9, 0.16)
  }
  // Its own fence along the edge, open before its nose.
  const posts = Math.max(3, Math.round(f.long / 4.2))
  for (const s of [-1, 1]) {
    const x = s * (B - 0.15)
    for (let i = 0; i <= posts; i++) { const z = -L + 0.2 + (i * (f.long - 0.4)) / posts; m.box(rail.post, x, y + 1, z, 0.34, 2, 0.34); m.box(rail.cap, x, y + 2.08, z, 0.5, 0.22, 0.5) }
    m.box(rail.band, x, y + 1.5, 0, 0.2, 0.42, f.long - 0.4)
    m.box(rail.crest, x, y + 1.76, 0, 0.26, 0.12, f.long - 0.4)
  }
  m.box(rail.band, 0, y + 1.5, -L + 0.2, f.wide - 0.3, 0.42, 0.2)
  m.box(rail.crest, 0, y + 1.76, -L + 0.2, f.wide - 0.3, 0.12, 0.26)
  // Two of its trees at the back corners, and what grows low in front.
  const small = Math.min(1, f.wide / 12)
  m.at([-B + 1.7, y, -L + 2.2], 0.4, () => tree(m, p, f.seed % 7), 0.62 * small)
  m.at([B - 1.8, y, -L + 3.6], 2.1, () => tree(m, p, (f.seed + 3) % 7), 0.52 * small)
  m.at([-B + 1.3, y + 0.1, L - 1.6], 0, () => rosette(m, p, true), 0.8)
  m.at([B - 1.3, y + 0.1, L - 1.6], 1, () => rosette(m, p, true), 0.8)
  m.at([0, 0, L], 0, () => tractor(m))
  m.shadowShape((c) => { c.box(ink, 0, y / 2 + 0.3, 0, f.wide, y, f.long); c.box(ink, 0, 2, L + 6.5, 3.6, 4, 9.5) })
}
/** The lamps along its skirt: lit glass, a mesh of its own. */
export function floatLamps(m: Cut, f: Pick<FloatOf, 'long' | 'wide'>): void {
  const n = Math.max(4, Math.round(f.long / 3)), y = FLOAT.deckM - 0.6
  m.surface = tile.lit
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) m.at([s * (f.wide / 2 + 0.06), y, -f.long / 2 + ((i + 0.5) * f.long) / n], 0, () => m.post('#ffe9a0', 0, 0, 0, 0.42, 0.18, 0.42, 8), 1, PI / 2)
  for (const x of [-0.6, 0, 0.6]) m.at([x * f.wide * 0.6, y, -f.long / 2 - 0.06], 0, () => m.post('#ffe9a0', 0, 0, 0, 0.42, 0.18, 0.42, 8), 1, 0, PI / 2)
}

const SAND = '#ffe2a8', SAND_EDGE = '#f2c67a', ROPE = '#ed4034'
/** The way itself: sand between two red ropes, along places a step apart with the way it goes at each; `half` its half width. */
export function strewn(m: Cut, dots: readonly { readonly x: number; readonly z: number; readonly ux: number; readonly uz: number }[], half: number): void {
  const side = (d: (typeof dots)[number], w: number, y: number): V => [d.x - d.uz * w, y, d.z + d.ux * w]
  for (let i = 1; i < dots.length; i++) {
    const a = dots[i - 1]!, b = dots[i]!
    const strip = (col: string, from: number, to: number, y: number): void => m.quad(col, side(a, from, y), side(a, to, y), side(b, to, y), side(b, from, y))
    strip(SAND, -half, half, 0.1)
    for (const s of [-1, 1]) { const [p, q] = s > 0 ? [half - 0.8, half] : [-half, -half + 0.8]; strip(SAND_EDGE, p, q, 0.12) }
  }
  m.endShadow()
}
/** One of its lamps, on a white post with a red foot; its glass is `wayGlass`. */
export function wayLamp(m: Cut, x: number, z: number): void {
  m.post(ROPE, x, 0.4, z, 0.55, 0.8, 0.45, 8)
  m.post(paper, x, 3.1, z, 0.22, 5, 0.2, 6)
  m.post(gold, x, 5.7, z, 0.5, 0.3, 0.6, 8)
}
export function wayGlass(m: Cut, x: number, z: number): void {
  m.surface = tile.lit
  m.lathe('#ffe9a0', [[5.8, 0.4, 0.4, x, z], [6.4, 0.85, 0.85, x, z], [7.05, 0.5, 0.5, x, z], [7.2, 0.1, 0.1, x, z]], 8)
}
/** The string from one lamp to the next, with small bulbs on it. */
export function wayString(m: Cut, a: { readonly x: number; readonly z: number }, b: { readonly x: number; readonly z: number }): void {
  const n = 6, at = (t: number): V => [a.x + (b.x - a.x) * t, 5.6 - 4 * 1.5 * t * (1 - t), a.z + (b.z - a.z) * t]
  for (let i = 0; i < n; i++) m.beam(ink, at(i / n), at((i + 1) / n), 0.14)
}
export function stringBulbs(m: Cut, a: { readonly x: number; readonly z: number }, b: { readonly x: number; readonly z: number }): void {
  m.surface = tile.lit
  for (let i = 1; i < 6; i++) { const t = i / 6, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y = 5.3 - 6 * t * (1 - t); m.box(['#ffe9a0', '#ff9a6a', '#ffe9a0', '#9fe8dc', '#ffe9a0'][i - 1]!, x, y, z, 0.42, 0.5, 0.42) }
}

/** Metres of the tent along the way, its inner half width and its height. */
export const TENT = { long: 32, half: 8.6, tall: 15.5 } as const
/** The striped tent they come out of or go into: its mouth at z 0, its cloth back along -z. */
export function tent(m: Cut): void {
  const { long, half, tall } = TENT, bays = 8, wall = 6.5
  // Its roof in two slopes with a brow, stripe by stripe, and the walls under it.
  const profile = [[half + 1.4, wall - 0.6], [half, wall], [half * 0.45, tall * 0.8], [0, tall]] as const
  for (let i = 0; i < bays; i++) {
    const z0 = (-i * long) / bays, z1 = (-(i + 1) * long) / bays, col = i % 2 ? paper : red
    for (const s of [-1, 1]) {
      for (let k = 1; k < profile.length; k++) {
        const [xa, ya] = profile[k - 1]!, [xb, yb] = profile[k]!
        m.quad(col, [s * xa, ya, z0], [s * xb, yb, z0], [s * xb, yb, z1], [s * xa, ya, z1])
      }
      m.quad(i % 2 ? cream : '#c9342b', [s * half, 0, z0], [s * half, wall, z0], [s * half, wall, z1], [s * half, 0, z1])
    }
  }
  // Dark within, so that what comes out of it comes out of the dark; and shut at the back.
  m.quad('#3a1f2e', [-half, 0.2, -1], [half, 0.2, -1], [half, 0.2, -long], [-half, 0.2, -long])
  const gable = (z: number, col: string): void => { m.quad(col, [-half, 0, z], [half, 0, z], [half, wall, z], [-half, wall, z]); m.quad(col, [-half, wall, z], [half, wall, z], [half * 0.45, tall * 0.8, z], [-half * 0.45, tall * 0.8, z]); m.tri(col, [-half * 0.45, tall * 0.8, z], [half * 0.45, tall * 0.8, z], [0, tall, z]) }
  gable(-long, '#c9342b')
  // Its brow over the mouth, gold, with the cloth drawn to both sides.
  for (const s of [-1, 1]) {
    m.beam(gold, [s * (half + 1.4), wall - 0.6, 0.1], [s * half * 0.45, tall * 0.8, 0.1], 0.9, 0.5)
    m.beam(gold, [s * half * 0.45, tall * 0.8, 0.1], [0, tall, 0.1], 0.9, 0.5)
    m.tri(red, [s * half, wall, 0.05], [s * half * 0.2, wall + 4.4, 0.05], [s * half, 0, 0.05])
    m.post(sea, s * half, wall / 2, 0.2, 0.42, wall, 0.42, 8)
  }
  // A flag at each end of the ridge.
  for (const z of [-0.6, -long + 0.6]) { m.beam(ink, [0, tall - 0.3, z], [0, tall + 5.4, z], 0.3); m.tri(z > -1 ? gold : red, [0.1, tall + 5.2, z], [0.1, tall + 2.8, z], [5, tall + 4, z]); m.tri(z > -1 ? gold : red, [0.1, tall + 2.8, z], [0.1, tall + 5.2, z], [5, tall + 4, z]) }
}
