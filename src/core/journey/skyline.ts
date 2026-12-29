/**
 * R381: his own skyline from a road: of each area the road comes from, goes to or goes by, what he built there that stands tall, each where it stands behind that area's gate, and the lights that burn on it
 * (data/skyline.ts). From the island and the road as it is laid; nothing a walk or a hunter knows of. Pure.
 */
import type { RoadLevel, Skyline } from '../../contract/journey.ts'
import type { PublicPark } from '../../contract/park.ts'
import { cutArea, type Cuttable } from '../areas/night.ts'
import { wayLevelOf } from '../breach/mapNight.ts'
import type { HeartId } from '../data/areas.ts'
import { CABLE } from '../data/ownNight.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { SKYLINE as K, SLEEPS } from '../data/skyline.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, forward, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { createRng } from '../rng.ts'

type Spot3 = readonly [x: number, y: number, z: number]
interface Raw { readonly bars: { readonly a: Spot3; readonly b: Spot3; readonly thick: number }[]; readonly blocks: { readonly at: Vec2; readonly half: readonly [number, number]; readonly turn: number; readonly high: number; readonly top: 'flat' | 'roof' | 'rock' }[]; readonly lights: { readonly at: Spot3; readonly window: boolean }[] }

/** What stands in an area, in its own ground's metres. */
export function standsIn(park: Pick<PublicPark, 'stands' | 'coasters' | 'own' | 'views'>, seed: number): Raw {
  const out: Raw = { bars: [], blocks: [], lights: [] }, rng = createRng(seed).fork('skyline'), masts: Vec2[] = []
  for (const s of park.stands ?? []) {
    const at = { x: (s.x + s.w / 2) * M, z: (s.y + s.d / 2) * M }
    if (s.what === 'mast') { masts.push(at); out.bars.push({ a: [at.x, 0, at.z], b: [at.x, s.highM * K.high.mast, at.z], thick: K.mast.thick }) }
    if (s.highM < 10 || s.walls === 'open' || s.what === 'mast') continue
    const slept = (SLEEPS as readonly string[]).includes(s.what), silo = s.what === 'silo', rock = s.what === 'crag', high = s.highM * (silo ? K.high.silo : rock ? K.high.crag : K.high.house)
    const half: [number, number] = [(s.w * M * K.ground * (silo ? 0.4 : 1)) / 2, (s.d * M * K.ground * (silo ? 0.4 : 1)) / 2]
    out.blocks.push({ at, half, turn: 0, high, top: rock ? 'rock' : slept || silo ? 'flat' : 'roof' })
    if (s.walls !== 'rooms') continue
    for (let i = 0; i < (slept ? K.windows.slept : K.windows.else); i++) {
      // On any of its four fronts, so that one or another is seen from wherever he stands.
      const front = rng.int(4), along = rng.next() * 1.5 - 0.75, up = high * (0.28 + 0.5 * rng.next()), out_ = 0.6
      const [dx, dz] = front < 2 ? [along * half[0], (front === 0 ? 1 : -1) * (half[1] + out_)] : [(front === 2 ? 1 : -1) * (half[0] + out_), along * half[1]]
      out.lights.push({ at: [at.x + dx, up, at.z + dz], window: true })
    }
  }
  // The net of the cliffs, from each mast's head to the next two.
  for (const m of masts) for (const n of [...masts].filter((o) => o !== m).sort((a, b) => distance(a, m) - distance(b, m)).slice(0, 2)) out.bars.push(...hung([m.x, 52 * K.high.mast, m.z], [n.x, 52 * K.high.mast, n.z], K.cable.thick))
  for (const c of park.coasters ?? []) {
    const n = Math.max(6, Math.round(c.long / K.rails.every)), at = (i: number): Spot3 => { const m = (c.long * (i % n)) / n, p = c.path.reduce((a, q) => (Math.abs(q.m - m) < Math.abs(a.m - m) ? q : a)); return [p.x, p.y * K.high.coaster, p.z] }
    for (let i = 0; i < n; i++) {
      out.bars.push({ a: at(i), b: at(i + 1), thick: K.rails.thick })
      if (i % Math.round(K.posts.every / K.rails.every) === 0 && at(i)[1] > 3) out.bars.push({ a: [at(i)[0], 0, at(i)[2]], b: at(i), thick: K.posts.thick })
    }
  }
  for (const l of [...(park.own?.lines ?? []), ...(park.own?.passing ?? [])]) {
    // Of one from zone to zone what stands in this one, and its cable to where the zone ends.
    const head = l.posts.map((p): Spot3 => [p.x, CABLE.floorM[p.what] + K.cable.over, p.z]), here = ({ a, b }: Raw['bars'][number]): boolean => l.within === undefined || l.within.some((q) => [a, b].every(([x, , z]) => x >= q.min.x && x <= q.max.x && z >= q.min.z && z <= q.max.z))
    head.forEach((h, i) => {
      const { what, away } = l.posts[i]!, on = head[i + 1] ?? (l.ring ? head[0] : undefined)
      if (!away) out.bars.push({ a: [h[0], 0, h[2]], b: h, thick: K.mast.thick * (what === 'station' ? 1.6 : 0.8) })
      if (on !== undefined) out.bars.push(...hung(h, on, K.cable.thick).filter(here))
      if (what === 'station' && !away) out.lights.push({ at: [h[0], h[1] - 1.5, h[2]], window: false })
    })
  }
  // The decks he set by his pens, every so many with its lamp.
  park.views.forEach((v, i) => { if (i % K.decks.every === 0) { const p = cellCentreWorld(v.cells[0]!, M); out.lights.push({ at: [p.x, K.decks.high, p.z], window: false }) } })
  return out
}
/** A rope from one head to another, in four lengths that hang. */
function hung(a: Spot3, b: Spot3, thick: number): Raw['bars'] {
  const long = distance({ x: a[0], z: a[2] }, { x: b[0], z: b[2] }), at = (t: number): Spot3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * K.cable.sag * long * t * (1 - t), a[2] + (b[2] - a[2]) * t]
  return [0, 1, 2, 3].map((i) => ({ a: at(i / 4), b: at((i + 1) / 4), thick }))
}

/** How many times as high as it is a thing stands, seen from so far (game/horror/skyline.ts draws it so). */
export const standsHigher = (far: number): number => Math.sqrt(Math.max(1, far / K.as))

/** How far a place is from the nearest of the road's arms. */
export const offRoad = (road: Pick<RoadLevel, 'lines'>, p: Vec2): number => Math.min(...road.lines.flatMap((l) => l.slice(1).map((b, i) => distance(p, nearestOn(l[i]!, b, p)))))
const nearestOn = (a: Vec2, b: Vec2, p: Vec2): Vec2 => { const d = sub(b, a), n = d.x * d.x + d.z * d.z; return n === 0 ? a : add(a, scale(d, Math.max(0, Math.min(1, ((p.x - a.x) * d.x + (p.z - a.z) * d.z) / n)))) }

/** All of it as it stands from this road, on the road's own ground; nothing that would stand on the road itself or close by it (SKYLINE.clear). */
export function skylineOf(isle: Cuttable, road: RoadLevel): Skyline {
  const out: { -readonly [K in keyof Skyline]: Skyline[K][number][] } = { bars: [], blocks: [], lights: [] }
  const places: { readonly area: HeartId; readonly at: Vec2; readonly yaw: number }[] = [
    ...road.ends.flatMap((e, i) => (e.to === 'town' ? [] : [{ area: i === 0 ? road.spec.from : (e.to as HeartId), at: e.at, yaw: e.yaw }])),
    ...(road.shut ?? []).map((g) => ({ area: g.area, at: g.at, yaw: g.yaw })),
  ]
  for (const { area, at, yaw } of places) {
    const cut = cutArea(isle, area)
    if (cut === null) continue
    const gate = wayLevelOf(cut.act).town.gate, [r, f] = [right(gate.yaw), forward(gate.yaw)], [across, into] = [scale(right(yaw), -1), scale(forward(yaw), -1)]
    const to = ([x, y, z]: Spot3): Spot3 => { const d = sub({ x, z }, gate.at), p = add(at, add(scale(across, d.x * r.x + d.z * r.z), scale(into, d.x * f.x + d.z * f.z))); return [p.x, y, p.z] }
    const raw = standsIn(cut.act.park, isle.seed * 8 + places.length), clear = (x: number, z: number, wide = 0): boolean => offRoad(road, { x, z }) - wide >= K.clear, [o, x1] = [to([0, 0, 0]), to([1, 0, 0])], turn = exact.atan2(-(x1[2] - o[2]), x1[0] - o[0])
    out.bars.push(...raw.bars.map((b) => ({ ...b, a: to(b.a), b: to(b.b) })).filter(({ a, b }) => clear((a[0] + b[0]) / 2, (a[2] + b[2]) / 2)))
    out.lights.push(...raw.lights.map((l) => ({ ...l, at: to(l.at) })).filter(({ at: [x, , z] }) => clear(x, z)))
    out.blocks.push(...raw.blocks.map((b) => { const [x, , z] = to([b.at.x, 0, b.at.z]); return { ...b, at: { x, z }, turn } }).filter((b) => clear(b.at.x, b.at.z, Math.max(...b.half))))
  }
  return out
}
