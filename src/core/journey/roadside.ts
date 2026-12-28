/**
 * R370: whose land a road goes through is told by what stands along it (playtest far-5, 135: "the same boulder, lamp and plank hut come again and again along the road"). Every so many metres is a
 * place of the area's: the nearest of the things that already stand there take its looks, as long, as high and where they were, for how a walk goes by them (where one hides, how far it is to the
 * next) is the road's own and stays. Between two places its own stone or growth stands among the country's. A lamp has the area's sign on its post, and by its gate stands its one tall
 * thing. Half way the one area ends and the next begins. No arrow and no word: the signposts have those. Pure.
 */
import type { Goal, RoadSpec } from '../../contract/journey.ts'
import type { LandLevel, LandStand, RoadsideLook } from '../../contract/land.ts'
import { kindOf } from '../data/areas.ts'
import { ROAD_LAMPS, ROAD_LIES, type LampedMark } from '../data/journey.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { hash } from '../land/ground.ts'
import type { Lies } from './roadLies.ts'
import { metresOf, offLine, pointAlong } from './roadLine.ts'

type Area = RoadsideLook['of']
const K = ROAD_LIES.roadside

/** The town has no land of its own out here: what stands before its gate is the town road's; and a resort's is the landing's. */
export function areaOf(g: Goal): Area {
  const kind = g === 'town' ? 'townroad' : kindOf(g)
  return kind === 'resort' ? 'landing' : kind
}

/** Whose land a place by the road is: the area's he comes from, then that of where the arm goes. */
export function landOfWhom(spec: RoadSpec, lies: Pick<Lies, 'lines'>, p: Vec2): Area {
  let best = { d: Infinity, share: 0, arm: 0 }
  lies.lines.forEach((l, arm) => { const o = offLine(l, p); if (o.d < best.d - 0.01) best = { d: o.d, share: o.along / metresOf(l), arm } })
  const at = K.half + (hash(Math.round(p.x), Math.round(p.z)) - 0.5) * K.mixed
  return best.share < at ? areaOf(spec.from) : areaOf(spec.to[best.arm]!)
}

/** Which lamp a tall mark has (ROAD_LAMPS), if any. */
export const lampedAs = (s: Pick<LandStand, 'kind' | 'look' | 'of'>): LampedMark | null => {
  const name = s.kind !== 'mark' ? undefined : (s.look?.of ?? s.of)
  return name !== undefined && name in ROAD_LAMPS ? (name as LampedMark) : null
}

/** Which of an area's things fits a stand's own body. */
const FITS: Partial<Readonly<Record<LandStand['kind'], 'long' | 'block' | 'round'>>> = { log: 'long', seat: 'long', slab: 'block', crates: 'block', stack: 'block', bed: 'block', rock: 'round' }

export function roadside(spec: RoadSpec, lies: Lies, land: LandLevel, huts: readonly Vec2[]): LandLevel {
  const looks = new Map<string, RoadsideLook>()
  const verge = land.stands.filter((s) => /^(beside|over):/.test(s.id) && FITS[s.kind] !== undefined && Math.min(...lies.lines.map((l) => offLine(l, s.at).d)) < K.seen)
  lies.lines.forEach((line, arm) => {
    const from = arm === 0 || lies.fork === null ? K.from : offLine(line, lies.fork).along + K.every * 0.6
    for (let s = from, n = 0; s < metresOf(line) - K.from; s += K.every, n++) {
      const at = pointAlong(line, s).at, of = landOfWhom(spec, lies, at)
      const near = verge.filter((q) => !looks.has(q.id) && distance(q.at, at) < K.about).sort((a, b) => distance(a.at, at) - distance(b.at, at) || (a.id < b.id ? -1 : 1))
      // Two or three of its things together, no two alike; which of them leads goes by turns.
      const order = (['long', 'block', 'round'] as const).map((_, i, all) => all[(i + n) % 3]!)
      let put = 0
      for (const piece of order) {
        // Where nothing chest high stands, a second boulder's body is heaped as high.
        const q = near.find((c) => FITS[c.kind] === piece && !looks.has(c.id)) ?? (piece === 'block' ? near.filter((c) => c.kind === 'rock' && !looks.has(c.id))[1] : undefined)
        if (q === undefined || put >= K.together) continue
        looks.set(q.id, { of, piece })
        put++
      }
    }
  })
  // Its own stone or growth among the country's, and out over that: off the road every bank looked like every other (playtest far-5, 2926 to 2948).
  for (const s of land.stands) if (s.kind === 'rock' && /^(beside|over):/.test(s.id) && !looks.has(s.id) && hash(Math.round(s.at.x * 13), Math.round(s.at.z * 13)) < K.wild) looks.set(s.id, { of: landOfWhom(spec, lies, s.at), piece: 'wild' })
  // Its tall thing: the mark that stands nearest its gate.
  const marks = land.stands.filter((s) => s.kind === 'mark')
  lies.ends.forEach((e) => {
    // Not the one that stands over the road: in its place a wind sock's foot stood in the middle of it, and the jeep went through that (R375).
    const near = [...marks].filter((s) => !looks.has(s.id) && lies.lines.every((l) => offLine(l, s.at).d > ROAD_LIES.half)).sort((a, b) => distance(a.at, e.at) - distance(b.at, e.at) || (a.id < b.id ? -1 : 1))[0]
    if (near !== undefined && distance(near.at, e.at) < K.tallWithin) looks.set(near.id, { of: areaOf(e.to ?? spec.from), piece: 'mark' })
  })
  // And on every tall thing that ever had a lamp it burns: the open country has something to walk to (R370).
  const lit = new Set(marks.filter((s) => lampedAs({ ...s, ...(looks.has(s.id) ? { look: looks.get(s.id)! } : {}) }) !== null).map((s) => s.id))
  // And by each hut something of whoever kept it.
  const by = huts.flatMap((h, i): LandStand[] => {
    const line = [...lies.lines].sort((a, b) => offLine(a, h).d - offLine(b, h).d)[0]!, q = pointAlong(line, offLine(line, h).along)
    const at = [1, -1].map((hand) => add(h, scale(q.along, hand * K.byHut))).find((p) => land.lamps.every((l) => distance(l.at, p) > 3) && land.stands.every((s) => distance(s.at, p) > s.radius + (s.half ?? 0) + 2.2) && offLine(lies.river, p).d > 8)
    return at === undefined ? [] : [{ id: `hut:${i}:own`, kind: 'slab', at, radius: 0.7, half: 1.3, top: 1.35, yaw: exact.atan2(-q.along.z, q.along.x) + 0.3, look: { of: landOfWhom(spec, lies, h), piece: 'block' } }]
  })
  return {
    ...land,
    stands: [...land.stands.map((s) => { const look = looks.get(s.id); return look === undefined && !lit.has(s.id) ? s : { ...s, ...(look === undefined ? {} : { look }), ...(lit.has(s.id) ? { lamp: true as const } : {}) } }), ...by],
    lamps: land.lamps.map((l) => {
      const line = [...lies.lines].sort((a, b) => offLine(a, l.at).d - offLine(b, l.at).d)[0]!, { along } = pointAlong(line, offLine(line, l.at).along)
      return { ...l, look: { of: landOfWhom(spec, lies, l.at), piece: 'lamp' as const }, along: exact.atan2(along.x, along.z) }
    }),
  }
}
