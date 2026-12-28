/**
 * The country a road goes through (R340, R343), as the night's ground has it (src/contract/land.ts): the road between its ditches, the river
 * under its bridge, footpaths off into the wood and back, and all along it something to be behind. Made of what the areas' own land is made of
 * (LAND_CHARACTERS), so the same feet, eyes and pictures know it. From the road's spec alone: the same road every time it is laid. Pure.
 */
import type { RoadSpec, ShutGate, TownEnd } from '../../contract/journey.ts'
import type { LandCharacter, LandCrossing, LandLamp, LandLevel, LandPoint, LandStand, LandStop, LandWay } from '../../contract/land.ts'
import { AS_PRINTED, ROAD_LIES } from '../data/journey.ts'
import { SHUT_GATE } from '../data/dear.ts'
import { LAND, LAND_CHARACTERS } from '../data/land.ts'
import { areaSpec, type HeartId } from '../data/areas.ts'
import { add, distance, forward, scale, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { standOf } from '../land/place/dress.ts'
import { createRng } from '../rng.ts'
import { ROAD_GROUND, type Lies } from './roadLies.ts'
import { evenly, metresOf, offLine, pointAlong } from './roadLine.ts'
import { townLand } from './townEnd.ts'
import { landEnds, type LandEnds } from './landEnds.ts'
import { wildPlaces } from './wildPlaces.ts'
import { WILD } from '../data/wild.ts'

const L = ROAD_LIES

/** What the land round an area is made of out on its road. */
const COUNTRY: Readonly<Record<'shore' | 'meadow' | 'plain' | 'cliff' | 'high' | 'forest', LandCharacter>> = { shore: 'water', meadow: 'wood', plain: 'heaps', cliff: 'quarry', high: 'quarry', forest: 'wood' }

/** The country from the gate he comes out of on: the area's he leaves, then that of where he is going. */
export function countryOf(spec: RoadSpec): readonly LandCharacter[] {
  const of = (h: HeartId): LandCharacter => COUNTRY[spec.zones?.find((z) => z.id === h)?.land ?? areaSpec(h).land]
  const to = spec.to[0]!
  const first = of(spec.from), then = to === 'town' ? 'garden' : of(to)
  return first === then ? [first, first === 'wood' ? 'heaps' : 'wood'] : [first, then]
}

const side = (v: Vec2): Vec2 => ({ x: -v.z, z: v.x })
const point = (p: Vec2, y = 0): LandPoint => [p.x, p.z, y]
const inGround = (p: Vec2, by = 3): boolean => p.x > ROAD_GROUND.min.x + by && p.x < ROAD_GROUND.max.x - by && p.z > ROAD_GROUND.min.z + by && p.z < ROAD_GROUND.max.z - by

/** What has a place on the ground already, which nothing that is laid later stands in: a middle and how far round it is kept. */
export interface Kept { readonly at: Vec2; readonly radius: number }

/** The road's surface, in one length for its trunk and one for each arm past the fork. */
function surfaces(lies: Lies): { readonly id: string; readonly at: readonly Vec2[] }[] {
  const { lines, fork } = lies
  if (fork === null) return [{ id: 'road:0', at: lines[0]! }]
  const s = offLine(lines[0]!, fork).along
  const from = (line: readonly Vec2[], a: number, b: number): Vec2[] => { const n = Math.max(1, Math.round((b - a) / 4)); return Array.from({ length: n + 1 }, (_, i) => pointAlong(line, a + ((b - a) * i) / n).at) }
  return [{ id: 'road:trunk', at: from(lines[0]!, 0, s) }, ...lines.map((l, i) => ({ id: `road:${i}`, at: from(l, offLine(l, fork).along - 1, metresOf(l)) }))]
}

/** Two kinds of country, each round its own end of the road, so that the banks change on the way. */
export function countryAt(spec: RoadSpec, lies: Pick<Lies, 'ends'>): (p: Vec2) => LandCharacter {
  const country = countryOf(spec), start = lies.ends[0]!.at, mid = { x: (ROAD_GROUND.min.x + ROAD_GROUND.max.x) / 2, z: (ROAD_GROUND.min.z + ROAD_GROUND.max.z) / 2 }
  return (p) => (distance(p, start) < distance(mid, start) * 0.95 ? country[0]! : country[1]!)
}

/** R386: where the road's land ends: beyond its verges, its huts and the shut gates on it. */
export const endsOf = (spec: RoadSpec, lies: Lies, kept: readonly Kept[]): LandEnds => landEnds(spec, lies, kept.filter((k) => k.radius >= 2.6), countryAt(spec, lies))

/** `town`: what lies past the town's gate, on the road that goes to it (R355). */
export function roadLand(spec: RoadSpec, lies: Lies, kept: readonly Kept[], ends: LandEnds, town?: TownEnd, shut: readonly ShutGate[] = []): LandLevel {
  const rng = createRng(spec.seed).fork('country')
  const country = countryOf(spec)
  const mid = { x: (ROAD_GROUND.min.x + ROAD_GROUND.max.x) / 2, z: (ROAD_GROUND.min.z + ROAD_GROUND.max.z) / 2 }
  const start = lies.ends[0]!.at
  const out = { x: mid.x - start.x, z: mid.z - start.z }
  const zoneBox = (at: Vec2): LandLevel['zones'][number]['box'] => ({ min: { x: at.x - 60, z: at.z - 60 }, max: { x: at.x + 60, z: at.z + 60 } })
  const zones: LandLevel['zones'] = [
    { character: country[0]!, box: zoneBox(add(start, scale(out, 0.25))), pens: [], yard: start, ways: [] },
    { character: country[1]!, box: zoneBox(add(mid, scale(out, 0.75))), pens: [], yard: mid, ways: [] },
  ]
  const characterAt = countryAt(spec, lies)

  // ---- the road, the river, the bridges
  const roads = [
    ...surfaces(lies),
    // On past its gates; the town's own goes down into it.
    ...lies.ends.flatMap((e, i) => e.to === 'town' && town !== undefined ? [] : [({ id: `road:past:${i}`, at: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => add(e.at, scale(forward(e.yaw), 1 - ((L.gateIn + L.beyond.metres + 1) * k) / 8))) })]),
  ].map((s): LandWay => ({ id: s.id, kind: 'drive', half: L.half, at: s.at.map((p) => point(p)) }))
  // R381: the way in to an entrance that is shut tonight, and on behind its leaves.
  shut.forEach((g, i) => { const out = forward(g.yaw), long = g.off - 1 + 8, n = Math.ceil(long / 4); roads.push({ id: `road:shut:${i}`, kind: 'drive', half: SHUT_GATE.drive, at: Array.from({ length: n + 1 }, (_, k) => point(add(g.at, scale(out, g.off - 1 - (long * k) / n)))) }) })
  // R437: the roads that leave it and are shut tonight, and on behind that.
  lies.stubs.forEach((s, i) => { const long = s.far + AS_PRINTED.stubs.goesOn - 1, n = Math.ceil(long / 4); roads.push({ id: `road:stub:${i}`, kind: 'drive', half: L.half * 0.9, at: Array.from({ length: n + 1 }, (_, k) => point(add(s.at, scale(s.out, 1 + (long * k) / n)))) }) })
  const river: LandWay = { id: 'stream:0', kind: 'stream', half: L.river.half, at: lies.river.map((p) => point(p, LAND.streamBed)) }
  const bank = L.river.half - LAND.streamBed / LAND.streamSlope
  const crossings: LandCrossing[] = lies.bridges.map((b, i) => ({ id: `road:bridge:${i}`, kind: 'deck', a: add(b.at, scale(b.along, -bank - 0.8)), b: add(b.at, scale(b.along, bank + 0.8)), half: 2.4, upper: 0, lower: LAND.streamBed }))

  const offRoad = (p: Vec2): number => Math.min(...lies.lines.map((l) => offLine(l, p).d)) - L.half
  const offRiver = (p: Vec2): number => offLine(lies.river, p).d - L.river.half
  const clear = (p: Vec2, r: number): boolean => kept.every((k) => distance(k.at, p) > k.radius + r)

  // ---- its ditches: a length on one hand, a gap, a length on the other or on both
  const ditches: LandWay[] = []
  lies.lines.forEach((line, arm) => {
    const from = lies.fork === null || arm === 0 ? 20 : offLine(line, lies.fork).along + 14
    for (const hand of [1, -1] as const) {
      const r = rng.fork(`ditch:${arm}:${hand}`)
      let s = from + r.next() * 24
      for (let k = 0; ; k++) {
        const long = L.ditch.long[0] + (L.ditch.long[1] - L.ditch.long[0]) * r.next()
        const end = s + long
        if (end > metresOf(line) - 22) break
        const o = L.half + L.ditch.out
        const pts = Array.from({ length: Math.round(long / 4) + 1 }, (_, i) => { const q = pointAlong(line, s + (long * i) / Math.round(long / 4)); return add(q.at, scale(side(q.along), o * hand)) })
        // None through the river, over another arm or where something stands.
        if (pts.every((p) => offRoad(p) > L.ditch.out - 0.8 && offRiver(p) > 9 && clear(p, 1.6) && inGround(p))) {
          ditches.push({ id: `ditch:${arm}:${hand}:${k}`, kind: 'track', half: L.ditch.half, at: pts.map((p, i) => point(p, i === 0 || i === pts.length - 1 ? -0.1 : i === 1 || i === pts.length - 2 ? -L.ditch.deep * 0.7 : -L.ditch.deep)) })
        }
        s = end + L.ditch.gap[0] + (L.ditch.gap[1] - L.ditch.gap[0]) * r.next()
      }
    }
  })
  const offDitch = (p: Vec2): number => Math.min(99, ...ditches.map((d) => { const [a, z] = [d.at[0]!, d.at[d.at.length - 1]!]; const span = distance({ x: a[0], z: a[1] }, { x: z[0], z: z[1] }); return distance(p, { x: (a[0] + z[0]) / 2, z: (a[1] + z[1]) / 2 }) > span ? 99 : offLine(d.at.map(([x, q]) => ({ x, z: q })), p).d - d.half }))

  // ---- footpaths that leave it and come back
  const tracks: LandWay[] = []
  lies.lines.forEach((line, arm) => {
    const r = rng.fork(`tracks:${arm}`)
    const total = metresOf(line)
    const from = lies.fork === null || arm === 0 ? 34 : offLine(line, lies.fork).along + 20
    for (let s = from + r.next() * 30, k = 0; s + 70 < total; s += L.tracks.every * (0.8 + 0.4 * r.next()), k++) {
      const long = 48 + 34 * r.next()
      const off = L.tracks.out[0] + (L.tracks.out[1] - L.tracks.out[0]) * r.next()
      const hand = r.next() < 0.5 ? 1 : -1
      const at = (t: number, o: number): Vec2 => { const q = pointAlong(line, Math.min(total - 8, s + long * t)); return add(q.at, scale(side(q.along), o * hand)) }
      const pts = evenly([at(0, 0), at(0.06, off * 0.45), at(0.3, off), at(0.7, off * (0.8 + 0.3 * r.next())), at(0.94, off * 0.45), at(1, 0)], 4)
      if (pts.every((p) => ends.inside(p) > 4 && clear(p, 1)) && pts.slice(4, -4).every((p) => offRoad(p) > 5)) tracks.push({ id: `track:${arm}:${k}`, kind: 'track', half: LAND.half.track, at: pts.map((p) => point(p)) })
    }
  })

  // R386: what lies in the open land beside it.
  const wild = wildPlaces(spec, lies, ends, kept, [...tracks, ...ditches])
  const ways = [...roads, ...tracks, ...ditches, river, ...wild.ways, ...ends.lakes]
  const paths = tracks.map((t) => t.at.map(([x, z]) => ({ x, z })))
  const offTrack = (p: Vec2): number => Math.min(99, ...paths.map((t) => offLine(t, p).d - LAND.half.track))

  // ---- what stands beside it, then over the country
  const stands: LandStand[] = []
  const stood = new Map<string, LandStand[]>()
  const key = (p: Vec2): string => `${Math.floor(p.x / 8)}:${Math.floor(p.z / 8)}`
  const reachOf = (s: Pick<LandStand, 'radius' | 'half'>): number => s.radius + (s.half ?? 0)
  const roomFor = (p: Vec2, r: number, gap: number): boolean => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of stood.get(`${Math.floor(p.x / 8) + i}:${Math.floor(p.z / 8) + j}`) ?? []) if (distance(s.at, p) < reachOf(s) + r + gap) return false
    return true
  }
  const put = (s: LandStand): void => { stands.push(s); stood.set(key(s.at), [...(stood.get(key(s.at)) ?? []), s]) }
  const drawn = <T extends { readonly share: number }>(of: readonly T[], pick: number): T => {
    let left = pick * of.reduce((n, o) => n + o.share, 0)
    for (const o of of) { left -= o.share; if (left <= 0) return o }
    return of[of.length - 1]!
  }
  wild.stands.forEach(put)
  const offWild = (p: Vec2): number => Math.min(99, ...wild.sites.map((s) => distance(s.at, p) - s.radius)), sunk = [...wild.ways, ...ends.lakes].map((w) => ({ half: w.half + (w.kind === 'stream' ? 4 : 0.3), line: w.at.map(([x, z]) => ({ x, z })) }))
  const offSunk = (p: Vec2): number => Math.min(99, ...sunk.map((w) => offLine(w.line, p).d - w.half))
  lies.lines.forEach((line, arm) => {
    const r = rng.fork(`beside:${arm}`)
    const from = lies.fork === null || arm === 0 ? 14 : offLine(line, lies.fork).along + 8
    let hand: 1 | -1 = 1
    for (let s = from, k = 0; s < metresOf(line) - 12; s += (L.beside.every * (0.75 + 0.5 * r.next())) / 2, k++) {
      hand = hand === 1 ? -1 : 1
      const q = pointAlong(line, s)
      const make = drawn(LAND_CHARACTERS[characterAt(q.at)].walk.filter((b) => b.top > 1), r.next())
      const reach = make.radius + (make.half ?? 0) * 0.35
      // On the road's own verge, or past the ditch where one runs there.
      const out = L.half + L.beside.out[0] + (L.beside.out[1] - L.beside.out[0]) * r.next() + reach
      const lean = (r.next() - 0.5) * 0.7
      const by = (h: 1 | -1): Vec2 => { const p0 = add(q.at, scale(side(q.along), out * h)); return offDitch(p0) < reach + 0.3 ? add(q.at, scale(side(q.along), (L.half + L.ditch.out + L.ditch.half + 0.7 + reach) * h)) : p0 }
      // R386: where the land ends, or a place of it lies, close by the road on that hand, it stands on the other: the road itself is never without something to hide by.
      const taken = (p: Vec2): boolean => ends.inside(p) < reach + 1.2 || offWild(p) < reach + WILD.round || offSunk(p) < reach
      const p = taken(by(hand)) ? by(hand === 1 ? -1 : 1) : by(hand)
      if (!inGround(p) || taken(p) || offRoad(p) < reach * 0.8 + 0.4 || offDitch(p) < reach || offRiver(p) < 5 || offTrack(p) < reach + 0.3 || !clear(p, reach) || !roomFor(p, reach, 0.9)) continue
      put({ id: `beside:${arm}:${k}`, kind: make.kind, at: p, radius: make.radius, ...(make.half === undefined ? {} : { half: make.half }), top: make.top, yaw: exact.atan2(-q.along.z, q.along.x) + lean })
    }
  })
  {
    const r = rng.fork('over')
    const { min, max } = ROAD_GROUND
    const step = L.over.every
    for (let z = min.z + step, j = 0; z < max.z - step; z += step, j++) for (let x = min.x + step + (j % 2) * step * 0.5, i = 0; x < max.x - step; x += step, i++) {
      const [a, b, c, d, e] = [r.next(), r.next(), r.next(), r.next(), r.next()] as const
      const p = { x: x + (a - 0.5) * step * 0.9, z: z + (b - 0.5) * step * 0.9 }
      const off = offRoad(p)
      const within = ends.inside(p), wide = off > WILD.thins.from
      if (within < -WILD.beyond || c > (wide && within > 0 ? WILD.thins.share : L.over.share) || !inGround(p, 1)) continue
      const make = drawn(LAND_CHARACTERS[characterAt(p)].over, d)
      const s = standOf(make.kind, e, a * Math.PI * 2)
      const reach = reachOf(s)
      // By the river its own reeds, and no tree in the road's way.
      const wet = offRiver(p)
      if (Math.abs(within) < reach + 1.6 || (within > 0 && offWild(p) < reach + WILD.round) || offSunk(p) < reach + 0.3 || off < reach + (make.kind === 'tree' ? 3.4 : 1.6) || wet < 3.6 || offDitch(p) < reach + 0.2 || offTrack(p) < reach + 0.4 || !clear(p, reach) || !roomFor(p, reach, make.kind === 'tree' ? 1.4 : 0.8)) continue
      const reeds = wet < 11 && s.kind !== 'tree' && s.kind !== 'rock' ? standOf('reeds', e, s.yaw) : s
      put({ id: `over:${i}:${j}`, at: p, ...reeds })
    }
  }

  // Past its edge, along the road that goes on there.
  lies.ends.forEach((e, i) => {
    const r = rng.fork(`beyond:${i}`), out = scale(forward(e.yaw), -1), { trees, metres } = L.beyond, most = e.to === 'town' && town !== undefined ? 15 : L.gateIn + metres - 2
    for (let s = 5, k = 0; s < most; s += trees.every, k++) for (const hand of [1, -1] as const) {
      const p = add(add(e.at, scale(out, s + r.next() * 2)), scale(side(out), hand * (trees.out[0] + (trees.out[1] - trees.out[0]) * r.next())))
      const make = drawn(LAND_CHARACTERS[characterAt(e.at)].over, r.next()), t = standOf(make.kind, r.next(), r.next() * Math.PI * 2), off = Math.abs((p.x - e.at.x) * out.z - (p.z - e.at.z) * out.x) - L.half
      if (off > reachOf(t) + 0.6 && clear(p, reachOf(t)) && roomFor(p, reachOf(t), 0.8)) put({ id: `past:${i}:${k}:${hand}`, at: p, ...t })
    }
  })

  // ---- its lamps, most of them dead
  const lamps: LandLamp[] = []
  lies.lines.forEach((line, arm) => {
    const r = rng.fork(`lamps:${arm}`)
    const from = lies.fork === null || arm === 0 ? 30 : offLine(line, lies.fork).along + 24
    let hand: 1 | -1 = 1
    for (let s = from; s < metresOf(line) - 14; s += L.lamps.every) {
      hand = hand === 1 ? -1 : 1
      const q = pointAlong(line, s)
      const p = add(q.at, scale(side(q.along), (L.half + 0.8) * hand))
      const on = r.next() < L.lamps.burns[Math.min(3, spec.late)]!
      if (clear(p, 0.6) && offRiver(p) > 5 && !lamps.some((l) => distance(l.at, p) < 14)) lamps.push({ at: p, on })
    }
  })
  const lampless = stands.filter((s) => lamps.every((l) => distance(l.at, s.at) > reachOf(s) + 0.5))

  // ---- its edges, told by a post at every few steps (ROAD_LIES.stakes)
  const stakes: { at: Vec2; yaw: number }[] = []
  lies.lines.forEach((line, arm) => {
    const from = lies.fork === null || arm === 0 ? L.stakes.from : offLine(line, lies.fork).along + 6
    for (let s = from, hand: 1 | -1 = 1; s < metresOf(line) - 4; s += L.stakes.every / 2, hand = hand === 1 ? -1 : 1) {
      const q = pointAlong(line, s), p = add(q.at, scale(side(q.along), (L.half + L.stakes.off) * hand))
      if (offRoad(p) < L.stakes.off - 0.12 || offRiver(p) < 1 || offTrack(p) < 0.4 || !clear(p, 0.2) || !roomFor(p, 0.1, 0.25) || lamps.some((l) => distance(l.at, p) < 1.2) || stakes.some((o) => distance(o.at, p) < 2)) continue
      stakes.push({ at: p, yaw: exact.atan2(q.along.x, q.along.z) })
    }
  })

  // ---- where a round may stop: over the river, down at it, and at the bends of the footpaths
  const stops: LandStop[] = [
    ...lies.bridges.map((b) => ({ at: b.at, why: 'bridge' as const })),
    ...paths.flatMap((t) => [{ at: t[Math.floor(t.length / 2)]!, why: 'look' as const }]),
    // R386: and by every other of the places in the open land.
    ...wild.sites.flatMap((s, i) => { if (i % 2 === 1) return []; const q = lies.lines.map((l) => ({ l, o: offLine(l, s.at) })).sort((a, b) => a.o.d - b.o.d)[0]!, road = pointAlong(q.l, q.o.along).at, d = Math.max(1, distance(road, s.at)); return [{ at: add(s.at, scale({ x: road.x - s.at.x, z: road.z - s.at.z }, Math.min(0.5, (s.radius + 2) / d))), why: 'look' as const }] }),
    ...lies.lines.flatMap((l) => Array.from({ length: Math.floor(metresOf(l) / 55) }, (_, i) => ({ at: pointAlong(l, 30 + 55 * i).at, why: 'look' as const }))),
  ]
  const { min, max } = ROAD_GROUND
  const round = { min: { x: min.x - L.beyond.metres, z: min.z - L.beyond.metres }, max: { x: max.x + L.beyond.metres, z: max.z + L.beyond.metres } }
  const past = town === undefined ? null : townLand(town, round, spec.seed)
  return {
    bounds: past?.bounds ?? round, sheet: ROAD_GROUND, rim: [min, { x: max.x, z: min.z }, max, { x: min.x, z: max.z }],
    pits: [], ways: [...ways, ...(past?.ways ?? [])], crossings, clearings: [...kept.filter((k) => k.radius >= 2.6).map((k) => ({ at: k.at, radius: k.radius })), ...wild.sites.filter((s) => s.what !== 'mere' && s.what !== 'knoll').map((s) => ({ at: s.at, radius: s.radius + 0.6 })), ...(past?.clearings ?? [])], pads: [], level: [], ramps: [], mounds: wild.mounds,
    stands: [...lampless, ...(past?.stands ?? [])], runs: ends.runs, things: [], lamps, stakes, zones, stops, haha: [],
  }
}
