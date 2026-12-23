// node .audit/og/spot.ts PLACE SEED X Z R : what stands about a place on the one night, and where a body fits
import { nightAtTheDoor } from '../../tools/play/night.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { shapeBounds } from '../../src/core/geom/shapes.ts'
import { fitsAt, floorAt, worldOf } from '../../src/core/ground/world.ts'
import { HEIGHTS } from '../../src/core/data/ground.ts'
const [place = 'landing@22', seed = '7', X = '115.2', Z = '263.5', R = '4', Y = '-2.1'] = process.argv.slice(2)
const [x, z, r, y] = [X, Z, R, Y].map(Number) as [number, number, number, number]
const { act } = nightAtTheDoor(place, Number(seed), { way: 'map', night: 'one' })
const w = worldOf(act.level)
for (const c of collidersIn(w.set, { min: { x: x - r, z: z - r }, max: { x: x + r, z: z + r } })) { const b = shapeBounds(c.shape); console.log(c.id, c.shape.kind, `${b.min.x.toFixed(2)},${b.min.z.toFixed(2)} to ${b.max.x.toFixed(2)},${b.max.z.toFixed(2)}`, 'band', c.band ? `${c.band.from.toFixed(2)}..${c.band.to.toFixed(2)}` : 'all', c.blocksMove ? 'stops' : '', c.lets ?? '') }
console.log('rows z', (z - r).toFixed(1), 'to', (z + r).toFixed(1), 'every 0.5; # neither, c crouched only, . upright')
for (let q = z - r; q <= z + r; q += 0.5) {
  let row = ''
  for (let p = x - r * 2; p <= x + r * 2; p += 0.5) { const f = floorAt(w, { x: p, z: q }, y); row += fitsAt(w, { x: p, z: q }, f, 0.35, 1.75) ? '.' : fitsAt(w, { x: p, z: q }, f, 0.35, 1.15) ? 'c' : '#' }
  console.log(q.toFixed(1), row, floorAt(w, { x, z: q }, y).toFixed(2))
}
const land = act.level.land!
console.log('runs', land.runs.filter((q) => q.kind === 'chute').map((q) => [q.id, q.a, q.b, q.top]), 'crossings', land.crossings.filter((c) => Math.abs((c.a.x + c.b.x) / 2 - x) < 30 && Math.abs((c.a.z + c.b.z) / 2 - z) < 30))
console.log(JSON.stringify(HEIGHTS))
const near = (q: { x: number; z: number }): boolean => Math.abs(q.x - x) < 26 && Math.abs(q.z - z) < 26
console.log('pits', land.pits.filter((p) => p.box.min.x < x + 26 && p.box.max.x > x - 26 && p.box.min.z < z + 26 && p.box.max.z > z - 26).map((p) => [p.id, p.y, p.box]))
console.log('pads', land.pads.filter((p) => p.box.min.x < x + 26 && p.box.max.x > x - 26 && p.box.min.z < z + 26 && p.box.max.z > z - 26).map((p) => p.box))
console.log('ways', land.ways.filter((q) => q.at.some(([a, b]) => near({ x: a, z: b }))).map((q) => [q.id, q.kind, q.half, q.at.filter(([a, b]) => near({ x: a, z: b })).map((t) => t.map((v) => +v.toFixed(1)).join(','))].join(' ')))
console.log('houses', act.level.houses?.houses.map((h) => [h.key, h.at.x, h.at.z, h.turn]), act.level.houses?.area.map((b) => `${b.min.x},${b.min.z} to ${b.max.x},${b.max.z}`))
if (process.argv[8]) { const pen = Number(process.argv[8]); const h = act.level.rooms!.flatMap((q) => q.hatches).find((q) => q.pen === pen)!; console.log('hatch', JSON.stringify(h)) }
