// The entrances that stand shut by the roads of a night, and the animal behind one of them (R381; journey/areas.ts shutOn, journey/shutGates.ts): how far each stands from where his map has it, and on which road of the night it comes to him.
//   node tools/areas/shutFar.ts [--islands=1-6] [--months=20,42] [--player=squares] [--order=first,near,any] [--says=120] [--roads] [--keep=DIR of islands]
// The night's roads one after another: `first` takes the zones in the order the night has them, `near` the nearest of those a road goes to, `any` one of these by chance. Whoever is behind an entrance on the way he takes has come to him:
// the rules of the road itself (a hunter near, a jeep) are not played here, tools/play/journey.ts plays them. A line for each gate that stands more than so many metres of the map off and for each that found no place; with --roads one for
// each road; then their number, the middle and the farthest, on which road it comes, and how many nights have none.
import type { Goal, Journey, ShutGate } from '../../src/contract/journey.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { goesBy, wayBetween } from '../../src/core/journey/place.ts'
import { metresOf, offLine } from '../../src/core/journey/roadLine.ts'
import { offItsPlace } from '../../src/core/journey/shutGates.ts'
import { armsOnIsle } from '../../src/core/paper/onIsle.ts'
import { createRng } from '../../src/core/rng.ts'
import { isleOf } from '../play/journey.ts'
import { seedsOf } from '../play/one-night.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const says = Number(arg('says', '120')), every = process.argv.includes('--roads'), all: number[] = [], on = new Map<number, number>(), second = new Map<number, number>()
let nights = 0, roads = 0, passes = 0, stands = 0, noPlace = 0, none = 0, twice = 0
for (const order of arg('order', 'first,near,any').split(',')) for (const seed of seedsOf(arg('islands', '1-6'))) for (const month of arg('months', '20,42').split(',').map(Number)) {
  const isle = isleOf(seed!, month, arg('keep', '') || undefined, arg('player', 'squares') as IslePlayer), rng = createRng(seed! * 100 + month).fork(order), name = `${order} island ${seed} month ${month}`
  let j: Journey = { ...startJourney(isle) }, came = 0
  nights++
  for (let n = 1; ; n++) {
    j = { ...j, done: j.seen }
    const { level } = layLeg(isle, legAfter(isle, j, 'road')), road = level.road!, { spec } = road, ways = spec.to.map((t) => wayBetween(spec, t)), arms = armsOnIsle(road.lines, road.fork, ways, road.prints)
    const by = j.owns.filter((a) => a !== spec.from && (j.done.includes(a) || !j.areas.includes(a)) && goesBy(spec, a).length > 0), gates = road.shut ?? []
    const k = order === 'near' ? ways.map(metresOf).reduce((m, d, i, ds) => (d < ds[m]! ? i : m), 0) : order === 'any' ? rng.int(spec.to.length) : 0, to: Goal = spec.to[k]!, fork = road.fork === null ? Infinity : offLine(road.lines[0]!, road.fork).along
    const far = (g: ShutGate): number => offItsPlace(arms, goesBy(spec, g.area).find((o) => o.arm === g.arm)!, g)
    roads++
    if (by.length > 0) passes++
    if (gates.length > 0) stands++
    if ((spec.shut ?? []).length > 0 && gates.length === 0) { noPlace++; console.log(`${name}, road ${n} from ${spec.from}: his map has ${spec.shut!.map((s) => s.area).join(', ')} by it, and no gate stands`) }
    for (const g of gates) {
      const off = far(g), his = g.arm === k || g.along < fork
      all.push(off)
      if (off > says) console.log(`${name}, road ${n} from ${spec.from} to ${spec.to.join(', ')}: ${g.area} ${off.toFixed(0)} m of the map off, ${(spec.shut ?? []).length} shut`)
      if (g.dear === undefined || !his) continue
      came++
      const which = came === 1 ? on : second
      which.set(n, (which.get(n) ?? 0) + 1)
      j = { ...j, met: [...(j.met ?? []), g.area] }
    }
    if (every) console.log(`${name}, road ${n} of ${j.areas.length} from ${spec.from} to ${spec.to.join(', ')} (he takes ${k}): by ${by.join(', ') || 'none'}; ${gates.map((g) => `${g.area}${g.dear === undefined ? '' : ` with ${g.dear.name}, ${g.dear.species}`}, arm ${g.arm}${g.along < fork ? ' before the fork' : ''}, ${far(g).toFixed(0)} m off, ${g.off} from the road, ${g.side ?? '-'} long`).join('; ') || 'no gate'}`)
    if (to === 'town') break
    j = { ...j, seen: [...j.seen, to] }
  }
  if (came === 0) { none++; console.log(`${name}: comes to him on no road of ${j.areas.length}`) }
  if (came > 1) twice++
}
all.sort((a, b) => a - b)
const rows = (m: ReadonlyMap<number, number>): string => [...m].sort((a, b) => a[0] - b[0]).map(([n, c]) => `road ${n}: ${c}`).join(', ')
console.log(`${nights} nights, ${roads} roads; ${passes} go by an entrance of his that is behind him or not the night's, by ${stands} one stands, ${noPlace} have no place for it`)
console.log(`${all.length} gates: the middle ${all[Math.floor(all.length / 2)]?.toFixed(0)} m of the map off, nine of ten within ${all[Math.floor(all.length * 0.9)]?.toFixed(0)}, the farthest ${all.at(-1)?.toFixed(0)}; ${all.filter((d) => d > says).length} over ${says}`)
console.log(`it is on his way first on ${rows(on)}; a second time in ${twice} nights (${rows(second)}); in ${none} never`)
