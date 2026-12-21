import { ringSight, ringPoints, signRead } from '../src/core/breach/ringSight.ts'
import { PLACE_SIGNS } from '../src/core/data/mapNight.ts'
import { wayParks } from '../src/core/testing/wayParks.ts'
const B = PLACE_SIGNS.board as any
const rows: any[] = []
for (const p of wayParks()) {
  const way = p.act.level.way!
  const legs = new Map<string, { x: number; z: number; n: number }>()
  for (const c of p.act.level.geometry.colliders) if (c.id.startsWith('view:') && c.shape.kind === 'circle') { const id = c.id.split(':')[1]!; const e = legs.get(id) ?? { x: 0, z: 0, n: 0 }; e.x += c.shape.center.x; e.z += c.shape.center.z; e.n++; legs.set(id, e) }
  const plats = [...legs.values()].map((e) => ({ x: e.x / e.n, z: e.z / e.n }))
  for (const s of way.signs ?? []) {
    const near = Math.min(...plats.map((q) => Math.hypot(q.x - s.at.x, q.z - s.at.z)), 999)
    const at = (y: number) => { const keep = { ...B.y }; if (s.place !== 'town' && s.beside !== true) { B.y.sensor = y; B.y.airfield = y } const r = ringSight(p.act.level, way, s, 2); Object.assign(B.y, keep); return r.read / r.open }
    rows.push({ park: p.name, place: s.place, job: s.job, beside: s.beside === true, near, a: at(6.5), b: at(7.75), c: at(9), d: at(10) })
  }
}
const q = (xs: number[], f: number) => [...xs].sort((a, b) => a - b)[Math.floor(f * (xs.length - 1))]!
for (const place of ['town', 'airfield', 'sensor']) for (const [name, f] of [['platform within 16 m', (r: any) => r.near <= 16], ['none', (r: any) => r.near > 16]] as const) {
  const l = rows.filter((r) => r.place === place && !r.beside && f(r)); if (!l.length) continue
  console.log(place, name, l.length, ...(['a', 'b', 'c', 'd'] as const).map((k) => `${{ a: 6.5, b: 7.75, c: 9, d: 10 }[k]} m: least ${q(l.map((r) => r[k]), 0).toFixed(3)} p10 ${q(l.map((r) => r[k]), .1).toFixed(3)} med ${q(l.map((r) => r[k]), .5).toFixed(3)} |`))
}
for (const r of rows.filter((r) => ['compact', 'sprawling', 'exposed'].includes(r.park))) console.log(r.park, r.place, r.job ?? '', 'near', r.near.toFixed(1), r.beside ? 'beside' : '', r.a.toFixed(3), r.b.toFixed(3), r.c.toFixed(3))
console.log('town least', rows.filter((r) => r.place === 'town').sort((x, y) => x.a - y.a).slice(0, 6).map((r) => `${r.park} ${r.a.toFixed(3)}`).join(', '))
