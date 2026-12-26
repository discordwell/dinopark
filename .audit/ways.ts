/** For a day of his own on the island (R388), on paper: what walks the areas of scripted islands have, what stands by them, and what the island earns. node .audit/ways.ts [islands=8] [days=16] */
import { playIsle } from '../src/core/areas/play.ts'
import { landingZoo } from '../src/core/areas/zoo.ts'
import { readIsle } from '../src/core/areas/reading.ts'
import { W, cheb, isPath, penEnds, squareCells } from '../src/core/frontback/park.ts'
import { walkWay } from '../src/core/running/walkWay.ts'

const [, , n = '8', days = '16'] = process.argv
const mid = (xs: number[]): number => [...xs].sort((a, b) => a - b)[xs.length >> 1] ?? NaN
const rows = new Map<string, { path: number[]; way: number[]; past: number[]; by: number[]; bridge: number[]; hotels: number[]; none: number }>()
const cash: number[] = [], inM: number[] = [], areas: number[] = [], guests: number[] = [], room: number[] = []
for (let seed = 101; seed < 101 + Number(n); seed++) {
  const { isle, rows: byDay } = playIsle(seed, landingZoo(seed, undefined, 'good'), 'sensible', Number(days), { desk: 'good', breeds: 'goal' }), read = readIsle(isle)
  cash.push(isle.cashM); inM.push(byDay.at(-1)!.inM - byDay.at(-1)!.outM); areas.push(isle.areas.length); guests.push(isle.guests); room.push(Math.min(read.rooms, read.seats) - read.wanted)
  for (const a of isle.areas) {
    const { site } = a, paths = [...site.kind.keys()].filter((c) => isPath(site.kind[c]!)), way = walkWay(site), row = rows.get(a.id) ?? { path: [], way: [], past: [], by: [], bridge: [], hotels: [], none: 0 }
    const near = (cells: readonly number[], d: number): boolean => cells.some((c) => paths.some((p) => cheb(c, p) <= d))
    row.path.push(paths.length)
    row.bridge.push(paths.filter((c) => site.terrain[c] === 'water').length)
    row.hotels.push(a.resorts.filter((r) => near(squareCells(r.corner, r.side) ?? [], 2)).length)
    row.by.push(site.pens.filter((p) => { const { front } = penEnds(p); return front >= 0 && isPath(site.kind[front]!) }).length + a.resorts.filter((r) => near(squareCells(r.corner, r.side) ?? [], 2)).length + (site.lines?.length ?? 0) + (site.coasters?.length ?? 0) + (a.ride ? 1 : 0))
    if (way) { row.way.push(way.cells.length); row.past.push(way.past.length) } else row.none++
    rows.set(a.id, row)
  }
}
console.log(`${n} islands, day ${days}: ${mid(areas)} areas in the middle, $${mid(cash).toFixed(0)}M in hand (${Math.min(...cash).toFixed(0)} to ${Math.max(...cash).toFixed(0)}), $${mid(inM).toFixed(0)}M a day left over, ${mid(guests)} guests, ${mid(room).toFixed(0)} rooms or seats free`)
for (const [id, r] of rows) console.log(`${id.padEnd(9)} ${String(r.path.length).padStart(2)} islands: ${mid(r.path)} squares of walk, a way of ${mid(r.way)} squares past ${mid(r.past)} rails in the middle, none in ${r.none}; by its walks ${mid(r.by)} things in all, ${mid(r.hotels)} of them hotels; over water ${mid(r.bridge)} (most ${Math.max(...r.bridge)})`)
