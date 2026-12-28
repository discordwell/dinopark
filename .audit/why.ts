// What is about a place, and what holds him there: AREA=stables AT=527.6,30.4 GO=1,0 node .audit/run.mjs .audit/why.ts
import { MAN, floorAt, goes, standNear } from '../src/core/geom/drawnWorld.ts'
import { footing } from '../src/game/areas/footing.ts'
import { stageOf } from './stageOf.ts'

const { stage, ground } = stageOf(process.env.AREA as never), it = footing(stage.root, { x0: 0, z0: 0, x1: 720, z1: 480 })
let r = it.next()
while (!r.done) r = it.next()
const w = r.value, [x, z] = process.env.AT!.split(',').map(Number) as [number, number], [gx, gz] = (process.env.GO ?? '1,0').split(',').map(Number) as [number, number]
const from = standNear(w, x, z, (a, b) => ground?.up(a, b) ?? 0, undefined, 1)
console.log('up', ground?.up(x, z), 'stands', from, 'floor', from && floorAt(w, x, z, from.feet))
let s = { x, z, feet: floorAt(w, x, z, ground?.up(x, z) ?? 0), falls: 0 }
for (let i = 0; i < 20; i++) { const n = goes(w, s, gx * 0.05, gz * 0.05, 1 / 60); if (i % 4 === 0) console.log(i, n); s = n }
const R = 0.6
for (let t = 0; t < w.sort.length; t++) {
  const p = [0, 1, 2].map((k) => [w.at[t * 9 + k * 3]!, w.at[t * 9 + k * 3 + 1]!, w.at[t * 9 + k * 3 + 2]!] as const), lo = (k: 0 | 1 | 2): number => Math.min(...p.map((q) => q[k])), hi = (k: 0 | 1 | 2): number => Math.max(...p.map((q) => q[k]))
  if (lo(0) > s.x + R || hi(0) < s.x - R || lo(2) > s.z + R || hi(2) < s.z - R || hi(1) < s.feet + 0.2 || lo(1) > s.feet + MAN.tall) continue
  console.log('sort', w.sort[t], p.map((q) => q.map((v) => v.toFixed(2)).join(',')).join(' | '))
}
