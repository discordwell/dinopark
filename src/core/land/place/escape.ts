/**
 * What the escape has left on the ground (R452; the owner, 2026-12-27: "something that makes sense to be there because a dinosaur escape is chaoic"): few and large, each where people or animals ran. Beside
 * his yards the stores' crates burst; off a lane a feed cart run over; by the walk from the pens that broke to the way out a jeep on its side and what families let go of; and a stand of his by a broken pen
 * knocked down where it stood. Nothing lies on a way, in a cut, or where the day has something. The same night lays the same.
 */
import { assetSpec } from '../../../contract/asset-names.ts'
import type { LandLevel, LandThing } from '../../../contract/land.ts'
import { ESCAPE } from '../../data/land.ts'
import { collidersIn, type ColliderSet } from '../../geom/colliders.ts'
import { atan2, cos, sin } from '../../geom/exactMath.ts'
import { signedDistance } from '../../geom/shapes.ts'
import { add, distance, scale, type Vec2 } from '../../geom/vec2.ts'
import { alongWay, groundOf, hash, surfaceAt } from '../ground.ts'
import { outOfCuts, type Cuts } from './cuts.ts'
import { resampled } from './net.ts'
import { inside, middleOf, type Site } from './site.ts'

/** The things of the land with what the escape added and threw down. `out`: where he leaves it, the way people ran. */
export function escaped(site: Site, land: LandLevel, cuts: Cuts, solids: ColliderSet, out: Vec2, seed: number): readonly LandThing[] {
  const broken = site.pens.filter((p) => !p.whole).map((p) => middleOf(p.box)), from = broken.length > 0 ? broken : site.pens.length > 0 ? site.pens.map((p) => middleOf(p.box)) : site.zones.map((z) => z.mast)
  const near = (p: Vec2): number => Math.min(...from.map((q) => distance(p, q))), roll = (p: Vec2, k: number): number => hash(Math.round(p.x) + k * 131 + (seed & 1023), Math.round(p.z))
  const laid: LandThing[] = []
  const room = (p: Vec2, r: number): boolean =>
    inside(site.bounds, p, -r - 3) && distance(p, out) > ESCAPE.offGate + r && !site.kept.some((b) => inside(b, p, r + 0.5)) && !(site.leaves && inside(site.leaves, p, r)) && outOfCuts(cuts, p) > r + 0.6 && land.ways.every((w) => w.bare === true || alongWay(w, p.x, p.z).d > w.half + r * 0.8) &&
    collidersIn(solids, { min: { x: p.x - r - 1, z: p.z - r - 1 }, max: { x: p.x + r + 1, z: p.z + r + 1 } }, (c) => c.blocksMove).every((c) => signedDistance(c.shape, p).distance > r + 0.4) &&
    [...land.things, ...laid].every((t) => distance(t.at, p) > r + 2) && land.stands.every((s) => distance(s.at, p) > r + s.radius + (s.half ?? 0) + 0.5) && land.lamps.every((l) => distance(l.at, p) > r + 0.6)
  const put = (asset: LandThing['asset'], at: Vec2, facing: number, more: Partial<LandThing> = {}): void => void laid.push({ id: `escape:${asset}:${laid.length}`, asset, at, facing, ...more })
  /** The places beside ways of a kind, so far off their middle, with the way along there: the best of them by `worth`, `count` of them and none near another. */
  const beside = (kind: 'walk' | 'road', off: number, r: number, count: number, worth: (p: Vec2) => number, lay: (at: Vec2, along: Vec2) => void): void => {
    const places = land.ways.filter((w) => w.kind === kind && w.id.startsWith(`${kind}:`)).flatMap((w) => {
      const line = resampled(w.at.map(([x, z]) => ({ x, z })), 6)
      return line.slice(1).flatMap((b, i) => { const a = line[i]!, l = Math.max(1e-6, distance(a, b)), u = { x: (b.x - a.x) / l, z: (b.z - a.z) / l }, mid = scale(add(a, b), 0.5); return [1, -1].map((s) => ({ at: add(mid, scale({ x: -u.z, z: u.x }, s * (w.half + off))), u })) })
    }).map((p) => ({ ...p, worth: worth(p.at) + 14 * roll(p.at, laid.length + 1) })).sort((p, q) => q.worth - p.worth)
    const mine: Vec2[] = []
    for (const p of places) {
      if (mine.length >= count) return
      if (mine.some((m) => distance(m, p.at) < ESCAPE.apart) || !room(p.at, r)) continue
      mine.push(p.at)
      lay(p.at, p.u)
    }
  }
  /** On the way from the pens that broke to the way out: the nearer to the straight line between them the better. */
  const ran = (p: Vec2): number => -Math.min(...from.map((q) => distance(p, q) + distance(p, out) - distance(q, out)))
  const yaw = (u: Vec2, by: number): number => atan2(u.x, u.z) + by
  beside('walk', 2.4, 2.2, 1, (p) => ran(p) - Math.abs(near(p) - 45) * 0.5, (at, u) => put('prop.jeep', at, yaw(u, 0.5 + roll(at, 3)), { roll: ESCAPE.jeep.roll, up: ESCAPE.jeep.up }))
  beside('road', 2, 1.7, ESCAPE.carts, (p) => -near(p) * 0.4, (at, u) => put('prop.escape', at, yaw(u, 1 + 1.4 * roll(at, 4))))
  // Beside the yards they came out of.
  for (const y of site.day.houses.filter((h) => h.what === 'yard').slice(0, ESCAPE.stores)) {
    const ring = Array.from({ length: 16 }, (_, k) => { const [x, z] = [[27, 0], [0, 27], [-27, 0], [0, -27]][k % 4]!, s = (Math.floor(k / 4) - 1.5) * 9; return { x: y.at.x + x! + (x === 0 ? s : 0), z: y.at.z + z! + (z === 0 ? s : 0) } })
    const at = ring.filter((p) => room(p, 1.9)).sort((a, b) => ran(b) + 20 * roll(b, 5) - ran(a) - 20 * roll(a, 5))[0]
    if (at !== undefined) put('prop.escape', at, 6.28 * roll(at, 6), { variant: 1 })
  }
  beside('walk', 0.9, 0.9, ESCAPE.dropped, ran, (at, u) => put('prop.dropped', at, yaw(u, 3 * roll(at, 7))))
  /** Whether a stand of his would lie on the ground: on its side it reaches nearly as far about it as it was high, and one by a keepers' road hung with its awning over the drop, a box in the air (outside look at 336, row 11); nor does one over a river's bank or the edge of the land (islands 5 and 14, 2027-01-01). */
  const ground = groundOf(land), lies = (t: LandThing): boolean => {
    const reach = assetSpec(t.asset).size[1] * 0.9, foot = surfaceAt(ground, t.at.x, t.at.z)
    return outOfCuts(cuts, t.at) > reach && inside(site.bounds, t.at, -reach) && Array.from({ length: 16 }, (_, k) => (k * Math.PI) / 8).every((a) => foot - surfaceAt(ground, t.at.x + cos(a) * reach, t.at.z + sin(a) * reach) < ESCAPE.knocked.falls)
  }
  // Of his stands the nearest to a pen that broke lies where it was knocked over.
  const down = broken.length === 0 ? [] : land.things.filter((t) => t.asset === 'prop.ices' && near(t.at) < ESCAPE.knocked.metres && lies(t)).sort((a, b) => near(a.at) - near(b.at)).slice(0, ESCAPE.knocked.most)
  return [...land.things.map((t) => (down.includes(t) ? { ...t, id: `escape:${t.id}`, asset: 'prop.ices' as const, roll: ESCAPE.knocked.roll, up: ESCAPE.knocked.up } : t)), ...laid]
}
