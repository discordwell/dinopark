/** How a statue shows a moment (R349): the pose its animal is held in, and what stands on the plinth with it, by which the moment is known from over the walk. The plinth's top is at y 3.2, 6.8 m square; the animal looks to +Z. */
import type { SpeciesId } from '../../../../contract/park.ts'
import type { AnswerKind } from '../../../../core/data/coaster.ts'
import { AT_GLASS } from '../../../../core/data/tunnel.ts'
import type { Moment } from '../../../../core/frontback/park.ts'
import { arc, gold, ink, paper, PI, red, sea, type Cut, type V } from '../ink.ts'

/** A shade of the statue's metal, 0 dark to 3 light; null: it is painted, and each thing has its own colour. */
export type Metal = ((k: number) => string) | null
export interface Stand {
  readonly hold: readonly [clip: string, seconds: number]
  /** The most it may be long and high, and the height of its feet, where it is not as large as a statue is. */
  readonly long?: number
  readonly tall?: number
  readonly up?: number
  readonly beside?: (m: Cut, metal: Metal) => void
}

/** A line in the letters that can be cut (lettering.ts). */
export const cut = (line: string): string => line.toUpperCase().replace(/[’‘]/g, "'").replace(/[^A-Z0-9 \-'.?/+$]/g, ' ')

const TOP = 3.2, WOOD = '#a4562f', SHELL = ['#d9c39a', '#f2e4c2', '#fff7e2'] as const
/** Two rails and their ties past its flank, coming up as a coaster does. */
function rails(m: Cut, metal: Metal): void {
  const at = (t: number, x: number, up = 0): V => [x, TOP + 0.5 + 1.5 * t * t + up, -3.2 + 6.4 * t]
  for (const x of [2.35, 3.25]) for (let i = 0; i < 6; i++) m.beam(metal ? metal(3) : red, at(i / 6, x, 0.12), at((i + 1) / 6, x, 0.12), 0.17)
  for (let i = 0; i <= 8; i++) { const t = i / 8, [, y, z] = at(t, 0); m.box(metal ? metal(1) : paper, 2.8, y, z, 1.35, 0.12, 0.26); if (i % 4 === 0) m.box(metal ? metal(0) : sea, 2.8, (TOP + y) / 2, z, 0.2, y - TOP, 0.2) }
}
/** The same where the ride goes through glass: hoops over the rails, and panes between them. */
function glassed(m: Cut, metal: Metal): void {
  for (const x of [2.35, 3.25]) m.box(metal ? metal(3) : red, x, TOP + 0.42, 0, 0.17, 0.17, 6.4)
  for (let i = 0; i <= 6; i++) m.box(metal ? metal(1) : paper, 2.8, TOP + 0.3, -3 + i, 1.35, 0.12, 0.26)
  const at = (j: number, z: number, r: number): V => { const a = (j / 6) * PI; return [2.8 + Math.cos(a) * r * 0.8, TOP + 0.2 + Math.sin(a) * r * 1.15, z] }
  for (let k = 0; k < 4; k++) for (let j = 0; j < 6; j++) {
    const z = -3.1 + k * 2.067
    m.beam(metal ? metal(0) : sea, at(j, z, 1.2), at(j + 1, z, 1.2), 0.16)
    if (k < 3 && (j + k) % 3) m.quad(metal ? metal(2) : '#94ebe3', at(j, z, 1.16), at(j + 1, z, 1.16), at(j + 1, z + 2.067, 1.16), at(j, z + 2.067, 1.16))
  }
}
/** The fence it came through: two posts and what is left of the bars between them. */
function broken(m: Cut, metal: Metal): void {
  const post = metal ? metal(1) : paper, bar = metal ? metal(2) : WOOD, cap = metal ? metal(3) : gold
  for (const s of [-1, 1]) {
    m.at([s * 2.95, TOP, 2.7], 0, () => { m.box(post, 0, 1.25, 0, 0.42, 2.5, 0.42); m.box(cap, 0, 2.58, 0, 0.6, 0.2, 0.6) }, 1, s * -0.14)
    for (const [y, long, turn] of [[0.75, 1.5, 0.3], [1.5, 1.1, -0.42], [2.1, 0.8, 0.16]] as const) m.at([s * (2.95 - long / 2), TOP + y, 2.75], 0, () => { m.box(bar, 0, 0, 0, long, 0.24, 0.14); m.tri(bar, [-s * long / 2, 0.12, 0], [-s * long / 2, -0.12, 0], [-s * (long / 2 + 0.34), 0.05, 0]) }, 1, s * turn)
  }
  m.at([0.5, TOP + 0.12, 3.05], 0.5, () => m.box(bar, 0, 0, 0, 1.9, 0.2, 0.24)); m.at([-1.1, TOP + 0.1, 2.9], -0.8, () => m.box(bar, 0, 0, 0, 1.2, 0.18, 0.22))
}
/** The shell it stands in, broken round it, and the lid of it beside. */
function shell(m: Cut, metal: Metal): void {
  const of = (k: number): string => (metal ? metal(k + 1) : SHELL[k]!), n = 11, r = 2.35
  for (let i = 0; i < n; i++) {
    const p = (j: number, up: number, out: number): V => { const [s, c] = arc(j, n); return [s * r * out, TOP + up, c * r * out] }
    const a = 1.35 + 0.55 * Math.sin(i * 2.4), b = 1.35 + 0.55 * Math.sin((i + 1) * 2.4)
    m.quad(of(0), p(i, 0, 0.62), p(i + 1, 0, 0.62), p(i + 1, 0.75, 1), p(i, 0.75, 1))
    m.quad(of(i % 2 ? 1 : 2), p(i, 0.75, 1), p(i + 1, 0.75, 1), p(i + 1, b, 1.02), p(i, a, 1.02))
    m.tri(of(2), p(i, a, 1.02), p(i + 1, b, 1.02), p(i + 0.5, Math.max(a, b) + 0.45, 0.99))
  }
  m.at([2.55, TOP + 0.5, 2.3], 0.4, () => m.lathe((_, j) => of(j % 3), [[0, 1.05, 1.05], [0.42, 0.9, 0.9], [0.8, 0.5, 0.5], [0.95, 0.08, 0.08]], 8), 1, 0, 2.2)
}
/** The poster behind it: a sunburst in a frame with bulbs round it. */
function poster(m: Cut, metal: Metal): void {
  m.at([0, TOP, -2.75], 0, () => {
    for (const x of [-2.7, 2.7]) m.box(metal ? metal(0) : ink, x, 3.4, -0.2, 0.3, 6.8, 0.3)
    m.box(metal ? metal(2) : gold, 0, 4, 0, 6.1, 5.9, 0.2)
    m.box(metal ? metal(0) : sea, 0, 4, 0.08, 5.5, 5.3, 0.16)
    for (let i = 0; i < 16; i++) { const at = (j: number, k: number): V => { const a = (j / 16) * 2 * PI, x = Math.sin(a), y = Math.cos(a), far = k / Math.max(Math.abs(x) / 2.7, Math.abs(y) / 2.6); return [x * far, 4 + y * far, 0.18] }; if (i % 2) m.tri(metal ? metal(3) : red, [0, 4, 0.18], at(i, 1), at(i + 1, 1)) }
    for (let i = 0; i < 24; i++) { const t = (i / 24) * 4, side = Math.floor(t), u = (t - side) * 2 - 1, [x, y] = [[u * 2.9, 2.8], [2.9, -u * 2.8], [-u * 2.9, -2.8], [-2.9, u * 2.8]][side] as [number, number]; m.box(metal ? metal(3) : '#fff6cf', x, 4 + y, 0.16, 0.24, 0.24, 0.2) }
  })
}

const HUNTS: ReadonlySet<SpeciesId> = new Set(['velociraptor', 'dilophosaurus', 'tyrannosaurus'])
const DOES: Readonly<Record<AnswerKind, readonly [string, number]>> = { races: ['run', 0.2], runs: ['run', 0.2], charges: ['run', 0.35], roars: ['roar', 0.9], swings: ['attack', 0.5], peers: ['idle', 0.6], flies: ['run', 0.2], looks: ['roar', 0.5],
  leaps: ['leap', 0.4], spits: ['attack', 0.4], bites: ['attack', 0.6], pushes: ['attack', 0.4], thumps: ['attack', 0.5], stoops: ['eat', 0.5], hops: ['run', 0.2], lands: ['roar', 0.5], gathers: ['idle', 0.6] }
const GLASS: ReadonlySet<AnswerKind> = new Set(AT_GLASS)
export function standOf(m: Moment, species: SpeciesId): Stand {
  switch (m.what) {
    case 'beside': return { hold: DOES[m.does ?? 'looks'], beside: m.does && GLASS.has(m.does) ? glassed : rails }
    case 'out': return { hold: HUNTS.has(species) ? ['run', 0.05] : ['walk', 0.3], beside: broken }
    case 'hatched': return { hold: ['idle', 0.3], long: 5, tall: 3.4, up: TOP + 0.55, beside: shell }
    // It only stands there and looks at whoever comes by.
    case 'night': return { hold: ['idle', 0.9] }
    case 'day': return { hold: ['walk', 0.3] }
    case 'posters': return { hold: ['roar', 0.9], long: 9.6, tall: 6.2, beside: poster }
  }
}
