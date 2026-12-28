/**
 * R439, 651: what he sees with his eye at a telescope by a road (breach/scope.ts): the moon while she is out; one of those that hunt, about its own business in plain sight, that lifts its head and turns to the glass; a fire over an
 * area; or the cloud, where there is none of them. The first time that one that hunts, if there is one, and after that by turns with the fire. His hands and his lamp are not in the picture; he hears as he heard.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, FirstPersonView, ScopeView, Vec3 } from '../../contract/view.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { moonNow, topsOf } from '../breach/moon.ts'
import { groundOf, surfaceAt } from '../land/ground.ts'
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

const seenFrom = new WeakMap<Vec3, { readonly yaw: number; readonly at: Vec3 }>()
/**
 * From where a far thing is seen that way: past what stands beside the telescope, the lamp and the tall thing it was left under, which filled the picture (looked at on the page), and over what stands farther on: of so many places
 * and heights the first from which nothing on the land comes up before it, or the one from which least does. He cannot tell: it is hundreds of metres off.
 */
function past(level: BreachLevel, eye: Vec3, yaw: number): Vec3 {
  const { land } = level, had = seenFrom.get(eye)
  if (land === undefined) return eye
  if (had?.yaw === yaw) return had.at
  const P = S.past, g = groundOf(land), { cols, rows, high } = topsOf(land), [x, z] = [-exact.sin(yaw), -exact.cos(yaw)]
  const top = (px: number, pz: number): number => { const [i, j] = [Math.round(px - land.bounds.min.x), Math.round(pz - land.bounds.min.z)]; return surfaceAt(g, px, pz) + (i < 0 || j < 0 || i >= cols || j >= rows ? 0 : high[j * cols + i]!) }
  let best: { readonly at: Vec3; readonly before: number } | null = null
  for (const up of P.high) for (const m of P.metres) {
    const at = { x: eye.x + x * m, y: 0, z: eye.z + z * m }, y = Math.max(eye.y, surfaceAt(g, at.x, at.z) + up)
    let before = 0
    for (let a = 0; a <= P.clear; a += 1.5) for (const side of [-P.wide, 0, P.wide]) if (top(at.x + x * a - z * side * a, at.z + z * a + x * side * a) > y + P.low * a - (a < 3 ? 0.6 : 0)) before++
    if (best === null || before < best.before) best = { at: { ...at, y }, before }
  }
  seenFrom.set(eye, { yaw, at: best!.at })
  return best!.at
}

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
    const far = distance(fire.at, eye), { yaw } = toward(eye, fire.at), pitch = exact.atan2(S.fire.up, far)
    return { shows: 'fire', seconds, at: past(level, eye, yaw), yaw, pitch, degrees: Math.min(S.sees.fire, exact.atan2(S.fire.half, far) * DEGREES) }
  }
  // Low over the land, where the sky is palest.
  const yaw = (level.finds?.[s.find]?.facing ?? 0) + Math.PI, pitch = S.low
  return { shows: 'cloud', seconds, at: past(level, eye, yaw), yaw, pitch, degrees: S.sees.cloud }
}

/**
 * The hunter in it, as it stood when he put his eye to it: its nose down, then its head up, then turned to him. Where it comes for him meanwhile (his lamp burns) its head is up at that moment, it looks at him a little, and the
 * place is empty: it is on its way.
 */
function stands(level: BreachLevel, b: Night, e: EntityView): EntityView | null {
  const { hunter: h, since, eye } = b.scope!, H = S.hunter, all = (b.tick - since!) / TICK_HZ, comes = h!.comes === undefined ? Infinity : (h!.comes - since!) / TICK_HZ, lifts = Math.min(H.lifts, comes), seconds = all - lifts
  const now = b.actors[h!.actor]
  if (now === undefined || now.mode === 'dead' || all > comes + H.stays || (comes === Infinity && distance(now.at, h!.at) > H.gone)) return null
  const to = exact.atan2(eye.x - h!.at.x, eye.z - h!.at.z), round = exact.atan2(exact.sin(to - h!.facing), exact.cos(to - h!.facing)), t = Math.min(1, Math.max(0, seconds / H.turns)), { clips } = assetSpec(e.asset)
  const clip = seconds < 0 ? 'sniff' : 'listen'
  return { ...e, at: { x: h!.at.x, y: groundAt(level, h!.at), z: h!.at.z }, facing: h!.facing + round * t * t * (3 - 2 * t), clip: clips.includes(clip) ? clip : 'idle', clipTime: seconds < 0 ? all : seconds }
}

/** The view with his eye at the glass. */
export function throughScope({ level, breach: b }: Pick<BreachAct, 'level' | 'breach'>, view: FirstPersonView): FirstPersonView {
  const scope = scopeOf(level, b)
  if (scope === undefined) return view
  const his = scope.shows === 'hunter' ? `actor:${b.scope!.hunter!.actor}` : null
  const entities = view.entities.flatMap((e) => { if (assetSpec(e.asset).pivot === 'eye') return []; if (e.key !== his) return [e]; const at = stands(level, b, e); return at === null ? [] : [at] })
  // As one sees over the mist (R294): a glass gathers what light there is.
  return { ...view, entities, scope, over: Math.max(view.over ?? 0, scope.shows === 'hunter' ? 0.8 : 0) }
}
