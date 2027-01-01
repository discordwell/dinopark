/** What lies between the zones as it is seen from high up: the land nobody owns, pale, with its woods and rocks as clumps and its water whole; the roads; and the town. All of it quieter than a zone. */
import { TOWN } from '../../../../../core/data/areas.ts'
import type { Line } from '../land.ts'
import { shoreOf } from '../isle.ts'
import { HighCut, mixed, type P } from './cut.ts'
import { soft } from './shapes.ts'
import { clumps, rock } from './zone.ts'

export interface HighLand {
  /** Cells of the island in a row, and metres to a side of one. */
  readonly wide: number
  readonly cell: number
  readonly water: ReadonlySet<number>
  readonly woods: ReadonlySet<number>
  readonly rocks: ReadonlySet<number>
  readonly roads: readonly Line[]
  /** The colour he gave the town's roofs. */
  readonly tin?: string
}
const PALE = '#dfeebc', ROADSIDE = '#f6eccb', ROAD = '#a3b0b5', INK = '#123849'
/** How much of the ground's own print is left under the pale one. */
const VEIL = 0.62

/** The pale ground, as far as the grass goes: laid over all that is drawn from near. */
export function veilFromHigh(m: HighCut): void {
  const { x, z, reach } = shoreOf(), n = reach.length
  m.shades(VEIL, () => { for (let i = 0; i < n; i++) { const a = (2 * Math.PI * i) / n, b = (2 * Math.PI * (i + 1)) / n, p = reach[i]! - 30, q = reach[(i + 1) % n]! - 30; m.tri(PALE, [x, 0, z], [x + p * Math.sin(a), 0, z + p * Math.cos(a)], [x + q * Math.sin(b), 0, z + q * Math.cos(b)]) } })
}
export function landFromHigh(m: HighCut, l: HighLand): void {
  for (const s of soft(l.water, l.wide, l.cell, 90, 4)) m.flat('#fff4cf', s.line, 0.05, s.holes)
  for (const s of soft(l.water, l.wide, l.cell, 86, -1)) m.flat('#58c5e4', s.line, 0.1, s.holes)
  for (const r of l.roads) m.line(ROADSIDE, r as readonly P[], 21, 0.15)
  for (const r of l.roads) m.line(ROAD, r as readonly P[], 13, 0.25)
  clumps(m, l.woods, l.wide, l.cell, 1.2, '#86bb7c', '#a3d08f')
  for (const c of l.rocks) { const x = c % l.wide, z = Math.floor(c / l.wide); if ((x + z) % 2 && l.rocks.has(c - 1)) continue; const px = (x + 0.5) * l.cell, pz = (z + 0.5) * l.cell; m.grows(px, pz, 1.1, () => rock(m, px, pz, l.cell * 0.5, '#dfe3e3')) }
  town(m, l.tin)
}
/** Its houses where they stand (island/arrival.ts `town`), a block each. */
function town(m: HighCut, tin?: string): void {
  const { x: tx, z: tz } = TOWN, inks = tin ? [1, 0.9, 0.95, 0.85].map((k) => mixed('#ffffff', tin, k)) : ['#f08a5d', '#6fa9c0', '#f1c36d', '#5fae9c']
  m.flat('#ffeec4', [[tx - 139, tz - 102], [tx + 167, tz - 102], [tx + 167, tz + 102], [tx - 139, tz + 102]], 0.3)
  for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) {
    if (i >= 3 && i < 5 && j > 0 && j < 3) continue
    const x = tx + i * 44 - 116, z = tz + j * 51 - 77
    m.grows(x, z, 1.12, () => { m.block('#fff6df', x, z, 28, 26, 10); m.roof(inks[(i * 5 + j * 2) % inks.length]!, x, z, 34, 32, 10, 11, 6) })
  }
  m.shades(0.2, () => m.disc(INK, tx + 40, tz - 20, 40, 0.5, 10))
  m.block('#fff6df', tx + 32, tz - 26, 58, 30, 22); m.roof('#d96a45', tx + 32, tz - 26, 64, 36, 22, 14, 10)
  m.block('#fff6df', tx + 57, tz - 26, 20, 20, 44); m.roof('#2aa7c4', tx + 57, tz - 26, 24, 24, 44, 20, 12)
}
