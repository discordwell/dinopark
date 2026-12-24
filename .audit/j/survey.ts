// What the islands are like on their last evening: areas, pens in each, how far they lie from the heart's mast.
import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { ripe } from '../../src/core/areas/bigOne.ts'
import { cutArea } from '../../src/core/areas/night.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { heartOf } from '../../src/core/breach/houses.ts'
import { penSquare } from '../../src/core/breach/roomPlace.ts'
const seeds = (process.argv[2] ?? '1,2,3').split(',').map(Number), player = (process.argv[3] ?? 'sensible') as never, days = Number(process.argv[4] ?? 26)
for (const seed of seeds) {
  const isle = playIsle(seed, landingZoo(seed), player, days).isle
  console.log(`== seed ${seed} day ${isle.day} areas ${isle.areas.map((a) => a.id).join(' ')} ripe ${ripe(isle)} letters ${isle.letter.open}`)
  for (const a of isle.areas) {
    const t0 = Date.now()
    const cut = cutArea(isle, a.id)!
    const t1 = Date.now()
    const l = cut.act.level, heart = heartOf(l, cut.act.park), mast = heart?.mast
    const mids = l.animals.map((x) => { const q = penSquare(x.cells, l.cellWorldMetres); return { x: (q.min.x + q.max.x) / 2, z: (q.min.z + q.max.z) / 2, s: x.species } })
    const mean = { x: mids.reduce((s, p) => s + p.x, 0) / mids.length, z: mids.reduce((s, p) => s + p.z, 0) / mids.length }
    const far = (c: { x: number; z: number }) => mids.map((p) => Math.round(Math.hypot(p.x - c.x, p.z - c.z))).sort((x, y) => x - y).join(',')
    let laid = ''
    try { const n = withOneNight(cut.act, { built: cut.park }); laid = `${n.level.rooms?.length} rooms, laid in ${Date.now() - t1} ms` } catch (e) { laid = `FAILS ${(e as Error).message}` }
    console.log(`  ${a.id}: pens ${mids.length} ranges ${a.ranges.length} decor ${a.site.decor?.length ?? 0} mast ${mast ? `${Math.round(mast.x)},${Math.round(mast.z)}: ${far(mast)}` : 'none'} | mean ${Math.round(mean.x)},${Math.round(mean.z)}: ${far(mean)} | cut ${t1 - t0} ms, ${laid} | stalls ${heart?.stalls?.length ?? 0}`)
  }
}
