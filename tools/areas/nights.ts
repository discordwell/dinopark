// The night cut on each heart of scripted islands: that a level comes of it, what lives in it, and that the plain night's
// scripted runner gets to its end. node tools/areas/nights.ts [seeds, 1,2,3] [days]
// Played to its end by scripted hands: node tools/play/one-night.ts --places=landing@22 --seeds=1-6. (A `--play` here did that on the older map's
// night until 2026-12-23 and stood still in three of six: its hands never let the map down, and nobody shoots or runs with a map before his face.)
import { cutArea } from '../../src/core/areas/night.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { newArea } from '../../src/core/areas/site.ts'
import { areaOf } from '../../src/core/areas/state.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { OURS } from '../../src/core/data/areas.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'

const seeds = (process.argv[2] ?? '1,2,3').split(',').map(Number), days = Number(process.argv[3] ?? 14)
for (const seed of seeds) {
  let isle = playIsle(seed, landingZoo(seed), 'sensible', days).isle
  for (const h of OURS) if (!areaOf(isle, h)) isle = { ...isle, areas: [...isle.areas, newArea(seed, h, 0)] }
  for (const h of OURS) {
    try {
      const cut = cutArea(isle, h)!
      const l = cut.act.level
      const kinds = [...new Set(l.packs.map((p) => p.species))].map((s) => `${l.packs.filter((p) => p.species === s).reduce((n, p) => n + p.count, 0)} ${s}`).join(', ')
      // What the night may be filled from: the hunters and the herds that live in the area.
      const lives = areaOf(isle, h)!, own = [...lives.site.pens.map((p) => p.species), ...lives.ranges.flatMap((r) => [r.pack?.kind, r.prey?.kind].flatMap((k) => (k ? [`herd of ${k}`] : [])))]
      let laid = 'the night: '
      try { const { rooms, houses, land } = withOneNight(cut.act, { built: cut.park }).level; laid += `${rooms?.length ?? 0} zones, ${rooms?.reduce((n, r) => n + r.hatches.length, 0) ?? 0} hatches, ${houses?.houses.length ?? 0} houses, ${land ? 'its ground laid' : 'on level ground'}` } catch (e) { laid += `FAILS: ${(e as Error).message}` }
      console.log(`seed ${seed} ${h.padEnd(8)} jobs ${l.relays.length}, stations ${l.stations.length}, animals ${l.animals.length}, packs ${l.packs.length} (${kinds}), lives there: ${own.join(', ') || 'nothing'}; supplied ${cut.supplied.map((s) => s.what).join(',') || 'nothing'}; ${laid}`)
    } catch (e) { console.log(`seed ${seed} ${h}: FAILS ${(e as Error).message}`) }
  }
}
