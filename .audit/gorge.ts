// node .audit/gorge.ts <seed>: the ground and the floors where the cliffs' net is laid
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { Isle } from '../src/core/areas/state.ts'
import { floorAt, groundAt, worldOf } from '../src/core/ground/world.ts'
import { collidersIn } from '../src/core/geom/colliders.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg } from '../src/core/journey/legs.ts'
const isle = deserialize(readFileSync(`.audit/isles/${process.argv[2]}-16.v8`)) as Isle, j = startJourney(isle), k = j.areas.indexOf('aviary')
const { level } = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area: 'aviary' } }), u = level.unasked!, w = worldOf(level)
console.log(u, level.houses?.houses.map((h) => `${h.key}:${h.plan}@${h.at.x},${h.at.z}/${h.turn}`).join(' '))
const f = { x: Math.sin(u.facing), z: Math.cos(u.facing) }, s = { x: f.z, z: -f.x }
for (let d = -3; d <= 4; d++) console.log(d, [-3, -2, -1, 0, 1, 2, 3].map((q) => { const p = { x: u.at.x + f.x * d + s.x * q, z: u.at.z + f.z * d + s.z * q }; return `${groundAt(level, p).toFixed(1)}/${floorAt(w, p, -4).toFixed(1)}` }).join(' '))
console.log(collidersIn(w.set, { min: { x: u.at.x - 3, z: u.at.z - 3 }, max: { x: u.at.x + 3, z: u.at.z + 3 } }, () => true).map((c) => `${c.id}[${c.band?.from},${c.band?.to}]${c.blocksMove}`).join(' '))
