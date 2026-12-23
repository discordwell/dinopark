import { nightAtTheDoor } from '../../tools/play/night.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { shapeBounds } from '../../src/core/geom/shapes.ts'
import { fitsAt, floorAt, groundAt, worldOf } from '../../src/core/ground/world.ts'
const [place = "stables@22", seed = "7", pen = "9"] = process.argv.slice(2)
const { act } = nightAtTheDoor(place, Number(seed), { way: 'map', night: 'one' })
const h = act.level.rooms!.flatMap((q) => q.hatches).find((q) => q.pen === Number(pen))!
console.log(JSON.stringify(h)); const { x, z } = h.gate.outside, w = worldOf(act.level), r = 12
for (const c of collidersIn(w.set, { min: { x: x - r, z: z - r }, max: { x: x + r, z: z + r } })) if (!c.id.startsWith('edge:')) { const b = shapeBounds(c.shape); console.log(c.id, `${b.min.x.toFixed(1)},${b.min.z.toFixed(1)} to ${b.max.x.toFixed(1)},${b.max.z.toFixed(1)}`, c.band ? `${c.band.from.toFixed(1)}..${c.band.to.toFixed(1)}` : 'all', c.blocksMove ? 'stops' : '') }
for (let q = z - r; q <= z + r; q += 1) { let row = ''; for (let p = x - r; p <= x + r; p += 1) { const g = groundAt(act.level, { x: p, z: q }), f = floorAt(w, { x: p, z: q }, g); row += fitsAt(w, { x: p, z: q }, f, 0.35, 1.15) ? (g < -0.4 ? 'v' : g > 0.6 ? '^' : '.') : '#' } console.log(q.toFixed(1), row) }
console.log(act.level.land!.ways.filter((v) => v.at.some(([a, b]) => Math.abs(a - x) < r && Math.abs(b - z) < r)).map((v) => `${v.id} ${v.kind}`), act.level.land!.pads.filter((v) => v.box.min.x < x + r && v.box.max.x > x - r && v.box.min.z < z + r && v.box.max.z > z - r).map((v) => v.box))
