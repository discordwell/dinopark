// What tools/look/crowd-count.ts prints (the drawing code wants the kit's own loader). "Standing" is whoever has a clip of his own: at a rail, on a seat, in a line, in a cabin.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { encodeIsle, openIsle } from '../../src/core/keep/isleKeep.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { isleAt, startIsle, tickIsle } from '../../src/core/areas/run.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { TUNNELS } from '../../src/core/data/frontBack.ts'
import { eggsForHim } from '../../src/core/areas/hatchery.ts'
import { KIND } from '../../src/core/frontback/park.ts'
import { createPeople } from '../../src/game/running/people.ts'

const [seed = 5, days = 12, half = 60, moments = 6] = process.argv.slice(2).filter((a) => !a.startsWith('--')).map(Number)
const kept = process.argv.find((a) => a.startsWith('--kept='))?.slice(7), had = kept && existsSync(kept) ? openIsle(readFileSync(kept, 'utf8')) : null
const r = had ? isleAt({ ...had.run, by: undefined }, new Map()) : startIsle(eggsForHim(playIsle(seed, landingZoo(seed), 'squares', days, { keepers: TUNNELS.offered ? 'tunnel' : 'back', breeds: 'none' }).isle))
if (kept && !had) writeFileSync(kept, encodeIsle({ run: r }, 0))
const FRAME = 1 / 30, TICKS = 10
const folk = new Map([...r.walks].map(([id]) => [id, createPeople()] as const))
const rows = new Map<string, { counted: number; parties: number; drawn: number; walks: number; stands: number; alone: number; metres: number; doing: Record<string, number> }>()
for (let i = 0; i < 900 && !r.escape; i++) { tickIsle(r); if (i % 2) for (const [id, w] of r.walks) folk.get(id)?.frame(w.run, 0, 0.2, new Set(), undefined, false, half) }
let taken = 0
for (let m = 0; m < moments; m++) {
  for (let i = 0; i < 40 && !r.escape; i++) {
    tickIsle(r)
    for (const [id, w] of r.walks) folk.get(id)?.frame(w.run, 0, 1 / TICKS, new Set(), undefined, false, half)
  }
  taken++
  for (const [id, { run }] of r.walks) {
    const { guests } = folk.get(id)!.frame(run, 1, FRAME, new Set(), undefined, false, half), up = guests.filter((g) => !g.hidden)
    const row = rows.get(id) ?? { counted: 0, parties: 0, drawn: 0, walks: 0, stands: 0, alone: 0, metres: 0, doing: {} }
    row.counted += run.parties.reduce((n, p) => n + p.size, 0)
    row.parties += run.parties.length
    row.drawn += up.length
    row.walks += up.filter((g) => !g.clip).length
    row.stands += up.filter((g) => g.clip).length
    row.alone += up.filter((g) => !up.some((o) => o !== g && Math.hypot(o.x - g.x, o.z - g.z) < 5)).length
    row.metres = run.park.kind.reduce((n, k) => n + (k === KIND.path || k === KIND.under ? 24 : 0), 0)
    for (const p of run.parties) row.doing[p.doing] = (row.doing[p.doing] ?? 0) + p.size
    rows.set(id, row)
  }
}
const n = (v: number): string => (v / taken).toFixed(0).padStart(6)
console.log(`island ${seed}, month ${days}, ${Math.round(r.isle.guests)} guests a month, the mean of ${taken} moments${r.escape ? ' (cut short: an animal is out)' : ''}`)
console.log('zone                 counted parties  drawn  on foot  standing  with nobody by  walk m   m a figure   counted, by what they do')
const all = { counted: 0, parties: 0, drawn: 0, walks: 0, stands: 0, alone: 0, metres: 0 }
for (const [id, row] of [...rows].sort((a, b) => b[1].counted - a[1].counted)) {
  for (const k of Object.keys(all) as (keyof typeof all)[]) all[k] += row[k]
  console.log(`${id.padEnd(20)} ${n(row.counted)} ${n(row.parties)} ${n(row.drawn)} ${n(row.walks)}   ${n(row.stands)}   ${n(row.alone)}        ${String(row.metres).padStart(6)}   ${(row.metres / Math.max(0.1, row.drawn / taken)).toFixed(0).padStart(6)}       ${Object.entries(row.doing).map(([k, v]) => `${k} ${(v / taken).toFixed(0)}`).join(', ')}`)
}
console.log(`${'all'.padEnd(20)} ${n(all.counted)} ${n(all.parties)} ${n(all.drawn)} ${n(all.walks)}   ${n(all.stands)}   ${n(all.alone)}        ${String(all.metres).padStart(6)}   ${(all.metres / Math.max(0.1, all.drawn / taken)).toFixed(0).padStart(6)}`)
