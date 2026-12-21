// Usage: node tools/way-gate.ts [built parks, default WAY_PARKS.built]
// R214 (the coordinating session's, 2026-12-21): what stands in the town gate's way (its gap and TOWN_GATE.way's metres
// before and behind it, src/core/breach/gateWay.ts) on the map's night of the three test parks and the built ones: each
// thing that stops a walk there (a collider but the gate's own), and each thing drawn there that is not the ground, a
// pen's fence, a station or the forest. A line a park, then the count of parks by kind of thing.
import { WAY_PARKS } from '../src/core/data/mapNight.ts'
import { wayParks } from '../src/core/testing/wayParks.ts'
import { breachScenery } from '../src/core/view/firstPersonView.ts'
import { inTheGatesWay, reachesTheGatesWay } from '../src/core/breach/gateWay.ts'
import { blockerKindOf } from '../src/level/geometry.ts'

const count = Number(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? WAY_PARKS.built)
const byKind = new Map<string, number>()
let clear = 0
for (const p of wayParks(count)) {
  const { level, park } = p.act
  const way = level.way!
  const found = new Set<string>()
  for (const c of level.geometry.colliders) if (c.blocksMove && !c.id.startsWith('way:gate:') && reachesTheGatesWay(way, c)) found.add(`stops: ${blockerKindOf(c)?.kind ?? c.id.split(':')[0]}`)
  const scenery = breachScenery(level, park)
  for (const e of [...scenery.entities, ...(scenery.life?.laid ?? [])]) {
    if (e.key === 'way:gate' || e.asset.startsWith('ground.') || e.key.startsWith('tree:') || e.key.startsWith('pen:') || e.key.startsWith('station:')) continue
    if (inTheGatesWay(way, e.at)) found.add(`drawn: ${e.asset}`)
  }
  const cleared = way.cleared ?? []
  if (found.size === 0) clear += 1
  for (const k of found) byKind.set(k, (byKind.get(k) ?? 0) + 1)
  console.log(`${p.name.padEnd(13)} ${found.size === 0 ? 'clear' : [...found].join(', ')}${cleared.length > 0 ? `; platforms not built: ${cleared.join(', ')}` : ''}`)
}
console.log(`\n${clear} parks clear; by kind:`)
for (const [k, n] of [...byKind].sort((a, b) => b[1] - a[1])) console.log(`  ${k}: ${n}`)
