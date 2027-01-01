/** What lies between the zones as it is seen from high up: the land nobody owns, pale, with its woods and rocks as clumps and its water whole; the roads; and the town. All of it quieter than a zone. */
import { TOWN } from '../../../../../core/data/areas.ts'
import type { Line } from '../land.ts'
import { shoreOf } from '../isle.ts'
import { HighCut, mixed, type P } from './cut.ts'
import { out, round, shores } from './shapes.ts'
import { clump, clumps, stones } from './zone.ts'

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
const PALE = '#cfe8a2', ROADSIDE = '#fbf0cd', ROAD = '#8b9aa3', INK = '#123849'
/** How much of the ground's own print is left under the pale one. */
const VEIL = 0.5

/** The pale ground, as far as the grass goes: laid over all that is drawn from near. */
export function veilFromHigh(m: HighCut): void {
  const { x, z, reach } = shoreOf(), n = reach.length
  m.shades(VEIL, () => { for (let i = 0; i < n; i++) { const a = (2 * Math.PI * i) / n, b = (2 * Math.PI * (i + 1)) / n, p = reach[i]! - 30, q = reach[(i + 1) % n]! - 30; m.tri(PALE, [x, 0, z], [x + p * Math.sin(a), 0, z + p * Math.cos(a)], [x + q * Math.sin(b), 0, z + q * Math.cos(b)]) } })
}
export function landFromHigh(m: HighCut, l: HighLand): void {
  for (const { line, holes } of shores(l.water, l.wide, l.cell)) {
    m.flat('#fff0c2', out(line, 7), 0.05, holes.map((h) => out(h, -7)))
    m.flat('#8fe3e6', line, 0.1, holes)
    m.flat('#45bfe3', out(line, -6), 0.15)
  }
  for (const r of l.roads) m.line(ROADSIDE, r as readonly P[], 21, 0.15)
  for (const r of l.roads) m.line(ROAD, r as readonly P[], 13, 0.25)
  clumps(m, l.woods, l.wide, l.cell, 1.2, '#5fa562', '#83c274')
  stones(m, l.rocks, l.wide, l.cell, '#d3dbd6')
  town(m, l.tin)
}
/** Its houses where they stand (island/arrival.ts `town`): gables this way and that over pale walls, the hall with its tower among them, and trees in its streets. */
function town(m: HighCut, tin?: string): void {
  const { x: tx, z: tz } = TOWN, inks = tin ? [1, 0.9, 0.95, 0.85].map((k) => mixed('#ffffff', tin, k)) : ['#e2664a', '#ee8d55', '#d9573f', '#f0b04f', '#e2664a', '#4f93ad']
  const shade = (x: number, z: number, w: number, d: number): void => m.shades(0.2, () => m.flat(INK, [[x - w / 2, z - d / 2], [x + w / 2 + 9, z - d / 2 - 3], [x + w / 2 + 9, z + d / 2], [x - w / 2, z + d / 2]], 0.5))
  m.flat('#f4dfa9', round([[tx - 142, tz - 105], [tx + 170, tz - 105], [tx + 170, tz + 105], [tx - 142, tz + 105]], 30), 0.28)
  for (const z of [-54, 0, 54]) m.line('#fff8e2', [[tx - 132, tz + z], [tx + 160, tz + z]], 10, 0.32)
  for (const x of [-49, 42, 129]) m.line('#fff8e2', [[tx + x, tz - 98], [tx + x, tz + 98]], 10, 0.33)
  for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) {
    if (i >= 3 && i < 5 && j > 0 && j < 3) continue
    const x = tx + i * 44 - 116, z = tz + j * 51 - 77, along = (i + j) % 2 === 0, w = along ? 34 : 25, d = along ? 25 : 34, high = 11 + ((i + j * 4) % 3) * 4
    m.grows(x, z, 1.1, () => { shade(x, z, w, d); m.block('#fff4da', x, z, w, d, high); m.roof(inks[(i * 5 + j * 2) % inks.length]!, x, z, w + 5, d + 5, high, 15) })
  }
  const hx = tx + 32, hz = tz - 26
  m.grows(hx, hz, 1.25, () => {
    shade(hx, hz, 58, 30)
    m.block('#fff4da', hx, hz, 58, 29, 20); m.roof('#cd603c', hx, hz, 64, 35, 20, 15)
    m.block('#fff4da', hx + 25, hz, 20, 20, 42); m.roof('#1f8ba6', hx + 25, hz, 25, 25, 42, 28, 12.5)
  })
  for (const [x, z] of [[-143, -96], [-27, 27], [18, 20], [64, 24], [151, -53], [151, 97], [-143, 45], [43, 97]] as const) clump(m, tx + x, tz + z, 11, '#3f9a58', '#6abb62')
}
