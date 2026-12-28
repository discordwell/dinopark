// He goes up every stair of day-7's island and down again: node .audit/run.mjs .audit/climb.ts
import { goes, standNear } from '../src/core/geom/drawnWorld.ts'
import { areaEntities } from '../src/game/areas/areaEntities.ts'
import { footing } from '../src/game/areas/footing.ts'
import { stairsIn } from '../src/game/running/stairs.ts'
import { left, stageOf } from './stageOf.ts'

for (const { id } of left.run.isle.areas) {
  const { stage, reading, ground } = stageOf(id), it = footing(stage.root, { x0: 0, z0: 0, x1: 720, z1: 480 })
  let r = it.next()
  while (!r.done) r = it.next()
  const w = r.value, up = (x: number, z: number): number => ground?.up(x, z) ?? 0, site = reading.area.site, all = stairsIn(areaEntities(reading.area), site)
  console.log('==', id, 'towers', site.pens.filter((p) => p.tower).length, 'stairs', all.length)
  for (const q of all) {
    const said: string[] = []
    for (const back of [false, true]) {
      const way = back ? [q.on, q.top, q.foot] : [q.foot, q.top, q.on], start = back ? { x: q.on.x, z: q.on.z, feet: q.high, falls: 0 } : standNear(w, q.foot.x, q.foot.z, up, undefined, 3)
      if (!start) { said.push('no room at its foot'); continue }
      let s = start, most = 0, came = true
      for (const p of way) {
        let t = 0
        for (; t < 12 && Math.hypot(p.x - s.x, p.z - s.z) > 0.3; t += 1 / 60) { const l = Math.hypot(p.x - s.x, p.z - s.z), n = goes(w, s, ((p.x - s.x) / l) * 0.03, ((p.z - s.z) / l) * 0.03, 1 / 60); most = Math.max(most, Math.abs(n.feet - s.feet)); s = n }
        if (t >= 12) { came = false; said.push(`${back ? 'down' : 'up'}: held at ${s.x.toFixed(1)},${s.z.toFixed(1)} feet ${s.feet.toFixed(2)}`); break }
      }
      if (came) said.push(`${back ? 'down' : 'up'} to ${s.feet.toFixed(2)}, most at once ${most.toFixed(2)}`)
    }
    console.log(`  ${q.high.toFixed(2)} at ${q.foot.x.toFixed(0)},${q.foot.z.toFixed(0)}: ${said.join('; ')}`)
  }
}
