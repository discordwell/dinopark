// node .audit/stilewhy.ts <seed> <area> <pen>: what is in the way of a stile along the side of the pen the gate is on
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import type { Isle } from '../src/core/areas/state.ts'
import { penGround } from '../src/core/breach/roomPlace.ts'
import { withStiles } from '../src/core/breach/stiles.ts'
import { collidersIn } from '../src/core/geom/colliders.ts'
import { signedDistance } from '../src/core/geom/shapes.ts'
import { clear } from '../src/core/ground/sight.ts'
import { groundAt, isEdge, worldOf } from '../src/core/ground/world.ts'
import { startJourney } from '../src/core/journey/areas.ts'
import { layLeg } from '../src/core/journey/legs.ts'
const [seed, area, pen] = process.argv.slice(2)
const isle = deserialize(readFileSync(`${process.env.ISLES ?? '.audit/isles'}/${seed}-16.v8`)) as Isle, j = startJourney(isle), k = j.areas.indexOf(area as never)
const { level } = layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area: j.areas[k]! } }), gate = level.way!.town.gate
const h = level.rooms!.flatMap((r) => r.hatches).find((x) => (x.pen as number) === Number(pen))!, g = penGround(level, h)
console.log('again', withStiles(level).stiles?.length, 'fence', h.fence, 'stall', h.stall !== undefined, 'sees', clear(level, { ...h.at, y: groundAt(level, h.at) + 1.62 }, { x: gate.at.x - Math.sin(gate.yaw) * 1.5, z: gate.at.z - Math.cos(gate.yaw) * 1.5, y: groundAt(level, gate.at) + 9.4 }), 'yaw', gate.yaw, g)
const d = { x: gate.at.x - h.at.x, z: gate.at.z - h.at.z }, tx = d.x > 0 ? (g.max.x - h.at.x) / d.x : (g.min.x - h.at.x) / d.x, tz = d.z > 0 ? (g.max.z - h.at.z) / d.z : (g.min.z - h.at.z) / d.z, t = Math.min(tx, tz)
const out = tx < tz ? { x: Math.sign(d.x), z: 0 } : { x: 0, z: Math.sign(d.z) }, m = { x: h.at.x + d.x * t, z: h.at.z + d.z * t }
console.log('meets', m, out)
for (let off = -15; off <= 15; off += 1.5) {
  const at = { x: m.x - out.z * off, z: m.z + out.x * off }, heights = [-5, -3, -1.6, 1.6, 3, 5].map((q) => groundAt(level, { x: at.x + out.x * q, z: at.z + out.z * q }).toFixed(1)), ids = new Set<string>()
  for (let q = -6.5; q <= 5; q += 0.5) { const p = { x: at.x + out.x * q, z: at.z + out.z * q }; for (const c of collidersIn(worldOf(level).set, { min: { x: p.x - 1.2, z: p.z - 1.2 }, max: { x: p.x + 1.2, z: p.z + 1.2 } }, (x) => x.blocksMove && !isEdge(x))) if (signedDistance(c.shape, p).distance < 0.97) ids.add(`${c.id}@${q}`) }
  console.log(off, heights.join(' '), [...ids].slice(0, 5).join(' '))
}
