/**
 * What the player's own scenery is worth in the running zoo (R300), over many seeds: the same builder with none, with
 * hedges and one garden where they do something, and with as many of the same things strewn about. The parties' rounds go
 * on without the closure, so that every game is as many days long. `at once` is what the same hedges and garden bring to the
 * unfurnished zoo as it stands at the end, before any of it is spent on another animal: guests a day, and the $M laid out.
 *
 *   node tools/play/scenery.ts [seeds=8] [first=1] [player=optimiser] [ways=none,placed,hedges,garden,scattered] [days=10]
 */
import { SCENERY, type SceneryKind } from '../../src/core/data/scenery.ts'
import { reading } from '../../src/core/frontback/hand.ts'
import { screenFor } from '../../src/core/frontback/screen.ts'
import { playRunning, type Builder } from '../../src/core/running/play.ts'
import { act } from '../../src/core/frontback/actions.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { drawsOf } from '../../src/core/running/sights.ts'
import { gardenNow, type Gardens } from '../../src/core/running/gardener.ts'
import { cashOf } from '../../src/core/running/state.ts'

const seeds = Number(process.argv[2] ?? 8), first = Number(process.argv[3] ?? 1), player = (process.argv[4] ?? 'optimiser') as Builder
const days_ = Number(process.argv[6] ?? 10)
const ways = (process.argv[5]?.split(',') ?? ['none', 'placed', 'hedges', 'garden', 'scattered']) as Gardens[]
/** The park with all the gardener would lay in it at once, money no matter: guests a day more, and what it cost. */
function furnished(park: FbPark, half: 'placed' | 'hedges' | 'garden'): [guests: number, costM: number] {
  let now: FbPark = { ...park, cashM: 1e6 }
  for (let k = 0; k < 40; k++) {
    const a = gardenNow(now, half), out = a ? act(now, a) : null
    if (!out?.ok) break
    now = out.park
  }
  return [Math.round(drawsOf(now) - drawsOf(park)), +(1e6 - now.cashM).toFixed(2)]
}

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
    const once = gardens === 'none' ? (['placed', 'hedges', 'garden'] as const).map((half) => furnished(run.park, half)) : []
    const spent = g.entries.reduce((n, e) => n + (e.kind === 'act' && e.action.type === 'decor' ? e.action.put.reduce((m, p) => m + SCENERY[p.kind].priceM, 0) : 0), 0)
    const kinds = new Map<SceneryKind, number>()
    for (const p of run.park.decor ?? []) kinds.set(p.kind, (kinds.get(p.kind) ?? 0) + 1)
    const lookers = days.reduce((n, d) => n + [...d.pens.values()].reduce((m, p) => m + p.looked, 0), 0), guests = days.reduce((n, d) => n + d.guests, 0)
    console.log(JSON.stringify({ seed, player, gardens, met: run.park.record.filter((r) => r.met).map((r) => r.day), day: run.park.day, cash: +cashOf(run).toFixed(1), taken: +days.reduce((n, d) => n + d.takenM, 0).toFixed(1), last: Math.round(last), draws, looks: +(lookers / Math.max(1, guests)).toFixed(2), pens: run.park.pens.length, spent: +spent.toFixed(2), spoilt: +(spoilt / Math.max(1, looked)).toFixed(2), could: +(could / Math.max(1, spoilt)).toFixed(2), pieces: Object.fromEntries(kinds), ...(once.length ? { atOnce: once } : {}) }))
  }
}
