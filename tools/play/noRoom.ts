/**
 * How often something on the zoo's list has no ground on our land, since when before there was money for it, and what is said would make room (D112).
 *
 *   node tools/play/noRoom.ts <ways of wise/zoo.ts> [seeds=6] [first=201]
 *
 * A line a zoo and a kind: the hours it had no room, the hours of those in which the purse did not reach its price yet, and what its row said;
 * then the milliseconds the question took, at most and in the middle, when it was asked anew.
 */
import { act } from '../../src/core/frontback/actions.ts'
import { fitsAnywhere } from '../../src/core/frontback/players.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { DAY_TICKS, OPEN_TICKS, ofDay } from '../../src/core/running/clock.ts'
import { cashOf } from '../../src/core/running/state.ts'
import { shownPalette } from '../../src/core/view/fbView.ts'
import { NO_ROOM_FOR, roomFor } from '../../src/core/view/roomFor.ts'
import { WAYS, playWay } from './wise/zoo.ts'

const [, , ways = 'wise', seeds = '6', first = '201'] = process.argv
const took: number[] = []
let zoos = 0, held = 0, wrong = 0
for (const way of ways.split(',')) for (let s = Number(first); s < Number(first) + Number(seeds); s++) {
  const by = new Map<string, { hours: number; saving: number; readonly says: Set<string> }>()
  zoos++
  playWay(s, way, WAYS[way]!, (run) => {
    if (ofDay(run.tick) >= OPEN_TICKS || ofDay(run.tick) % Math.floor(DAY_TICKS / 6) !== 40 || run.stage !== 'rounds') return
    const park: FbPark = { ...run.park, cashM: cashOf(run) }
    for (const t of shownPalette(park, { kind: 'open' })) {
      const from = performance.now(), no = roomFor(park, t.part.type === 'pen' ? { pen: t.part.species } : { house: t.part.kind }), ms = performance.now() - from
      if (ms > 0.05) took.push(ms)
      if (!no) continue
      const row = by.get(t.name) ?? { hours: 0, saving: 0, says: new Set<string>() }
      row.hours++
      if (!t.affordable) row.saving++
      row.says.add(NO_ROOM_FOR.row(no))
      by.set(t.name, row)
      // What is said would make room does.
      if (no.how === 'land' && t.part.type === 'pen') { held++; const out = act({ ...park, cashM: 1e6 }, { type: 'land' }); if (!out.ok || !fitsAnywhere(out.park, t.part.species, false)) wrong++ }
    }
  })
  for (const [name, r] of by) console.log(`${way} ${s} ${name.padEnd(16)} ${String(r.hours).padStart(3)} hours without room, ${String(r.saving).padStart(3)} of them before there was money: ${[...r.says].join(' / ')}`)
}
took.sort((a, b) => a - b)
console.log(`${zoos} zoos; asked anew ${took.length} times: ${took[took.length >> 1]?.toFixed(1)} ms in the middle, ${took[Math.floor(took.length * 0.95)]?.toFixed(1)} for one in twenty, ${took.at(-1)?.toFixed(1)} at most; land said ${held} times, ${wrong} wrong`)
