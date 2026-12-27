// What of the walls' list (tools/play/walls.ts --json=FILE) lies where, so that a cause is mended and not a place:
//
//   node tools/play/wallsWhere.ts FILE.json WHAT [--kind=through] [--rows=30]
//
// For every place of the kind and the cause: the nearest body and how far off it he stands; what of the land stands by him; and in a house, whose plan and where in the plan's own frame, to the half metre.
import { readFileSync } from 'node:fs'
import { cos, sin } from '../../src/core/geom/exactMath.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { placed, turnOf } from '../../src/level/built.ts'
import type { House } from '../../src/contract/houses.ts'
import { startOf } from './one-night.ts'
import type { Place } from './wallsOf.ts'

const args = process.argv.slice(2), [file, what] = args.filter((a) => !a.startsWith('--')) as [string, string], said = (name: string, or: string): string => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const kind = said('kind', 'through'), rows = JSON.parse(readFileSync(file, 'utf8')) as { readonly place: string; readonly seed: number | null; readonly places: readonly Place[] }[]
/** A place in a house's own frame: `placed` turned back. */
const inPlan = (h: House, p: Vec2): Vec2 => { const o = placed(h, { x: 0, z: 0 }), t = -turnOf(h), d = { x: p.x - o.x, z: p.z - o.z }; return { x: d.x * cos(t) + d.z * sin(t), z: -d.x * sin(t) + d.z * cos(t) } }
const tally = new Map<string, { n: number; size: number; near: number[]; at: string[] }>()
for (const r of rows) {
  const these = r.places.filter((p) => p.kind === kind && p.what === what), act = these.length === 0 ? undefined : startOf(r.place, r.seed ?? undefined)?.act
  if (act === undefined) continue
  const { level } = act, { land } = level
  for (const p of these) {
    const near = level.geometry.colliders.filter((c) => c.blocksMove).map((c) => ({ c, d: signedDistance(c.shape, p.at).distance })).sort((a, b) => a.d - b.d)[0]!
    const stand = land?.stands.map((s) => ({ s, d: distance(s.at, p.at) })).sort((a, b) => a.d - b.d)[0]
    const house = (level.houses?.houses ?? []).map((h) => ({ h, q: inPlan(h, p.at) })).filter(({ q }) => q.x > -4 && q.z > -4 && q.x < 240 && q.z < 90).sort((a, b) => distance(a.h.at, p.at) - distance(b.h.at, p.at))[0]
    const by = what === 'built.house' && house !== undefined ? `${house.h.plan} ${(Math.round(house.q.x * 2) / 2).toFixed(1)},${(Math.round(house.q.z * 2) / 2).toFixed(1)} over ${(p.at.y - groundAt(level, p.at)).toFixed(1)}`
      : `${near.c.id.replace(/[\d.]+/g, '#')}${stand !== undefined && stand.d < 4 ? ` by ${stand.s.kind} ${stand.s.look === undefined ? stand.s.of ?? '' : `${stand.s.look.of} ${stand.s.look.piece}`}` : ''}`
    const t = tally.get(by) ?? { n: 0, size: 0, near: [], at: [] }
    t.n++
    t.size += p.size
    t.near.push(near.d)
    if (t.at.length < 2) t.at.push(`${r.place}:${r.seed ?? ''} ${p.at.x.toFixed(1)},${p.at.z.toFixed(1)},${p.at.y.toFixed(1)}`)
    tally.set(by, t)
  }
}
for (const [k, t] of [...tally].sort((a, b) => b[1].size - a[1].size).slice(0, Number(said('rows', '30')))) { const q = [...t.near].sort((a, b) => a - b); console.log(String(t.size).padStart(6), String(t.n).padStart(5), k.padEnd(56), `off ${q[0]!.toFixed(2)} ${q[Math.floor(q.length / 2)]!.toFixed(2)} ${q.at(-1)!.toFixed(2)} `, t.at.join('; ')) }
