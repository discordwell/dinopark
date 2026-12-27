/**
 * R439, 651: what he sees with his eye at a telescope by a road (breach/scope.ts): the moon while she is out; one of those that hunt, about its own business in plain sight, that lifts its head and turns to the glass; a fire over an
 * area; or the cloud, where there is none of them. The first time that one that hunts, if there is one, and after that by turns with the fire. His hands and his lamp are not in the picture; he hears as he heard.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, FirstPersonView, ScopeView, Vec3 } from '../../contract/view.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { moonNow } from '../breach/moon.ts'
import { MOON } from '../data/moon.ts'
import { TICK_HZ } from '../data/scale.ts'
import { SCOPE as S } from '../data/scope.ts'
import * as exact from '../geom/exactMath.ts'
import { distance } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { smokeOver } from './roadView.ts'

type Night = Pick<BreachState, 'tick' | 'moon' | 'actors' | 'scope'>
const DEGREES = 180 / Math.PI
/** The look from one place to another, as the eye's yaw and pitch. */
const toward = (from: Vec3, to: Vec3): { readonly yaw: number; readonly pitch: number } => { const [x, y, z] = [to.x - from.x, to.y - from.y, to.z - from.z]; return { yaw: exact.atan2(-x, -z), pitch: exact.atan2(y, exact.hypot2(x, z)) } }

/** What it is turned on, and from where it is seen; undefined: his eye is not at it. */
export function scopeOf(level: BreachLevel, b: Night): ScopeView | undefined {
  const s = b.scope
  if (s?.since === undefined) return undefined
  const seconds = (b.tick - s.since) / TICK_HZ, eye = s.eye, moon = moonNow({ ...b, tick: s.since })
  if (moon !== null && moon.open > 0.35) return { shows: 'moon', seconds, at: eye, yaw: moon.yaw, pitch: exact.atan2(MOON.high.up, MOON.high.along), degrees: S.sees.moon }
  const fires = level.road === undefined ? [] : [...smokeOver(level.road)].sort((p, q) => q.strength - p.strength || distance(p.at, eye) - distance(q.at, eye)), fire = fires[0], h = s.hunter
  if (h !== undefined && (fire === undefined || s.nth % 2 === 0)) {
    // From nearer on the very line on which nothing stands between.
    const to = { x: h.at.x, y: groundAt(level, h.at) + S.hunter.over, z: h.at.z }, far = distance(eye, to), k = Math.max(0, 1 - S.hunter.before / far)
    return { shows: 'hunter', seconds, at: { x: eye.x + (to.x - eye.x) * k, y: eye.y + (to.y - eye.y) * k, z: eye.z + (to.z - eye.z) * k }, ...toward(eye, to), degrees: S.sees.hunter }
  }
  if (fire !== undefined) {
    // Its flames in the lower half and the smoke over them, however far it is.
    const far = distance(fire.at, eye)
    return { shows: 'fire', seconds, at: eye, yaw: toward(eye, fire.at).yaw, pitch: exact.atan2(S.fire.up, far), degrees: Math.min(S.sees.fire, exact.atan2(S.fire.half, far) * DEGREES) }
  }
  return { shows: 'cloud', seconds, at: eye, yaw: (level.finds?.[s.find]?.facing ?? 0) + Math.PI, pitch: 0.34, degrees: S.sees.cloud }
}

/** The hunter in it, as it stood when he put his eye to it: its nose down, then its head up, then turned to him. Gone from there, it is there no more. */
function stands(level: BreachLevel, b: Night, e: EntityView): EntityView | null {
  const { hunter: h, since, eye } = b.scope!, H = S.hunter, seconds = (b.tick - since!) / TICK_HZ - H.lifts
  const now = b.actors[h!.actor]
  if (now === undefined || now.mode === 'dead' || distance(now.at, h!.at) > H.gone) return null
  const to = exact.atan2(eye.x - h!.at.x, eye.z - h!.at.z), round = exact.atan2(exact.sin(to - h!.facing), exact.cos(to - h!.facing)), t = Math.min(1, Math.max(0, seconds / H.turns)), { clips } = assetSpec(e.asset)
  const clip = seconds < 0 ? 'sniff' : 'listen'
  return { ...e, at: { x: h!.at.x, y: groundAt(level, h!.at), z: h!.at.z }, facing: h!.facing + round * t * t * (3 - 2 * t), clip: clips.includes(clip) ? clip : 'idle', clipTime: seconds < 0 ? seconds + H.lifts : seconds }
}

/** The view with his eye at the glass. */
export function throughScope({ level, breach: b }: Pick<BreachAct, 'level' | 'breach'>, view: FirstPersonView): FirstPersonView {
  const scope = scopeOf(level, b)
  if (scope === undefined) return view
  const { hands: _hands, ...rest } = view, his = scope.shows === 'hunter' ? `actor:${b.scope!.hunter!.actor}` : null
  const entities = view.entities.flatMap((e) => { if (assetSpec(e.asset).pivot === 'eye') return []; if (e.key !== his) return [e]; const at = stands(level, b, e); return at === null ? [] : [at] })
  // As one sees over the mist (R294): a glass gathers what light there is.
  return { ...rest, entities, scope, over: Math.max(view.over ?? 0, scope.shows === 'hunter' ? 0.8 : 0), hud: { ...view.hud, crosshair: false, prompt: null } }
}
