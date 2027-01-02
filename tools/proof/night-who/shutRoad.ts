// Fault 3 of 2027-01-02, before and after on one build: node tools/proof/night-who/shutRoad.ts OUTDIR [1263-1274] [sensible]
// The first road of a night across one of the islands that shut, by the rules of before, what the last road goes along to the town (a road's spec without `came` is laid by those); he stands on it before that place and looks that way.
// Writes road-before.json and road-after.json for `?state=`. ISLES: the folder the islands are kept in (tunnelDoors.ts).
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachAct } from '../../../src/contract/game.ts'
import type { Tick } from '../../../src/contract/ids.ts'
import type { Journey } from '../../../src/contract/journey.ts'
import { goalsOf } from '../../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../../src/core/journey/legs.ts'
import { waysFor } from '../../../src/core/journey/place.ts'
import { offLine, pointAlong } from '../../../src/core/journey/roadLine.ts'
import { roadLies } from '../../../src/core/journey/roadLies.ts'
import { groundAt } from '../../../src/core/ground/world.ts'
import { keepNegativeZero } from '../../../src/core/save.ts'
import { seedsOf } from '../../play/one-night.ts'
import { keptIsle } from '../../play/tunnelDoors.ts'

const [out = 'dist/look-states', islands = '1263-1274', builder = 'sensible'] = process.argv.slice(2)
for (const seed of seedsOf(islands)) {
  const isle = await keptIsle(Number(seed), builder), roads: Journey[] = []
  let j = cutJourney(isle)?.act.journey
  while (j !== undefined) { const on: Journey = legAfter(isle, { ...j, done: [...j.done, j.seen.at(-1)!] }, 'road'), [to] = goalsOf(on); roads.push(on); j = to === undefined || to === 'town' ? undefined : legAfter(isle, on, to) }
  const last = roads.at(-1)!
  if (last.leg.kind !== 'road') continue
  const town = waysFor(last.leg.road).between(last.leg.road.from, 'town')
  for (const [k, on] of roads.slice(0, -1).entries()) {
    if (on.leg.kind !== 'road') continue
    const { came: _c, ...old } = on.leg.road, lies = roadLies(old), stub = lies.stubs.find(({ printed: { from, to } }) => { const l = Math.hypot(to.x - from.x, to.z - from.z); return [5, 15].every((m) => offLine(town, { x: from.x + ((to.x - from.x) / l) * m, z: from.z + ((to.z - from.z) / l) * m }).d < 0.5) })
    if (stub === undefined) continue
    const { at } = pointAlong(lies.lines[stub.arm]!, stub.along - 6), look = { x: stub.at.x + stub.out.x * (stub.far - 9), z: stub.at.z + stub.out.z * (stub.far - 9) }, yaw = Math.atan2(-(look.x - at.x), -(look.z - at.z))
    mkdirSync(out, { recursive: true })
    for (const [name, road] of [['before', old], ['after', on.leg.road]] as const) {
      const act = layLeg(isle, { ...on, leg: { kind: 'road', road } }), b = act.breach, p = { x: at.x + (look.x - at.x) * 0.3, z: at.z + (look.z - at.z) * 0.3 }
      const stands: BreachAct = { ...act, breach: { ...b, tick: 600 as Tick, opening: null, armed: true, phase: 'crossing', actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at: p, feet: groundAt(act.level, p), yaw, pitch: 0, inside: null, underground: null } } }
      writeFileSync(join(out, `road-${name}.json`), JSON.stringify(stands, keepNegativeZero))
      console.log(`${name}: shut off this road: ${act.level.road!.stubs?.map((s) => `${s.to} by ${s.by}${s.came ? ', he came along it' : ''}`).join('; ') ?? 'nothing'}`)
    }
    console.log(`island ${seed} of ${builder}, road ${k + 1} of ${roads.length}, from ${old.from} to ${old.to.join(' and ')}: its board says ${stub.to}`)
    process.exit()
  }
}
