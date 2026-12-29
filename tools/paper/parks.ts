// The parks the printed map is looked at and checked on: the three reference parks, the scripted players' own at their cuts, and an area of a breeder's island.
import { readFileSync } from 'node:fs'
import type { Journey } from '../../src/contract/journey.ts'
import type { IslePaper, ParkPaper } from '../../src/contract/paper.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { cutArea } from '../../src/core/areas/night.ts'
import type { HeartId } from '../../src/core/data/areas.ts'
import { withFar } from '../areas/farOn.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { isleSheetOf } from '../../src/core/paper/isle.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { legTo, zoneNamed } from '../../src/core/testing/isleWith.ts'
import { openIsle } from '../../src/core/keep/isleKeep.ts'
import { journeyIn } from '../../src/core/keep/nightKeep.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import type { FbPark } from '../../src/core/frontback/park.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { isReferencePark, parkAtTheCut, referencePark } from '../../src/core/testing/referenceParks.ts'

/** The island and the journey of the night SAVE names (the browser's items as JSON, between SAVE and END). */
function keptNight(): { readonly isle: Isle; readonly journey: Journey } {
  const text = readFileSync(process.env.SAVE!, 'utf8'), items = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('END'))) as Record<string, string>
  const { stands } = JSON.parse(items['dinopark.game']!) as { stands: { isle: string; night: string } }, { isle } = openIsle(stands.isle)!.run
  return { isle, journey: journeyIn(stands.night, isle)! }
}
/** `far-5`: the island of seed 5 with two gondolas from zone to zone, and of it the zone the first begins in. */
const farNamed = (seed: number): { readonly isle: Isle; readonly id: HeartId } => { const { isle, acts } = withFar(playIsle(seed, landingZoo(seed), 'squares', 27, { breeds: 'goal' }).isle, 2), [first] = acts; if (first?.what !== 'lay') throw new Error('no line between two of its zones'); return { isle, id: first.posts[0]!.zone } }
/** The island a park of those names lies on, for the back of its sheet; null for a zoo. */
export function isleNamed(name: string): IslePaper | null {
  if (/^far-\d+$/.test(name)) { const { isle } = farNamed(Number(name.slice(4))); return { ...isleSheetOf(startJourney(isle)), asLeft: isle.areas.map((area) => ({ seed: isle.seed, area, breeds: isle.bred.breeds })) } }
  const seed = Number(/^(?:isle|leg)-(\d+)-/.exec(name)?.[1] ?? NaN), { isle, journey } = name.startsWith('his-') ? keptNight() : Number.isNaN(seed) ? { isle: null, journey: null } : ((i) => ({ isle: i, journey: startJourney(i) }))(playIsle(seed, landingZoo(seed), 'squares', 27, { breeds: 'goal' }).isle)
  return isle === null ? null : { ...isleSheetOf(journey), asLeft: isle.areas.map((area) => ({ seed: isle.seed, area, breeds: isle.bred.breeds })) }
}

export function paperOf(park: FbPark, seed: number): ParkPaper {
  return withOneNight(atTheDoor(nightOf(park, seed as Seed).act), { built: park }).level.paper!
}

/** `compact`, `sprawling`, `exposed`; `careful-6` is that scripted player's park of seed 6 at its cut; `isle-4-landing` that area of the island of seed 4 after 27 days of breeding, its breeds named. */
export function paperNamed(name: string): ParkPaper {
  // `zoo-5`: a careful player's zoo of seed 5 with his gondolas in it (R294).
  const zoo = /^zoo-(\d+)$/.exec(name)
  if (zoo) return paperOf(playRunning(Number(zoo[1]), 'careful', { days: 9, leaves: true, lines: 'good' }).run.park, Number(zoo[1]))
  // `coaster-14`: with a coaster too (R326).
  const coaster = /^coaster-(\d+)$/.exec(name)
  if (coaster) return paperOf(playRunning(Number(coaster[1]), 'follower', { days: 16, leaves: true, lines: 'good', coasters: 'good' }).run.park, Number(coaster[1]))
  const player = /^(optimiser|careful)-(\d+)$/.exec(name)
  if (player) return paperOf(parkAtTheCut(Number(player[2]), player[1] as 'optimiser' | 'careful'), Number(player[2]))
  // `leg-4-stables`: that area as he comes to it second on the island's night, with its one hall and its own way down (R402).
  const leg = /^leg-(\d+)-([a-z]+)$/.exec(name)
  if (leg) {
    const seed = Number(leg[1]), { isle, id } = zoneNamed(playIsle(seed, landingZoo(seed), 'squares', 16, { desk: 'good' }).isle, leg[2]!)
    return legTo(isle, id).level.paper!
  }
  // `kept-landing`: that area of the kept game SAVE names (tools/look/loose.ts), with whoever has a name on its ranges (R425).
  const own = /^kept-([a-z]+)$/.exec(name)
  if (own) {
    const items = JSON.parse(readFileSync(process.env.SAVE!, 'utf8').replace(/^SAVE/, '').replace(/END\s*$/, '')) as Record<string, string>
    const { isle, id } = zoneNamed(openIsle((JSON.parse(items['dinopark.game']!) as { stands: { isle: string } }).stands.isle)!.run.isle, own[1]!), cut = cutArea(isle, id)!
    return withOneNight(atTheDoor(cut.act), { built: cut.park }).level.paper!
  }
  // `his-1`: the second area of the kept night's own journey, as it is laid when he comes to it (1: the first after the landing, 0).
  const his = /^his-(\d+)$/.exec(name)
  if (his) {
    const { isle, journey: j } = keptNight(), n = Number(his[1]), order = [...j.seen, ...j.areas.filter((a) => !j.seen.includes(a))]
    return layLeg(isle, { ...j, seen: order.slice(0, n + 1), done: order.slice(0, n), leg: { kind: 'area', area: order[n]! } }).level.paper!
  }
  if (/^far-\d+$/.test(name)) { const { isle, id } = farNamed(Number(name.slice(4))), cut = cutArea(isle, id)!; return withOneNight(atTheDoor(cut.act), { built: cut.park }).level.paper! }
  const isle = /^isle-(\d+)-([a-z]+)$/.exec(name)
  if (isle) {
    const seed = Number(isle[1]), there = zoneNamed(playIsle(seed, landingZoo(seed), 'squares', 27, { breeds: 'goal' }).isle, isle[2]!), cut = cutArea(there.isle, there.id)
    if (!cut) throw new Error(`no night on ${isle[2]}`)
    return withOneNight(atTheDoor(cut.act), { built: cut.park }).level.paper!
  }
  if (!isReferencePark(name)) throw new Error(`no reference park named ${name}`)
  const found = referencePark(name)
  return paperOf(found.park, found.seed)
}
