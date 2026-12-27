// Where on the roads of a night the one tear in the cloud may come (R424, src/core/breach/moon.ts), for one who walks along them and looks where he goes:
//   node tools/play/moons.ts [ROADS]
// For each arm of each road: how many places of it, two metres apart, have water before him, how many are open enough for a late road, and how far along the first of them lies; then how much of what lies within the light's
// reach there stands in it and how much in a shadow.
import type { Goal, RoadSpec } from '../../src/contract/journey.ts'
import { coverBy, inMoon, worthAMoon } from '../../src/core/breach/moon.ts'
import { MOON } from '../../src/core/data/moon.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { forward } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { roadNight } from '../../src/core/journey/road.ts'
import { pointAlong } from '../../src/core/journey/roadLine.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { oneNight } from '../../src/core/testing/oneNight.ts'

const from = oneNight('compact'), GOALS: readonly (readonly [RoadSpec['from'], readonly Goal[]])[] = [['landing', ['hatchery', 'stables']], ['hatchery', ['stables', 'high']], ['stables', ['aviary']], ['aviary', ['town']], ['landing', ['safari', 'woods']], ['high', ['town']]]
let arms = 0, watered = 0, opened = 0, lit = 0, all = 0
for (let n = 0; n < Number(process.argv[2] ?? 12); n++) {
  const [of, to] = GOALS[n % GOALS.length]!, spec: RoadSpec = { seed: n * 16 + 1, from: of, to, late: n % 3, bad: to.map(() => 1), hunters: ['velociraptor'], wild: 'triceratops', strays: [] } as RoadSpec
  const { level } = roadNight(spec, from), land = level.land!
  for (const [i, line] of level.road!.lines.entries()) {
    let water = 0, open = 0, places = 0, cover = 0, first: number | null = null
    for (let s = 20; s < 460; s += 2) {
      const q = pointAlong(line, s), yaw = Math.atan2(-q.along.x, -q.along.z)
      places++
      const covered = coverBy(land, q.at, yaw), wet = covered && worthAMoon(land, q.at, yaw, 1)
      if (covered) cover++
      if (wet) water++; else if (covered && worthAMoon(land, q.at, yaw, 3)) open++
      if (wet && first === null) {
        first = s
        const f = forward(yaw), moon = { from: 0, at: { x: q.at.x + f.x * MOON.ahead, z: q.at.z + f.z * MOON.ahead }, yaw }, b = { tick: ((MOON.seconds / 2) * TICK_HZ) as Tick, moon }
        for (let x = -MOON.radius; x <= MOON.radius; x += 3) for (let z = -MOON.radius; z <= MOON.radius; z += 3) {
          if (x * x + z * z > MOON.radius ** 2) continue
          const p = { x: moon.at.x + x, z: moon.at.z + z }
          all++; if (inMoon(level, b, { ...p, y: groundAt(level, p) + 1.2 })) lit++
        }
      }
    }
    arms++; if (water > 0) watered++; if (open > 0) opened++
    console.log(`road ${n} from ${of} to ${to[i]}: water before him at ${water} of ${places} places${first === null ? '' : `, first ${first} m along`}; open at ${open}; something to go behind at ${cover}`)
  }
}
console.log(`${watered} of ${arms} arms have a place with water, ${opened} an open one; of the light's reach ${Math.round((100 * lit) / Math.max(1, all))} of a hundred metres stand in it, the rest in a shadow`)
