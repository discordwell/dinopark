/**
 * What the player's own scenery is worth in the running zoo (R300), over many seeds: the same builder with none, with
 * hedges and one garden where they do something, and with as many of the same things strewn about. The parties' rounds go
 * on without the closure, so that every game is as many days long.
 *
 *   node tools/play/scenery.ts [seeds=8] [first=1] [player=optimiser] [ways=none,placed,scattered] [days=10]
 */
import { SCENERY, type SceneryKind } from '../../src/core/data/scenery.ts'
import { reading } from '../../src/core/frontback/hand.ts'
import { screenFor } from '../../src/core/frontback/screen.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import type { Gardens } from '../../src/core/running/gardener.ts'
import { cashOf } from '../../src/core/running/state.ts'

const seeds = Number(process.argv[2] ?? 8), first = Number(process.argv[3] ?? 1), player = (process.argv[4] ?? 'optimiser') as Builder
const days_ = Number(process.argv[6] ?? 10)
const ways = (process.argv[5]?.split(',') ?? ['none', 'placed', 'scattered']) as Gardens[]
for (let seed = first; seed < first + seeds; seed++) {
  for (const gardens of ways) {
    let spoilt = 0, could = 0, looked = 0, draws = 0, last = 0
    const g = playRunning(seed, player, {
      gardens, endsAt: null, days: days_,
      onTick(run) {
        if (run.tick % 200 || run.park.round < 2) return
        const r = reading(run.park)
        draws = r.guests
        for (const p of r.pens) { looked++; if (p.lack === 'eye') { spoilt++; if (screenFor(run.park, p.pen.id)) could++ } }
      },
    })
    const { run } = g, days = run.past
    last = days.slice(-3).reduce((n, d) => n + d.guests, 0) / Math.max(1, Math.min(3, days.length))
    const spent = g.entries.reduce((n, e) => n + (e.kind === 'act' && e.action.type === 'decor' ? e.action.put.reduce((m, p) => m + SCENERY[p.kind].priceM, 0) : 0), 0)
    const kinds = new Map<SceneryKind, number>()
    for (const p of run.park.decor ?? []) kinds.set(p.kind, (kinds.get(p.kind) ?? 0) + 1)
    const lookers = days.reduce((n, d) => n + [...d.pens.values()].reduce((m, p) => m + p.looked, 0), 0), guests = days.reduce((n, d) => n + d.guests, 0)
    console.log(JSON.stringify({ seed, player, gardens, met: run.park.record.filter((r) => r.met).map((r) => r.day), day: run.park.day, cash: +cashOf(run).toFixed(1), taken: +days.reduce((n, d) => n + d.takenM, 0).toFixed(1), last: Math.round(last), draws, looks: +(lookers / Math.max(1, guests)).toFixed(2), pens: run.park.pens.length, spent: +spent.toFixed(2), spoilt: +(spoilt / Math.max(1, looked)).toFixed(2), could: +(could / Math.max(1, spoilt)).toFixed(2), pieces: Object.fromEntries(kinds) }))
  }
}
