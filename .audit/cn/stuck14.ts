import { playRunning } from '../../src/core/running/play.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { roundOf, slotOf, nearestAlong } from '../../src/core/breach/animals/prowlRounds.ts'
import { wayBetween, HUNTER, openNear } from '../../src/core/ground/ways.ts'
import { spotOf } from '../../src/core/ground/world.ts'
import { distance } from '../../src/core/geom/vec2.ts'
const { park } = playRunning(3, 'careful', { days: 11, leaves: true, coasters: 'good', lines: 'good' }).run
const act = withOneNight(atTheDoor(nightOf(park, 3 as never).act)), { level } = act
for (const m of act.breach.prowl!) {
  const r = roundOf(level, m.pack)!, a = act.breach.actors.find((x) => x.pack === m.pack)!
  if (r.pen || !a) continue
  const c = level.own!.coasters![0]!, near = c.path.reduce((p, q) => distance(q, a.at) < distance(p, a.at) ? q : p)
  const to = openNear(level, 'small', { x: near.x, z: near.z, y: 0 }, 8)
  if (!to) { console.log(m.pack, 'no open near'); continue }
  const out = wayBetween(level, HUNTER(a.kind, true), spotOf(level, a), to, 24000), slot = slotOf(r, nearestAlong(r.ring, to), 0), t = performance.now(), back = wayBetween(level, HUNTER(a.kind, true), to, slot, 24000), ms = performance.now() - t
  console.log(m.pack, r.habit, `${distance(near, a.at).toFixed(0)} m off the rails; there ${out?.there} ${out?.metres.toFixed(0)} m; back ${back?.there} ${back?.at.length} pts ${back?.metres.toFixed(0)} m of ${distance(to, slot).toFixed(0)}, ${ms.toFixed(0)} ms`)
}
