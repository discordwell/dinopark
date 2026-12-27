// What a real scripted night writes down for R399: node .audit/night-deeds.ts SEED DAYS [MINUTES]
import { advanceBreach } from '../src/core/acts/breach.ts'
import { playIsle } from '../src/core/areas/play.ts'
import { landingZoo } from '../src/core/areas/zoo.ts'
import { withOneNight } from '../src/core/breach/oneNight.ts'
import type { BreachAct } from '../src/contract/game.ts'
import type { EndingCard } from '../src/contract/game.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { nightDeeds } from '../src/core/journey/deeds.ts'
import { closedLeg } from '../src/core/journey/gates.ts'
import { offLine } from '../src/core/journey/roadLine.ts'
import { AREAS } from '../src/core/data/areas.ts'
import { ISLE_ROADS } from '../src/core/data/isleRoads.ts'
import { legOver } from '../src/core/journey/clock.ts'
import { cutJourney, layingOf, nextLeg } from '../src/core/journey/legs.ts'
import { FRESH_DRIVER, nextDriverStep } from '../src/core/scripted/driverBot.ts'
import { atTheDoor } from '../src/core/testing/cut.ts'

const ROADS = ISLE_ROADS.map((l) => l.map(([x, z]) => ({ x, z })))
const [seed, days, minutes = 60] = process.argv.slice(2).map(Number) as [number, number, number?]
const { isle } = playIsle(seed, landingZoo(seed), 'sensible', days, { desk: 'good' }), cut = cutJourney(isle)
if (cut === null) { console.log('no night'); process.exit(0) }
let act: BreachAct = { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }, mind = FRESH_DRIVER, again = 0, shots = 0, shown = 0
const show = (): void => { for (const p of act.journey!.past.slice(shown)) { shown++; console.log(`${p.area}: ${p.trod?.length ?? 0} squares; held ${JSON.stringify(p.held ?? null)}; led ${JSON.stringify(p.led ?? null)}; lamp ${p.lamp ?? null}; seen ${JSON.stringify(p.seen ?? null)}; fell ${JSON.stringify(p.fallen)}`) } }
let card: EndingCard | null = null
for (let t = 0; t < minutes * 60 * TICK_HZ; t++) {
  const s = nextDriverStep(act, 0.7, mind, true)
  mind = s.mind
  const next = advanceBreach(act, s.input)
  if (!next.ok) throw new Error('refused')
  for (const e of next.events) { if (e.kind === 'reloaded') again++; if (e.kind === 'shot') shots++ }
  if (next.state.act !== 'breach') { if (next.state.act === 'ending') card = next.state.card; break }
  act = next.state
  show()
  if (legOver(act)) { act = nextLeg(isle, act); mind = FRESH_DRIVER; show() }
}
console.log(`begun again ${again} times, ${shots} shots, ended ${card ? card.out ?? card.ending : 'not'}`)
const over = closedLeg(act)!
console.log(`lies there: ${JSON.stringify(over.litter ?? [])}\nfell on roads: ${JSON.stringify(over.fell ?? [])}`)
for (const l of over.litter ?? []) { const o = ROADS.map((r) => offLine(r, l).d).sort((a, b) => a - b)[0]!, a = AREAS.find((q) => l.x > q.x && l.x < q.x + 720 && l.z > q.z && l.z < q.z + 480); console.log(l.what, 'from the nearest road', o.toFixed(1), 'm', a ? `on the ground of ${a.id}` : '') }
const fates = card?.fates ?? act.park.detail.map((m) => ({ member: m.id, name: m.name, fate: 'survived' as const }))
for (const d of nightDeeds(isle, act.journey!, { fates, ...(card?.there ? { there: card.there } : {}) }, isle.day)) console.log(JSON.stringify('cells' in d ? { ...d, cells: d.cells.length } : d))
