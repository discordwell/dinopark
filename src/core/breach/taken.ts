/**
 * R385: where the blow that kills him throws him. He goes over on his back away from what struck him, as far as there is room and not into
 * leaves, which would hide it from him; where a wall is behind him he goes down along it. Nothing of the night is changed by it: the rules
 * begin again on the same tick, and the screen shows this meanwhile (src/core/view/takenView.ts, src/game/fp/death.ts).
 */
import type { BreachEvent, BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { TakenView } from '../../contract/view.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { TAKEN } from '../data/taken.ts'
import { collidersIn } from '../geom/colliders.ts'
import * as exact from '../geom/exactMath.ts'
import { signedDistance } from '../geom/shapes.ts'
import { add, distance, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { groundOf, surfaceAt } from '../land/ground.ts'
import { floorAt, moveBody, topAt, worldOf, type World } from '../ground/world.ts'
import { actorAsset, headlineAsset } from '../guardScene.ts'

const { lies: L } = TAKEN
/** Off straight back, in turns of a twelfth, those that are as good first to the side he has more room on. */
const ROUND = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6] as const
/** The tick's length asked of a body that is moved all the way at once. */
const AT_ONCE = 1

export const wayOf = (asset: string): TakenView['way'] => (asset === 'animal.dilophosaurus' ? 'frill' : assetSpec(asset as Parameters<typeof assetSpec>[0]).size[1] > 2.4 ? 'great' : 'pack')
const facing = (v: Vec2): number => exact.atan2(v.x, v.z)

/** A bush's leaves hang out over its edge by so much, metres. */
const LEAVES = 0.6
/** Whether leaves hang over a head that lies at `p`. */
const inLeaves = (w: World, p: Vec2): boolean =>
  collidersIn(w.set, { min: { x: p.x - LEAVES, z: p.z - LEAVES }, max: { x: p.x + LEAVES, z: p.z + LEAVES } }, (c) => c.soft !== undefined && signedDistance(c.shape, p).distance < LEAVES).length > 0

/** How high the ground as it is drawn comes about a head that lies at `p`: at the foot of a bank more than what he stands on there. */
function banked(level: BreachLevel, p: Vec2): number {
  if (level.land === undefined) return -Infinity
  const g = groundOf(level.land)
  let high = -Infinity
  for (const r of [0, 0.2, 0.45]) for (let k = 0; k < (r === 0 ? 1 : 8); k++) high = Math.max(high, surfaceAt(g, p.x + r * exact.sin((k * Math.PI) / 4), p.z + r * exact.cos((k * Math.PI) / 4)))
  return high
}

/** The best place for his head within `far` of where he stood: straight away from the blow, the more so the better, with room, and in no leaves. */
function thrown(from: Vec2, away: Vec2, far: number, go: (dir: Vec2) => { readonly at: Vec2; readonly hidden: boolean }): Vec2 {
  let best = from, most = -Infinity
  for (const k of ROUND) {
    const [s, c] = [exact.sin((k * Math.PI) / 6), exact.cos((k * Math.PI) / 6)], dir = { x: away.x * c + away.z * s, z: away.z * c - away.x * s }
    const to = go(dir), gone = distance(from, to.at) / far
    const worth = gone - 0.055 * Math.abs(k) - (to.hidden ? 0.7 : 0)
    if (worth > most + 1e-9) [best, most] = [to.at, worth]
  }
  return best
}

const awayFrom = (striker: Vec2, you: { readonly at: Vec2; readonly yaw: number }): Vec2 => {
  const gap = distance(striker, you.at)
  return gap < 1e-6 ? scale(forward(you.yaw), -1) : scale(sub(you.at, striker), 1 / gap)
}

type Death = Extract<BreachEvent, { kind: 'hit' }>

/** He is dead by this event: who took him, and where he lies. `b`: the state it left, whose actors keep their ids. Null: the picture is held as it was. */
export function takenOf(level: BreachLevel, b: Pick<BreachState, 'actors'>, e: Death): TakenView | null {
  if (!TAKEN.on) return null
  const by = e.by, actor = by === 'headline' ? undefined : b.actors[by]
  if (by !== 'headline' && actor === undefined) return null
  const asset = by === 'headline' ? headlineAsset(level) : actorAsset(actor!), way = wayOf(asset), you = e.you
  const key = by === 'headline' ? 'headline' : `actor:${actor!.id}`, away = awayFrom(e.at, you)
  if (you.jeep !== undefined) {
    const at = add(you.at, scale(away, TAKEN.seat.aside))
    const y = topAt(level, you.at)
    return { by: key, way, head: { x: at.x, y, z: at.z }, toFeet: facing(scale(away, -1)), stands: y, seat: true }
  }
  const w = worldOf(level), feet = e.hit.feet ?? floorAt(w, you.at, Infinity), far = way === 'great' ? L.great : L.thrown
  const high = new Map<Vec2, number>()
  const head = thrown(you.at, away, far, (dir) => {
    // Step by step, so that over an edge he does not hang: he lies this side of it.
    let at = you.at, y = feet
    for (let k = 0; k < 6; k++) {
      const next = moveBody(w, at, y, scale(dir, far / 6), L.radius, L.tall, AT_ONCE, true)
      if (Math.abs(next.feet - feet) > 0.45) break
      ;[at, y] = [next.at, next.feet]
    }
    high.set(at, y)
    return { at, hidden: inLeaves(w, at) || banked(level, at) > y + 0.3 }
  })
  // On a slope his head lies on it.
  const y = Math.max(high.get(head) ?? feet, Math.min(banked(level, head) - 0.08, (high.get(head) ?? feet) + 0.6)), back = distance(head, you.at) < L.least ? scale(away, -1) : scale(sub(you.at, head), 1 / distance(head, you.at))
  // Over him it stands on the side it came from where he has gone down along a wall.
  const over = distance(head, you.at) < L.least ? back : toward(back, sub(e.at, head))
  const under = add(head, scale(over, 1.2))
  return { by: key, way, head: { x: head.x, y, z: head.z }, toFeet: facing(over), stands: floorAt(w, under, y + 0.3) }
}

/** Between the way his feet lie and the way the striker stands, for one that bends over him from there. */
function toward(feet: Vec2, striker: Vec2): Vec2 {
  const gap = exact.hypot2(striker.x, striker.z)
  if (gap < 1e-6) return feet
  const mean = { x: feet.x + striker.x / gap, z: feet.z + striker.z / gap }, long = exact.hypot2(mean.x, mean.z)
  return long < 0.2 ? feet : scale(mean, 1 / long)
}
