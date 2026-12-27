// The same escapes with the truck going round a yard and over it (D292): node .audit/trucks.ts 1-4 12
import { commander } from '../src/core/control/commanders.ts'
import { giveOrder, startEscape, stepEscape } from '../src/core/control/escape.ts'
import { groundOf, squareAt } from '../src/core/control/ground.ts'
import type { Case } from '../src/core/control/state.ts'
import { roadTo } from '../src/core/areas/escapes.ts'
import { fieldOf } from '../src/core/areas/night.ts'
import { playIsle } from '../src/core/areas/play.ts'
import { landingZoo } from '../src/core/areas/zoo.ts'

const [, , seeds = '1-4', days = '12'] = process.argv, [from, to] = seeds.split('-').map(Number) as [number, number]
const sum = { round: { n: 0, hurt: 0, seconds: 0, yard: 0, ride: 0, still: 0 }, over: { n: 0, hurt: 0, seconds: 0, yard: 0, ride: 0, still: 0 } }
for (let seed = from; seed <= to; seed++) {
  const { isle } = playIsle(seed, landingZoo(seed), 'sensible', Number(days))
  for (const area of isle.areas) {
    const hunters = area.site.pens.filter((p) => p.species === 'velociraptor' || p.species === 'dilophosaurus' || p.species === 'tyrannosaurus')
    if (!hunters.length) continue
    for (const how of ['round', 'over'] as const) {
      const field = { ...fieldOf(area) }, g = groundOf(field)
      const yards = g.yard.reduce((n, v) => n + v, 0), mask = g.yard.slice()
      if (how === 'over') g.yard.fill(0)
      if (!yards) continue
      for (const pen of hunters) for (const rain of [false, true]) for (const desk of ['good', 'first-timer'] as const) for (const s of [1, 2]) {
        const c: Case = { kind: 'hunter', pens: [pen.id], rain, seed: s * 97 + pen.id, road: roadTo(isle, area.id) }, e = startEscape(field, c), hand = commander(desk), t = sum[how]
        while (!e.over) {
          for (const o of hand(e)) giveOrder(e, o)
          stepEscape(e)
          for (const u of e.units) if (u.kind === 'team' && u.mode === 'ride') { t.ride++; if (mask[squareAt(u.at)]) t.yard++ }
        }
        t.n++; t.hurt += e.guestsHurt + e.menHurt; t.seconds += e.tick / 10
      }
    }
  }
  for (const how of ['over', 'round'] as const) { const t = sum[how]; console.log(`to island ${seed}, ${how}: ${t.n} escapes, hurt ${(t.hurt / Math.max(1, t.n)).toFixed(2)} each, ${(t.seconds / Math.max(1, t.n)).toFixed(1)} s, driving ${(t.ride / 10 / Math.max(1, t.n)).toFixed(1)} s of it, over a yard ${(t.yard / 10 / Math.max(1, t.n)).toFixed(2)} s`) }
}
