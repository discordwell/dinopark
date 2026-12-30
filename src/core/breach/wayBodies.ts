/**
 * The coordinating session's ruling F (2026-12-20, R199): the map's night's own things stop a walk. Before it you walked
 * through the checkpoint's booth, the wrecked helicopters and the town's gate. Their colliders, laid by `withWay` with
 * the rest of the night's things, from WAY_BODIES (the accepted art's footprints).
 */
import { openBetween } from '../ground/sight.ts'
import type { PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { WayLevel, WaySign } from '../../contract/way.ts'
import { signedDistance, type Collider } from '../geom/shapes.ts'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import { MAP_LIE, PLACE_SIGNS, WAY_BODIES, WORDS_CLEAR, type BodyWall } from '../data/mapNight.ts'
import { NIGHT_BODIES } from '../data/level.ts'
import { collidersIn } from '../geom/colliders.ts'
import { NIGHT_PRINT } from '../data/look.ts'
import { PLAYER } from '../data/breach.ts'
import { add, distance, forward, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { raycast } from '../geom/ray.ts'
import * as exact from '../geom/exactMath.ts'
import { levelColliders } from '../../level/geometry.ts'
import { underOverhead } from './overhead.ts'
import { wrapAngle } from './player.ts'
import { underGround } from './aloft.ts'

/** A point of a thing standing at `at` with its +Z facing `yaw` (as PlayerState.yaw), from its own `[x, z]`: +X is its left as it faces you (the art's frame). */
export const onThing = (at: Vec2, yaw: number, [x, z]: readonly [number, number]): Vec2 => sub(add(at, scale(forward(yaw), z)), scale(right(yaw), x))

const walls = (id: string, at: Vec2, yaw: number, body: readonly BodyWall[], blocksSight: boolean): Collider[] =>
  body.map((w, i) => ({ id: `${id}:${i}`, shape: { kind: 'wall', a: onThing(at, yaw, w.a), b: onThing(at, yaw, w.b), thickness: w.thickness }, blocksMove: true, blocksSight }))

/**
 * The colliders of the booth, each wreck (by its variant, as the frame draws it: `i % 2`) and the town's gate. Their ids
 * start `way:` (geometry.ts BLOCKERS). A wall that would stand on a place you must reach (`reach`: a job's lever, a rack,
 * the radio) is left out: on one built park in 63 (careful 46) a station stands in the gate's own cell, and its rack is
 * reached through where the leaves would be.
 */
export function wayColliders(way: Pick<WayLevel, 'checkpoint' | 'airfield' | 'town' | 'signs'>, reach: readonly Vec2[] = []): Collider[] {
  const clear = (c: Collider): boolean => reach.every((p) => signedDistance(c.shape, p).distance > PLAYER.radius)
  return [
    ...signPosts(way.signs ?? []),
    ...walls('way:booth', way.checkpoint.desk, way.checkpoint.facing, WAY_BODIES.booth, true),
    ...way.airfield.wrecks.flatMap((w, i) => walls(`way:wreck:${i}`, w.at, w.yaw, WAY_BODIES.wrecks[i % 2] ?? [], true)),
    ...walls('way:gate', way.town.gate.at, way.town.gate.yaw, WAY_BODIES.gate, true),
  ].filter(clear)
}

/**
 * R194 (A), R202 (I): the two posts of each sign that stands on a board (the airfield's, each sensor's; the town's name is
 * on its gate), PLACE_SIGNS.postsApart apart across its face. Ids `way:sign:airfield:a|b`, `way:sign:sensor:<job>:a|b`.
 */
export function signPosts(signs: readonly WaySign[]): Collider[] {
  return signs.filter((s) => s.place !== 'town').flatMap((s): Collider[] => [-1, 1].map((side) => ({
    id: `way:sign:${s.place}${s.job === undefined ? '' : `:${s.job}`}:${side < 0 ? 'a' : 'b'}`,
    shape: { kind: 'circle', center: onThing(s.at, s.yaw, [(side * PLACE_SIGNS.postsApart) / 2, 0]), radius: PLACE_SIGNS.postRadius },
    blocksMove: true,
    blocksSight: false,
  })))
}

/** Each wreck a person sees by its points: every wall end of its body and its middle, with the start of its own colliders' ids. */
function wreckSights(way: WayLevel): readonly { readonly prefix: string; readonly points: readonly Vec2[] }[] {
  const ends = (at: Vec2, yaw: number, body: readonly BodyWall[]): Vec2[] => [at, ...body.flatMap((w) => [onThing(at, yaw, w.a), onThing(at, yaw, w.b)])]
  return way.airfield.wrecks.map((w, i) => ({ prefix: `way:wreck:${i}:`, points: ends(w.at, w.yaw, WAY_BODIES.wrecks[i % 2] ?? []) }))
}

/** Half the frame's width either side of the look (half NIGHT_PRINT.fovDegrees, the narrowest frame a window shows). */
const HALF_FRAME = (NIGHT_PRINT.fovDegrees * Math.PI) / 360

/** Whether `p` stands inside the frame of a player at `from` looking along `yaw`. */
const inFrame = (from: Vec2, yaw: number, p: Vec2): boolean => Math.abs(wrapAngle(exact.atan2(-(p.x - from.x), -(p.z - from.z)) - yaw)) <= HALF_FRAME

/**
 * R195 (ruling B): whether a wreck stands in your view this tick: some point of it inside the frame, within MAP_LIE.seen's
 * metres, and nothing that stops sight between but itself. Never from a refuge or underground.
 */
export function inView(level: BreachLevel, way: WayLevel, player: Pick<PlayerState, 'at' | 'yaw' | 'inside' | 'underground'>): boolean {
  const seen = MAP_LIE.seen
  if (seen === null || underGround(level, player) || player.inside !== null) return false
  const set = levelColliders(level)
  return wreckSights(way).some((t) => t.points.some((p) => {
    const d = distance(player.at, p)
    if (d < 1e-6) return true
    if (d > seen.metres || !inFrame(player.at, player.yaw, p)) return false
    if (level.heights !== undefined) return openBetween(level, player.at, p, 1.6, t.prefix)
    return raycast(set, player.at, sub(p, player.at), d, (c) => c.blocksSight && !c.id.startsWith(t.prefix)) === null
  }))
}

/** One face of a sign that carries its words: the middle of the words, the way the face looks (as PlayerState.yaw), the words' two outer ends, and how high the lowest letter's foot stands (metres). */
export interface SignFace {
  readonly middle: Vec2
  readonly yaw: number
  readonly ends: readonly Vec2[]
  readonly foot: number
}

/**
 * What stops sight but stands lower than any sign's words, by its top (metres): the cover laid by a station (geometry.ts
 * `cover`) and, R208, each wrecked helicopter, under the airfield's box (PLACE_SIGNS.board.y). R212 (ruling S): and the
 * walls R212 gave a station and a kiosk, as tall as each is drawn: on careful 46 a station stands in the town gate's own
 * cell, and with its walls taken as standing to the sky its name was read from 70% of its ring (floor 75%), where on the
 * screen the name stands 1.3 m over the station's roof.
 */
const LOW: readonly (readonly [string, AssetName])[] = [['prop.jeep:', 'prop.jeep'], ['prop.crate:', 'prop.crate'], ['way:wreck:', 'vehicle.helicopter-wreck'], ['stationBody:', 'station.security'], ['body:stall:', 'prop.ices']]
const lowTop = (id: string): number | null => {
  const low = LOW.find(([prefix]) => id.startsWith(prefix))
  return low === undefined ? null : assetSpec(low[1]).size[1]
}

/**
 * Whether from `from` (your eye, PLAYER.eyeHeight up) a sign's words at `to`, their foot `foot` metres up, are clear of
 * everything that stops sight but the sign's own thing (colliders whose ids start `own`), and, R218, of what is drawn
 * overhead with no body as tall as it is drawn (overhead.ts). The ray rises from the eye to the words, so it passes over a low thing (lowTop) where it is already above its top as it reaches it.
 */
export function clearToWords(level: BreachLevel, from: Vec2, to: Vec2, own: string, foot: number): boolean {
  const d = distance(from, to)
  if (d < 1e-6) return true
  const set = levelColliders(level)
  if (underACrown(set, from, to, d, foot) || underOverhead(level, from, to, foot, foot + PLACE_SIGNS.board.capMetres)) return false
  if (level.heights !== undefined) return openBetween(level, from, to, foot, own)
  const passed = new Set<string>()
  for (;;) {
    const hit = raycast(set, from, sub(to, from), d, (c) => c.blocksSight && !c.id.startsWith(own) && !passed.has(c.id))
    if (hit === null) return true
    const top = lowTop(hit.id)
    if (top === null || PLAYER.eyeHeight + ((foot - PLAYER.eyeHeight) * hit.distance) / d <= top) return false
    passed.add(hit.id)
  }
}

/**
 * At the bodies' rejoin (WORDS_CLEAR): whether a palm's crown (WORDS_CLEAR.parts' plant.areca, over the trunk R212 gave
 * each palm of the verges and the meadow, its scale read from the trunk's) stands across the sight from the eye to a
 * word whose letters run from `foot` to a cap over it, where that sight is at the crown's height: on exposed a crown
 * 8 m before the AIRFIELD sign hid the word from the north side while the rules read it there. The forests' trees and
 * what grows inside a pen have no crown in the rules (their trunks stop sight already, and a pen's own trees are the
 * art's draw).
 */
function underACrown(set: ReturnType<typeof levelColliders>, from: Vec2, to: Vec2, d: number, foot: number): boolean {
  const crown = WORDS_CLEAR.parts['plant.areca']?.find(([, b]) => b > PLAYER.eyeHeight)
  if (crown === undefined) return false
  const [h, b, t] = crown
  const top = foot + PLACE_SIGNS.board.capMetres
  const eye = PLAYER.eyeHeight
  const reach = h * 2
  const box = { min: { x: Math.min(from.x, to.x) - reach, z: Math.min(from.z, to.z) - reach }, max: { x: Math.max(from.x, to.x) + reach, z: Math.max(from.z, to.z) + reach } }
  const dir = { x: (to.x - from.x) / d, z: (to.z - from.z) / d }
  return collidersIn(set, box, (c) => c.id.startsWith('body:trunk:') && c.shape.kind === 'circle').some((c) => {
    if (c.shape.kind !== 'circle') return false
    const k = c.shape.radius / NIGHT_BODIES.palm
    const [half, cf, ct] = [h * k, b * k, t * k]
    // Where the sight's plan line enters and leaves the crown's disc, as shares of the way to the word.
    const rx = c.shape.center.x - from.x, rz = c.shape.center.z - from.z
    const along = rx * dir.x + rz * dir.z
    const off2 = rx * rx + rz * rz - along * along
    if (off2 >= half * half) return false
    const w = Math.sqrt(half * half - off2)
    const [t0, t1] = [Math.max(0, (along - w) / d), Math.min(1, (along + w) / d)]
    if (t0 >= t1) return false
    // The sights to the letters' feet and their caps, at the crown: lowest where it enters, highest where it leaves.
    return eye + (foot - eye) * t0 < ct && eye + (top - eye) * t1 > cf
  })
}

/**
 * The faces of the town's gate that carry its name (PLACE_SIGNS.gateName): the lintel's front, facing the park; its back
 * (`gateNameBack`, R203); and each end wall's outer face (`gateNameEnds`, the coordinating session's ruling O, R208,
 * `gateEnd`: from either end the cold check saw a grey slab and no name).
 */
export function gateNameFaces(way: Pick<WayLevel, 'town'>): readonly SignFace[] {
  const { at, yaw } = way.town.gate
  const face = (turn: number, { out, halfWide, foot }: { readonly out: number; readonly halfWide: number; readonly foot: number }): SignFace => {
    const y = wrapAngle(yaw + turn)
    return { middle: onThing(at, y, [0, out]), yaw: y, ends: [-1, 1].map((s) => onThing(at, y, [s * halfWide, out])), foot }
  }
  const { gateName: lintel, gateEnd: end } = PLACE_SIGNS
  return [
    face(0, lintel),
    ...(PLACE_SIGNS.gateNameBack ? [face(Math.PI, lintel)] : []),
    ...(PLACE_SIGNS.gateNameEnds ? [face(Math.PI / 2, end), face(-Math.PI / 2, end)] : []),
  ]
}

/**
 * R208 (O, PLACE_SIGNS.gateClear): where nothing of the town gate's own dressing stands, as outlines (world metres, each a
 * rectangle's four corners): in front of the lintel's two faces and over the gate, out `ahead` metres from each face and
 * `aside` metres past either end of its words; and in front of each end wall's name, as far out (`gateNameEnds`).
 */
export function gateClearOutlines(way: Pick<WayLevel, 'town'>, what: 'lamp' | 'banner' = 'lamp'): readonly (readonly Vec2[])[] {
  const { at, yaw } = way.town.gate
  const { gateName: lintel, gateEnd: end, gateClear: clear } = PLACE_SIGNS
  if (clear.ahead <= 0) return []
  const rect = (x: number, z: number): Vec2[] => [[-x, -z], [x, -z], [x, z], [-x, z]].map(([a, b]) => onThing(at, yaw, [a!, b!]))
  const endAside = what === 'banner' ? clear.bannerAside : clear.aside
  return [rect(lintel.halfWide + clear.aside, lintel.out + clear.ahead), ...(PLACE_SIGNS.gateNameEnds ? [rect(end.out + clear.ahead, end.halfWide + endAside)] : [])]
}

/** Whether `p` stands inside a convex outline (its corners in order, either way round). */
export function insideOutline(outline: readonly Vec2[], p: Vec2): boolean {
  let sign = 0
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i]!, b = outline[(i + 1) % outline.length]!
    const cross = (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x)
    if (cross === 0) continue
    if (sign === 0) sign = Math.sign(cross)
    else if (Math.sign(cross) !== sign) return false
  }
  return true
}

/** R208 (O): whether `p` stands where nothing of the town gate's own dressing stands (gateClearOutlines): a lamp's post, or a banner's (`what`). */
export const beforeTheGatesName = (way: Pick<WayLevel, 'town'>, p: Vec2, what: 'lamp' | 'banner' = 'lamp'): boolean => gateClearOutlines(way, what).some((o) => insideOutline(o, p))

/**
 * The coordinating session's ruling G (2026-12-20, R200): whether the town's gate stands in your view this tick, which is
 * only where its name reads (PLACE_SIGNS.gateName): you on the side a face of the name looks to, no more than
 * `offSquareDegrees` off square-on and within PLACE_SIGNS.readMetres of its middle; both ends of the name inside the
 * frame; nothing that stops sight between you and either end but the gate itself. Never from a refuge or underground.
 * R200 took the front alone; the coordinating session's ruling P (2026-12-21, R209, `gateFoundFromEverySide`): every
 * face that carries the name (gateNameFaces: the lintel's front and back, each end), so the gate is found as every other
 * place is, its name read from whichever side.
 */
export function gateNameInView(level: BreachLevel, way: WayLevel, player: Pick<PlayerState, 'at' | 'yaw' | 'inside' | 'underground'>): boolean {
  if (underGround(level, player) || player.inside !== null) return false
  const faces = gateNameFaces(way)
  const most = exact.cos((PLACE_SIGNS.gateName.offSquareDegrees * Math.PI) / 180)
  return (PLACE_SIGNS.gateFoundFromEverySide ? faces : faces.slice(0, 1)).some((f) => {
    const d = distance(player.at, f.middle)
    const out = forward(f.yaw)
    const square = d < 1e-6 ? 0 : ((player.at.x - f.middle.x) * out.x + (player.at.z - f.middle.z) * out.z) / d
    if (d > PLACE_SIGNS.readMetres || square < most) return false
    return f.ends.every((end) => inFrame(player.at, player.yaw, end) && clearToWords(level, player.at, end, 'way:gate:', f.foot))
  })
}

/** R200 (ruling G): whether you stand at the town's gate: within MAP_LIE.gateReachMetres of where you stand at it, on its park side. */
export function atTheGate(way: WayLevel, p: Vec2): boolean {
  const { at, yaw } = way.town.gate
  const out = forward(yaw)
  return (p.x - at.x) * out.x + (p.z - at.z) * out.z > 0 && distance(p, way.town.at) <= MAP_LIE.gateReachMetres
}
