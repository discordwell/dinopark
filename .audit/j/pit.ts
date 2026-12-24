import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { goalsOf } from '../../src/core/journey/areas.ts'
import { cutJourney, layLeg, legAfter } from '../../src/core/journey/legs.ts'
import { shutOff } from '../../src/core/breach/wayThrough.ts'
import { groundAt, stopsAt, worldOf } from '../../src/core/ground/world.ts'
import { writeFileSync } from 'node:fs'
const isle = playIsle(1, landingZoo(1), 'sensible', 24, { desk: 'good' }).isle, j = cutJourney(isle)!.act.journey!, road = legAfter(isle, { ...j, done: ['landing'] }, 'road'), act = layLeg(isle, legAfter(isle, road, goalsOf(road)[0]!)), { level } = act
const [h] = shutOff(level).held, at = h!.at
console.log('held', h!.square, at, h!.pen, h!.through())
for (let z = at.z - 6; z <= at.z + 6; z += 0.5) console.log(Array.from({ length: 26 }, (_, i) => { const p = { x: at.x - 6.5 + i * 0.5, z }; const y = groundAt(level, p); return y.toFixed(1).padStart(5) }).join(''))
const near = (p: any, r = 7): boolean => Math.hypot(p.x - at.x, p.z - at.z) < r
for (const c of level.geometry.colliders) { const s = c.shape, p = s.kind === 'circle' ? s.center : s.kind === 'wall' ? { x: (s.a.x + s.b.x) / 2, z: (s.a.z + s.b.z) / 2 } : { x: (s.min.x + s.max.x) / 2, z: (s.min.z + s.max.z) / 2 }; if (near(p, 4.5) && !c.id.startsWith('edge:')) console.log(c.id, c.lets ?? '', JSON.stringify(c.band), JSON.stringify(s)) }
console.log(level.land!.crossings.filter((c) => near(c.a, 30) || near(c.b, 30)).map((c) => JSON.stringify(c)).join('\n'), level.land!.ramps.filter((r) => near({ x: r.foot[0], z: r.foot[1] }, 25)).map((r) => JSON.stringify(r)).join('\n'))
