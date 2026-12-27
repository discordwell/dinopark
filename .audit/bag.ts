// node .audit/bag.ts <seed>...: on each night's stables, whether the bag of treats lies in his reach from before the store's counter and from behind it, and what else his hand would go to there
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { BreachState } from '../src/contract/breach.ts'
import type { Isle } from '../src/core/areas/state.ts'
import { PLAYER } from '../src/core/data/breach.ts'
import { HEIGHTS } from '../src/core/data/ground.ts'
import { usableOf } from '../src/core/breach/usable.ts'
import { distance } from '../src/core/geom/vec2.ts'
import { fitsAt, groundAt, worldOf } from '../src/core/ground/world.ts'
import { tickOf } from '../src/core/ids.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg } from '../src/core/journey/legs.ts'
for (const seed of process.argv.slice(2)) {
  const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, j = startJourney(isle), k = j.areas.indexOf('stables')
  if (k < 0) { console.log(seed, 'no stables tonight'); continue }
  const { level, breach } = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area: 'stables' } }), r = level.loose!.find((x) => x.what === 'treats')
  if (r === undefined) { console.log(seed, 'no bag', level.houses?.houses.map((h) => h.plan).join()); continue }
  let stood = 0, takes = 0
  const other = new Set<string>()
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12, p = { x: r.at.x + Math.cos(a) * 0.95, z: r.at.z + Math.sin(a) * 0.95 }
    if (!fitsAt(worldOf(level), p, groundAt(level, p), PLAYER.radius, HEIGHTS.you.stand)) continue
    stood++
    const u = usableOf(level, { ...breach, opening: null, tick: tickOf(900), player: { ...breach.player, at: p, feet: groundAt(level, p), yaw: Math.atan2(-(r.at.x - p.x), -(r.at.z - p.z)), underground: null, inside: null, stance: 'walk' } } as BreachState)
    if (u?.kind === 'rounds' && u.rounds.what === 'treats') takes++
    else other.add(u?.kind ?? 'nothing')
  }
  console.log(seed, `stands at ${stood} places by it, takes it from ${takes}`, [...other].join(), `gate ${distance(level.way!.town.gate.at, r.at).toFixed(0)} m off`)
}
