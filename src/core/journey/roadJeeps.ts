/**
 * Where a road's jeeps stand (R340): one near the gate he comes out of that runs, its lamp on and its door open, or that wants one thing which lies
 * near by; the smashed ones along the way; and on each arm what does not let a jeep through. "There are a lot of jeeps and they aren't
 * necessarily going to get around to all of them" (the owner). From the spec alone. Pure.
 */
import type { JeepWant, RoadBlock, RoadJeep, RoadSpec } from '../../contract/journey.ts'
import type { LandStand, LandThing } from '../../contract/land.ts'
import type { LyingDead } from '../../contract/level.ts'
import { CARS, JEEP, ROAD_JEEPS as J, ROAD_LIES } from '../data/journey.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { createRng } from '../rng.ts'
import type { Lies } from './roadLies.ts'
import { metresOf, offLine, pointAlong, yawAlong } from './roadLine.ts'
import { offStubs } from './roadStubs.ts'

export interface JeepsLaid {
  readonly jeeps: readonly RoadJeep[]
  readonly blocks: readonly RoadBlock[]
  /** The smashed ones, and what lies across the road: the land's own things. */
  readonly things: readonly LandThing[]
  readonly stands: readonly LandStand[]
  /** Who was in them, by the door, and the rounds one of them had. */
  readonly lie: readonly LyingDead[]
  readonly rounds: readonly { readonly at: Vec2; readonly n: number }[]
  /** Ground nothing else stands on. */
  readonly kept: readonly { readonly at: Vec2; readonly radius: number }[]
}

const right = (d: Vec2): Vec2 => ({ x: -d.z, z: d.x })
/** A thing's facing (0 leaves its front at +Z) for a yaw. */
const facingOf = (yaw: number): number => exact.atan2(-exact.sin(yaw), -exact.cos(yaw))

export function layJeeps(spec: RoadSpec, lies: Lies, huts: readonly Vec2[]): JeepsLaid {
  const rng = createRng(spec.seed).fork('jeeps')
  const late = Math.min(3, spec.late)
  const between = ([a, b]: readonly [number, number]): number => a + (b - a) * rng.next()
  const jeeps: RoadJeep[] = [], things: LandThing[] = [], stands: LandStand[] = [], kept: { at: Vec2; radius: number }[] = []
  const lie: LyingDead[] = [], rounds: { at: Vec2; n: number }[] = []
  const dry = (p: Vec2): boolean => offLine(lies.river, p).d > ROAD_LIES.river.half + 6
  const wreck = (id: string, at: Vec2, yaw: number): void => { things.push({ id, asset: 'prop.jeep', at, facing: facingOf(yaw) }); kept.push({ at, radius: 2.6 }) }

  // ---- the one that runs, half on the verge, on the right as he comes
  const line = lies.lines[0]!
  if (rng.next() < J.runs[late]!) {
    let along = between(J.along)
    while (!dry(pointAlong(line, along).at) || offStubs(lies.stubs, pointAlong(line, along).at) < 11) along += 4
    const q = pointAlong(line, along), at = add(q.at, scale(right(q.along), ROAD_LIES.half - 0.4)), yaw = yawAlong(q.along) - 0.12
    // R418: it is the second he drives tonight that dies under his hand, once, on whichever road that is.
    const could = spec.cars === undefined ? (J.wants[late]! as readonly JeepWant[]) : spec.cars.drove === 1 && spec.cars.died !== true ? (['battery'] as const) : [], what = could.length === 0 ? undefined : could[rng.int(could.length)]
    kept.push({ at, radius: 3.4 })
    let wants: RoadJeep['wants']
    if (what !== undefined) {
      // On along the road, a little off it: a battery by another jeep with its nose stove in, a wheel likewise, the key on one who had it.
      const s = pointAlong(line, along + between(J.part)), hand = rng.next() < 0.5 ? 1 : -1
      const by = add(s.at, scale(right(s.along), (ROAD_LIES.half + 1.6) * hand))
      // A battery's has its nose to whoever comes, its bonnet up and that in it.
      const other = add(by, scale(s.along, 2.6)), yaw = yawAlong(s.along) + 0.5 * hand + (what === 'battery' ? Math.PI : 0), nose = { x: -exact.sin(yaw), z: -exact.cos(yaw) }
      if (what !== 'key') wreck('jeep:part', other, yaw)
      wants = { what, at: what === 'battery' ? add(other, add(scale(nose, JEEP.bonnet.ahead), scale(right(nose), JEEP.bonnet.right))) : by, ...(what === 'battery' ? { under: { high: JEEP.bonnet.high, facing: facingOf(yaw), stand: by } } : {}) }
      kept.push({ at: by, radius: 1.6 })
    }
    jeeps.push({ id: 0, at, yaw, along, ...(wants === undefined ? {} : { wants }) })
  }

  // ---- what stops one, on every arm
  const free = createRng(spec.seed).fork('through')
  const blocks = lies.lines.map((l, arm): RoadBlock => {
    // R418: the third car's road ends, whichever arm he takes, at a large one that feeds across it, and what is left of it on foot is short. Not on the road to the town, which has the night's big one.
    const feeds = spec.cars?.drove === 2 && !spec.to.includes('town')
    const through = free.next() < J.through && spec.to[arm] !== 'town' && !feeds
    let along = metresOf(l) * between(J.block)
    if (feeds) along = metresOf(l) - CARS.feeds.ends
    while (!dry(pointAlong(l, along).at) || huts.some((h) => distance(h, pointAlong(l, along).at) < 26) || (!feeds && offStubs(lies.stubs, pointAlong(l, along).at) < 16)) along -= 5
    const across_ = rng.next() < 0.5 ? 'mast' as const : 'wreck' as const, what = feeds ? 'feeds' as const : through ? 'gate' as const : across_, lean = (rng.next() - 0.5) * 0.5
    if (through) along = metresOf(l) - J.gate
    const q = pointAlong(l, along), across = right(q.along)
    if (what !== 'gate') kept.push({ at: q.at, radius: what === 'feeds' ? CARS.feeds.room : 5.4 })
    // A bough with its leaves on, off a tree beyond: what it feeds on, and a person goes by on either hand of it.
    if (what === 'feeds') stands.push({ id: `block:${arm}:bough`, kind: 'thicket', at: add(add(q.at, scale(q.along, CARS.feeds.beyond)), scale(across, CARS.feeds.bough)), radius: 1.5, top: 1.15, yaw: 0 })
    if (what === 'mast') {
      // A great tree, down across it, its crown in the ditch: round its root end there is room for a person.
      const yaw = exact.atan2(-across.z, across.x) + lean
      stands.push({ id: `block:${arm}:trunk`, kind: 'log', at: add(q.at, scale(across, 0.5)), radius: 0.62, half: 4.3, top: 1.25, yaw }, { id: `block:${arm}:bough`, kind: 'thicket', at: add(q.at, scale(across, 5.6)), radius: 1.9, top: 1.7, yaw: 0 })
    } else if (what === 'wreck') {
      wreck(`jeep:block:${arm}:a`, add(q.at, scale(across, -1.2)), yawAlong(across) + lean)
      wreck(`jeep:block:${arm}:b`, add(add(q.at, scale(across, 2.6)), scale(q.along, 1.4)), yawAlong(q.along) + 0.9 + lean)
      stands.push({ id: `block:${arm}:load`, kind: 'crates', at: add(add(q.at, scale(across, 1)), scale(q.along, -2.4)), radius: 0.8, half: 0.6, top: 1.5, yaw: lean })
    }
    // What steps out before a jeep does so well short of that, and never by a bridge: the place nearest to that share of the way that is.
    const open = (m: number): boolean => offLine(lies.river, pointAlong(l, m).at).d > ROAD_LIES.river.half + J.crosses.river
    let crosses = along * J.crosses.at
    for (let k = 1; !open(crosses) && k < 40; k++) crosses = along * J.crosses.at + (k % 2 === 0 ? -k : k) * 2
    kept.push({ at: pointAlong(l, crosses).at, radius: 6 })
    return { what, along, at: q.at, yaw: yawAlong(q.along), crosses }
  })

  // ---- the rest of them, smashed, along the arms by turns
  for (let k = 0; k < J.smashed[late]!; k++) {
    const l = lies.lines[k % lies.lines.length]!, total = metresOf(l)
    // R375 (far-6, 199: "the bite at 21:10 is still open at 28:12", on the first road he ever walked): the first road's stands where everybody comes by, before its arms part; its keeper has the white cross.
    const trunk = late === 0 && k === 0 && lies.fork !== null ? offLine(lies.lines[0]!, lies.fork).along : null
    for (let tries = 0; tries < 24; tries++) {
      const s = trunk !== null && tries < 16 ? trunk * (0.42 + 0.44 * rng.next()) : total * (0.24 + 0.5 * rng.next()), q = pointAlong(l, s), hand = rng.next() < 0.5 ? 1 : -1
      const at = add(q.at, scale(right(q.along), (ROAD_LIES.half + 0.4 + 2.4 * rng.next()) * hand))
      if (!dry(at) || offStubs(lies.stubs, at) < 8 || kept.some((x) => distance(x.at, at) < x.radius + 14) || huts.some((h) => distance(h, at) < 14) || (lies.fork !== null && distance(lies.fork, at) < 16)) continue
      wreck(`jeep:${k}`, at, yawAlong(q.along) + (rng.next() - 0.5) * 2.4)
      // The first of them always has its keeper by it, on the road's side, where a person who walks the road comes by him.
      const by = add(at, scale(right(q.along), -2.5 * hand)), turned = rng.next() * 2 * Math.PI, has = rng.next()
      if (k === 0 || has < J.keeper) {
        lie.push({ at: by, facing: turned, who: 'keeper', ...(k === 0 && late % 2 === 0 ? { aid: true as const } : {}) })
        if (k === 0 || has < J.rounds.share) rounds.push({ at: add(by, scale(q.along, 0.9)), n: J.rounds.each })
      }
      break
    }
  }
  return { jeeps, blocks, things, stands, lie, rounds, kept }
}

/** How a jeep's lamps lie on the ground: whether a point is in them, or in the glow round it. */
export function inLampsOf(at: Vec2, yaw: number, p: Vec2): boolean {
  const [dx, dz] = [p.x - at.x, p.z - at.z], d = exact.hypot2(dx, dz)
  if (d <= JEEP.lamps.round) return true
  if (d > JEEP.lamps.metres) return false
  const off = exact.atan2(-dx, -dz) - yaw
  return Math.abs(exact.atan2(exact.sin(off), exact.cos(off))) <= JEEP.lamps.half
}
