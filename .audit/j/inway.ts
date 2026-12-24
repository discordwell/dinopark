// What solid stands in the way of a jeep driven down each arm: node .audit/j/inway.ts FROM TO
import { oneNight } from '../../src/core/testing/oneNight.ts'
import { roadNight } from '../../src/core/journey/road.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { add, scale } from '../../src/core/geom/vec2.ts'
import { worldOf, topAt, inTheWay } from '../../src/core/ground/world.ts'
import { pointAlong } from '../../src/core/journey/roadLine.ts'
import type { Goal } from '../../src/contract/journey.ts'
const from = oneNight('compact'), seen = new Map<string, number>()
let roads = 0
for (let seed = Number(process.argv[2]); seed <= Number(process.argv[3]); seed++) {
  const to: Goal[] = seed % 3 === 0 ? ['stables'] : seed % 3 === 1 ? ['stables', 'hatchery'] : ['aviary', 'stables', 'safari']
  const { level } = roadNight({ seed, from: 'landing', to, late: seed % 4, bad: to.map(() => 1), hunters: ['velociraptor', 'dilophosaurus'], wild: 'triceratops', strays: [] } as never, from), road = level.road!
  roads++
  road.lines.forEach((l, arm) => {
    const hit = new Map<string, string>()
    for (let m = (road.jeeps[0]?.along ?? 40) + 4; m < road.blocks[arm]!.along - 7; m += 0.5) for (const off of [-1.75, 0, 1.75]) {
      const q = pointAlong(l, m), p = add(q.at, scale({ x: -q.along.z, z: q.along.x }, off)), y = topAt(level, p)
      for (const c of collidersIn(worldOf(level).set, { min: { x: p.x - 1.3, z: p.z - 1.3 }, max: { x: p.x + 1.3, z: p.z + 1.3 } }, (c) => inTheWay(c, y, 1.6))) if (signedDistance(c.shape, p).distance < 1.1) hit.set(c.id, `${m.toFixed(0)}m off ${off}${off === 0 ? ' MIDDLE' : ''}`)
    }
    for (const [id, where] of hit) { const k = id.replace(/\d+/g, '#'); seen.set(k, (seen.get(k) ?? 0) + 1); console.log(seed, arm, id, where) }
  })
}
console.log(roads, 'roads', [...seen].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join('; '))
