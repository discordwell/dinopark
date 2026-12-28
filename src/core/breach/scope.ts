/**
 * R439, 651 (playtest day-6, 2026-12-27, of the telescope by a road: "somebody was going to look at stars. Tried E: nothing"): his eye goes to it. What it is turned on is the picture's (view/scopeView.ts): the moon while she
 * is out, or a fire, or one of those that hunt, where one stands in plain sight from there. The night goes on behind him. He takes his eye from it as he likes: by a step, a gun, the paper, E again; or something takes it from him.
 */
import type { Actor, BreachState, FirstPersonInput } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Vec3 } from '../../contract/view.ts'
import { SCOPE as S } from '../data/scope.ts'
import { distance } from '../geom/vec2.ts'
import { clear } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { inReach } from './ownFolk.ts'

type Before = Pick<BreachState, 'player' | 'scope'>

/** Whether his eye is at it. */
export const atScope = (b: Pick<BreachState, 'scope'>): boolean => b.scope?.since !== undefined

/** One within his reach, by its number among the leg's finds and where its eyepiece is; null: none, or his eye is at it. */
export function scopeAt(level: BreachLevel, b: Before): { readonly find: number; readonly at: Vec3 } | null {
  const { player: p } = b
  if (atScope(b) || p.underground !== null || p.jeep !== undefined || p.up !== undefined) return null
  const find = (level.finds ?? []).findIndex((f) => f.kind === 'telescope' && inReach(level, f, p, S.reach))
  if (find < 0) return null
  const { at, on } = level.finds![find]!
  return { find, at: { x: at.x, y: groundAt(level, at) + (on?.up ?? 0) + S.high, z: at.z } }
}

const HUNTS: ReadonlySet<Actor['kind']> = new Set<Actor['kind']>(['velociraptor', 'dilophosaurus', 'tyrannosaurus'])
/** What it is about where it does not come at him; and what a pair of the night's own that goes its rounds knows of him then (animals/prowl.ts). */
const EASY: ReadonlySet<Actor['mode']> = new Set<Actor['mode']>(['wander', 'rest', 'home', 'search', 'feeding'])
type Knows = NonNullable<BreachState['prowl']>[number]['knows']
const AWAY: ReadonlySet<Knows> = new Set<Knows>(['unaware', 'curious', 'guarding', 'givingUp', 'ending'])
const letsHimBe =(b: Pick<BreachState, 'prowl'>, a: Actor): boolean => EASY.has(a.mode) || (a.mode === 'prowl' && AWAY.has(b.prowl?.find((m) => m.pack === a.pack)?.knows ?? 'coming'))
/**
 * The one that stands best for it: in plain sight, not after him, and of those the nearest to half way. Of the night's own, where it is: on four roads of day-6's island one stood so for 128 seconds of 720 before twelve of the
 * things left there, he waiting by them (2026-12-27).
 */
function hunterFrom(level: BreachLevel, b: Pick<BreachState, 'actors' | 'prowl'>, eye: Vec3): Actor | undefined {
  const H = S.hunter, far = (a: Actor): number => distance(a.at, eye)
  return b.actors.filter((a) => HUNTS.has(a.kind) && letsHimBe(b, a) && far(a) >= H.from && far(a) <= H.to && clear(level, eye, { x: a.at.x, y: groundAt(level, a.at) + H.over, z: a.at.z }))
    .sort((p, q) => Math.abs(far(p) - H.to / 2) - Math.abs(far(q) - H.to / 2) || p.id - q.id)[0]
}

/** He puts his eye to it. */
export function looksIn(level: BreachLevel, b: BreachState): BreachState {
  const s = scopeAt(level, b)
  if (s === null) return b
  const a = hunterFrom(level, b, s.at), nth = b.scope === undefined ? 0 : b.scope.nth + 1
  return { ...b, scope: { nth, find: s.find, eye: s.at, since: b.tick, hits: b.hits.length, ...(a === undefined ? {} : { hunter: { actor: a.id, at: a.at, facing: a.facing } }) } }
}

/** While his eye is at it he stands and turns nowhere; whatever else he does takes it away, and so does a blow. */
export function withScope(b: BreachState, input: FirstPersonInput): readonly [BreachState, FirstPersonInput] {
  const s = b.scope
  if (s?.since === undefined) return [b, input]
  const again = input.use && !b.useHeld, gun = input.fire || input.aim === true || input.open === true || input.swap === true || input.flare === true
  if (!again && !gun && input.map !== true && input.lamp !== true && input.moveX === 0 && input.moveZ === 0 && b.hits.length === s.hits) {
    const h = s.hunter, a = h === undefined || h.comes !== undefined ? undefined : b.actors[h.actor], comes = a !== undefined && a.mode !== 'dead' && !letsHimBe(b, a)
    return [comes ? { ...b, scope: { ...s, hunter: { ...h!, comes: b.tick } } } : b, { ...input, yawDelta: 0, pitchDelta: 0, use: input.use && b.useHeld }]
  }
  const { since: _eye, hunter: _seen, ...left } = s
  // The press that takes his eye from it does nothing else, and fires nothing.
  return [{ ...b, scope: left, ...(again ? { useDone: true as const } : {}) }, { ...input, fire: false, ...(again ? { use: false } : {}) }]
}
