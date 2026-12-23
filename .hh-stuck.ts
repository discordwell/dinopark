import { oneNight } from './src/core/testing/oneNight.ts'
import { groundAt, floorAt, worldOf } from './src/core/ground/world.ts'
import { onwardTo, wayBetween, PERSON, netOf } from './src/core/ground/ways.ts'
import { signedDistance } from './src/core/geom/shapes.ts'
const l = oneNight('compact').level
const goal = { ...l.rooms![0]!.mast.at, y: groundAt(l, l.rooms![0]!.mast.at) }
const p = { x: 280.5, z: 151.0, y: -2.05 }
console.log('goal', goal, 'onward', onwardTo(l, p, goal), onwardTo(l, {x:281.3,z:151.6,y:-2.05}, goal))
console.log('way', wayBetween(l, PERSON, {x:281.3,z:151.6,y:-2.05}, goal)!.at.slice(0,8).map(q=>`${q.x.toFixed(2)},${q.z.toFixed(2)},${q.y.toFixed(2)}`).join(' '))
for (const c of l.geometry.colliders) { const d = signedDistance(c.shape, p); if (d.distance < 1.6) console.log(c.id, JSON.stringify(c.shape), JSON.stringify(c.band), c.blocksMove, d.distance.toFixed(2)) }
for (let z = 149; z <= 156; z += 0.5) { let s = z.toFixed(1)+' '; for (let x = 277; x <= 286; x += 0.5) s += groundAt(l,{x,z}).toFixed(1).padStart(5); console.log(s) }
console.log(JSON.stringify(l.land!.crossings.filter(c=>c.id==='drain:4')), JSON.stringify(l.land!.ways.filter(w=>w.id==='ditch:4')))
console.log(JSON.stringify(l.animals.find(a=>a.pen===4 as any)!.cells.slice(0,3)), l.land!.pits.filter(q=>/4/.test(q.id)).map(q=>JSON.stringify(q)).join('\n'))
