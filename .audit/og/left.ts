// node .audit/og/left.ts SEEDS days : on every area, gates one cannot walk on from, courts left up their own earth, and places with no way back
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { cutArea } from '../../src/core/areas/night.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { openingPoint } from '../../src/core/breach/opening.ts'
import { PERSON, wayBetween } from '../../src/core/ground/ways.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { reachOf, unreached } from '../../src/core/testing/landReach.ts'
const [list = '1-4', days = '22'] = process.argv.slice(2)
const [a, b] = list.split('-').map(Number)
for (let seed = a!; seed <= b!; seed++) {
  const isle = playIsle(seed, landingZoo(seed), 'sensible', Number(days)).isle
  for (const area of isle.areas.filter((x) => !process.argv[4] || x.id === process.argv[4])) {
    try {
      const { level } = withOneNight(atTheDoor(cutArea(isle, area.id)!.act))
      const door = openingPoint(level, { u: 0, v: -4 }), spot = (p: { x: number; z: number }) => ({ x: p.x, z: p.z, y: groundAt(level, p) })
      const shut = (level.rooms ?? []).flatMap((r) => r.hatches).filter((h) => h.fence === 'whole' && wayBetween(level, PERSON, spot(h.gate.outside), spot(door))?.there !== true).map((h) => h.pen)
      const reach = reachOf(level), miss = unreached(level, reach), up = level.land!.ramps.filter((r) => r.id.startsWith('court:')).map((r) => r.id)
      console.log(`seed ${seed} ${area.id}: ${shut.length || miss.length || reach.held.length > 4 ? 'FAULT' : 'ok'} shut in ${shut} missed ${miss} held ${reach.held.length / 4} m2 ${reach.held.slice(0, 2).map((p) => `${p.x.toFixed(0)},${p.z.toFixed(0)}`)} earth ${up}`)
    } catch (e) { console.log(`seed ${seed} ${area.id}: THROWS ${String((e as Error).stack).split("\n").slice(0, 7).join(" | ")}`) }
  }
}
