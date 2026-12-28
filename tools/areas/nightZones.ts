// What the big night does with the zones he has: how many there are, in how many of them animals live, through which the night leads, and whether each of the others could be laid at all.
//   node tools/areas/nightZones.ts [--islands=1-6] [--zones=7,10,14] [--player=squares] [--most=60]
// The scripted player goes on, a month at a time, until he has so many zones; at each of those counts a line, and one for each zone the night leaves out. `--lay`: each of those is laid as the night's second.
import { chairIn } from '../../src/core/areas/bigOne.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import type { Area, Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { heartOf } from '../../src/core/data/areas.ts'
import { PACKS } from '../../src/core/data/species.ts'
import { startJourney } from '../../src/core/journey/areas.ts'
import { layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { seedsOf } from '../play/one-night.ts'

const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const wants = arg('zones', '7,10,14').split(',').map(Number), most = Number(arg('most', '60')), lay = process.argv.includes('--lay')
const lives = (a: Area): boolean => a.site.pens.length > 0 || a.ranges.some((r) => r.prey !== undefined || r.pack !== undefined)
const hunts = (a: Area): number => a.site.pens.filter((p) => p.species in PACKS).length
const told = (a: Area): string => `${a.id} (${a.squares?.length ?? 6} squares, ${a.site.pens.length} pens, ${hunts(a)} of hunters, ${a.ranges.filter((r) => r.prey || r.pack).length} ranges, ${heartOf(a).pieces.length > 0 ? 'a house' : 'no house'})`

for (const seed of seedsOf(arg('islands', '1-6'))) {
  const isleAt = (days: number): Isle => playIsle(seed!, landingZoo(seed!), arg('player', 'squares') as IslePlayer, days, { desk: 'good' }).isle
  let days = 8, isle = isleAt(days)
  for (const n of wants) {
    while (isle.areas.length < n && days < most) isle = isleAt((days += 2))
    if (isle.areas.length < n) { console.log(`island ${seed}: only ${isle.areas.length} zones by month ${days}`); break }
    const j = startJourney(isle), with_ = isle.areas.filter(lives), out = with_.filter((a) => !j.areas.includes(a.id))
    console.log(`island ${seed} month ${days}: ${isle.areas.length} zones, animals in ${with_.length}, the night leads through ${j.areas.length} (chair in ${chairIn(isle)}): ${j.areas.join(', ')}; left out with animals ${out.length}, with no animals ${isle.areas.length - with_.length}`)
    for (const a of out) {
      let how = ''
      if (lay) {
        const t = performance.now()
        try { const { level } = layLeg(isle, legAfter(isle, { ...j, areas: [j.areas[0]!, a.id], done: [j.areas[0]!] }, a.id)); how = `: laid in ${((performance.now() - t) / 1000).toFixed(1)} s, ${level.rooms?.length ?? 0} hall, ${level.rooms?.flatMap((r) => r.hatches).length ?? 0} hatches, ${level.packs.length} packs` } catch (e) { how = `: NOT LAID, ${String((e as Error).message).slice(0, 160)}` }
      }
      console.log(`    left out ${told(a)}${how}`)
    }
  }
}
