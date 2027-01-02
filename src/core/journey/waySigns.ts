/**
 * R402: the keepers' boards that show an area's own way down to its hall (data/waysIn.ts): the first in sight of the gate, then one after another beside the way one walks to the house, and one
 * before it. Each is a picture of that way and of no other, lit, and has no word and no arrow: whoever has seen the first knows at the gate that this area is another one. Laid once with the level.
 */
import type { BreachLevel } from '../../contract/level.ts'
import { inTheTrainsRoom } from '../breach/coasters.ts'
import { gateFrame } from '../breach/gateWay.ts'
import { beforeTheGatesName } from '../breach/wayBodies.ts'
import { wayMouth } from '../breach/wayPlaces.ts'
import { HEIGHTS } from '../data/ground.ts'
import { WAY_SIGN as SIGNS } from '../data/waysIn.ts'
import * as exact from '../geom/exactMath.ts'
import type { Collider } from '../geom/shapes.ts'
import { LEG_GATE } from '../data/journey.ts'
import { collidersIn } from '../geom/colliders.ts'
import { raySpan, signedDistance } from '../geom/shapes.ts'
import { add, distance, forward, scale, sub, type Spot, type Vec2 } from '../geom/vec2.ts'
import { clear } from '../ground/sight.ts'
import { openNear, PERSON, wayBetween } from '../ground/ways.ts'
import { fitsAt, groundAt, inTheWay, worldOf } from '../ground/world.ts'

/** The place `metres` along a way of places, and the way it goes there. */
function along(at: readonly Spot[], metres: number): { readonly at: Vec2; readonly dir: Vec2 } | null {
  let left = metres
  for (let i = 1; i < at.length; i++) {
    const [a, b] = [at[i - 1]!, at[i]!], long = distance(a, b)
    if (left <= long && long > 1e-6) return { at: add(a, scale(sub(b, a), left / long)), dir: scale(sub(b, a), 1 / long) }
    left -= long
  }
  return null
}

/** A board's face as one reads it: points across it and up it, metres, and how many of them one has in view who can read it. */
const FACE = { across: [-0.5, 0, 0.5], up: [2.3, 2.95, 3.6], reads: 7 } as const
/**
 * Whether one who stands at `from` reads a board at `at` that faces him: the ground and what is solid are not before it, nor what hides it only as it is drawn (a wreck's upper half, `seen:`). 2027-01-01: the first board on the way to a
 * stables' trough stood two metres behind a jeep on its side; its upper edge showed from twenty-four metres and nothing of it from ten.
 */
export function readsFrom(level: BreachLevel, from: Vec2, { at, facing }: { readonly at: Vec2; readonly facing: number }): boolean {
  const eye = { ...from, y: groundAt(level, from) + HEIGHTS.you.stand - 0.15 }, foot = groundAt(level, at), side = { x: exact.cos(facing), z: -exact.sin(facing) }
  const before = collidersIn(worldOf(level).set, { min: { x: Math.min(from.x, at.x) - 1, z: Math.min(from.z, at.z) - 1 }, max: { x: Math.max(from.x, at.x) + 1, z: Math.max(from.z, at.z) + 1 } }, (c) => c.id.startsWith('seen:'))
  let reads = 0
  for (const a of FACE.across) for (const up of FACE.up) {
    const p = { ...add(at, scale(side, a)), y: foot + up }
    const hid = before.some((c) => { const span = raySpan(c.shape, eye, sub(p, eye)); if (span === null || c.band === undefined) return span !== null; const [y0, y1] = span.map((t) => eye.y + (p.y - eye.y) * t) as [number, number]; return Math.max(y0, y1) > c.band.from && Math.min(y0, y1) < c.band.to })
    if (!hid && clear(level, eye, p, 'waysign:')) reads++
  }
  return reads >= FACE.reads
}

export function withWaySigns(level: BreachLevel): BreachLevel {
  // From where he stands before it on the inside: behind it lies ground that is shut off (597), as near to its middle.
  const own = level.road === undefined ? wayMouth(level) : null, gate = level.way?.town.at
  if (own === null || gate === undefined) return level
  const spot = (p: Vec2): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) }), from = openNear(level, 'person', spot(gate), 14), to = openNear(level, 'person', spot(own.from), 6), way = from === null || to === null ? null : wayBetween(level, PERSON, from, to, 600_000)
  if (way === null || !way.there) return level
  const world = worldOf(level), signs: { readonly at: Vec2; readonly facing: number; readonly here?: true }[] = [], wanted: number[] = []
  for (let m = SIGNS.first as number; m < way.metres - SIGNS.last - SIGNS.every / 2; m += SIGNS.every) wanted.push(m)
  wanted.push(Math.max(SIGNS.first, way.metres - SIGNS.last))
  /** `far`: past the strip before the gate that is kept free, and then in plain sight of whoever comes along the way. */
  const put = (m: number, far = false): void => {
    const back = along(way.at, Math.max(0, m - SIGNS.reads))!.at, eye = { ...back, y: groundAt(level, back) + HEIGHTS.you.stand - 0.15 }
    const faces = (at: Vec2): number => exact.atan2(back.x - at.x, back.z - at.z)
    // Where there is room for it, a little farther on or back if there is none; and the first where nothing the gate is dressed with stands before it (seen on the page: a banner did).
    const found = [0, 3, -3, 6, -6, 9, -9, 12, -12].flatMap((by) => { const on = along(way.at, m + by); return on === null ? [] : SIGNS.off.flatMap((off) => [1, -1].map((side) => ({ on, at: add(on.at, scale({ x: -on.dir.z, z: on.dir.x }, side * off)) }))) }).find(({ on, at }) => {
      const across = { x: -on.dir.z, z: on.dir.x }, y = groundAt(level, at)
      return Math.abs(y - groundAt(level, on.at)) < SIGNS.stands && [-SIGNS.half, 0, SIGNS.half].every((s) => { const p = add(at, scale(across, s)), g = groundAt(level, p); return Math.abs(g - y) < 0.35 && fitsAt(world, p, g, 0.5, HEIGHTS.you.stand) && !level.geometry.colliders.some((c) => inTheWay(c, g + 2.4, 2) && nearTo(c, p, 0.4)) }) && !inTheTrainsRoom(level, at, SIGNS.half + 0.3, SIGNS.high) && signs.every((s) => distance(s.at, at) > 20) && gateFrame(level.way!, at).out > SIGNS.inside && (signs.length > 0 || (far ? clear(level, eye, { ...at, y: y + SIGNS.high - 0.4 }) : beforeTheGatesName(level.way!, at, 'banner')))
        // And whoever comes along the way reads it, from where he first can till he is at it.
        && [...new Set(SIGNS.readsAt.map((off) => Math.max(0, m - off)))].every((s) => readsFrom(level, along(way.at, s)!.at, { at, facing: faces(at) }))
    })
    // Its face to where he comes from: a way that turns there had one edge on to him (seen on the page).
    if (found !== undefined) signs.push({ at: found.at, facing: faces(found.at) })
  }
  // The cable's first board is looked for from where he stands as he comes in, for its station is no house one makes for: laid by the way alone it was hidden from there on seven islands of ten, behind a rise or a hedge, or stood
  // farther off than the mist lets one see (2026-12-27).
  if (own.way === 'cable') { const first = fromTheGate(level, world, way.at); if (first !== null) signs.push(first) }
  wanted.forEach((m) => put(m))
  // The way to a house near the gate has few places for one: any other, then, the nearest the gate first (the high land's cable; on two islands of three it had none). And where the strip before the gate has none at all, the first farther on (three islands of ten had no board, 2026-12-27).
  for (const far of [false, true]) for (let m = SIGNS.near as number; signs.length === 0 && m < way.metres - 4; m += 3) put(m, far)
  // The others' mouths have the picture over them (485); its own is a stair in the dark: beside its foot, then, to whoever comes up to it.
  if (own.way === 'cable') {
    const out = scale(sub(own.from, own.at), 1 / Math.max(1e-6, distance(own.from, own.at))), square = Math.abs(out.x) > Math.abs(out.z) ? { x: Math.sign(out.x), z: 0 } : { x: 0, z: Math.sign(out.z) }
    const by = [1, -1].flatMap((side) => [0.3, 1.1, 1.9].map((on) => add(own.from, add(scale(square, on), scale({ x: -square.z, z: square.x }, side * SIGNS.byStair))))).find((p) => signs.every((s) => distance(s.at, p) > 9) && [-SIGNS.half, 0, SIGNS.half].every((s) => { const q = add(p, scale({ x: -square.z, z: square.x }, s)); return fitsAt(world, q, groundAt(level, q), 0.3, HEIGHTS.you.stand) }) && readsFrom(level, add(p, scale(square, 7)), { at: p, facing: exact.atan2(square.x, square.z) }))
    if (by !== undefined) signs.push({ at: by, facing: exact.atan2(square.x, square.z), here: true })
  }
  if (signs.length === 0) return level
  const posts = signs.flatMap((s, i) => [-1, 1].map((side): Collider => {
    const center = add(s.at, scale({ x: exact.cos(s.facing), z: -exact.sin(s.facing) }, side * SIGNS.half)), y = groundAt(level, s.at)
    return { id: `waysign:${i}:${side}`, shape: { kind: 'circle', center, radius: SIGNS.post }, blocksMove: true, blocksSight: false, band: { from: y - 0.5, to: y + SIGNS.high } }
  }))
  return { ...level, waySigns: signs, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, ...posts] } }
}

/** A place for a board in plain sight of whoever has come in by the area's gate: beside the way he will go, its face to him, and nothing before it that stands higher than his knee. Null: there is none. */
function fromTheGate(level: BreachLevel, world: ReturnType<typeof worldOf>, way: readonly Spot[]): { readonly at: Vec2; readonly facing: number } | null {
  const { gate } = level.way!.town, F = SIGNS.fromTheGate, inside = add(gate.at, scale(forward(gate.yaw), LEG_GATE.inMetres)), eye = { ...inside, y: groundAt(level, inside) + HEIGHTS.you.stand - 0.15 }
  const onWay = (p: Vec2): Vec2 => way.slice(1).reduce<Vec2>((near, b, i) => { const a = way[i]!, d = sub(b, a), t = Math.max(0, Math.min(1, ((p.x - a.x) * d.x + (p.z - a.z) * d.z) / Math.max(1e-6, d.x * d.x + d.z * d.z))), q = add(a, scale(d, t)); return distance(p, q) < distance(p, near) ? q : near }, way[0]!)
  let best: { readonly at: Vec2; readonly facing: number; readonly cost: number } | null = null
  for (let turn = -F.aside; turn <= F.aside + 1e-9; turn += F.aside / 10) for (let off = F.near; off <= F.far; off += 1.5) {
    const look = forward(gate.yaw + turn), at = add(inside, scale(look, off)), beside = onWay(at), aside = distance(at, beside), cost = Math.abs(off - F.wants) * 0.4 + Math.max(0, aside - 3) + Math.abs(turn) * 4
    if (aside < SIGNS.off[0]! - 0.6 || (best !== null && cost >= best.cost) || gateFrame(level.way!, at).out <= SIGNS.inside) continue
    const across = { x: -look.z, z: look.x }, y = groundAt(level, at)
    if (Math.abs(y - groundAt(level, beside)) >= SIGNS.stands) continue
    if (![-SIGNS.half, 0, SIGNS.half].every((s) => { const p = add(at, scale(across, s)), g = groundAt(level, p); return Math.abs(g - y) < 0.35 && fitsAt(world, p, g, 0.5, HEIGHTS.you.stand) })) continue
    if (!readsFrom(level, inside, { at, facing: exact.atan2(-look.x, -look.z) })) continue
    // Its foot and its top, and a hand's breadth to each side.
    if (![0.5, SIGNS.high - 0.2].every((up) => clear(level, eye, { ...at, y: y + up }))) continue
    const stands = Array.from({ length: Math.floor(off) - 1 }, (_, i) => add(inside, scale(look, i + 1))).some((p) => { const g = groundAt(level, p); return collidersIn(world.set, { min: { x: p.x - 1, z: p.z - 1 }, max: { x: p.x + 1, z: p.z + 1 } }, (c) => (c.band?.to ?? Infinity) > g + 0.6 && (c.band?.from ?? -Infinity) < g + 2.6).some((c) => signedDistance(c.shape, p).distance < 0.7) })
    if (!stands) best = { at, facing: exact.atan2(-look.x, -look.z), cost }
  }
  return best === null ? null : { at: best.at, facing: best.facing }
}

/** Whether something of a collider is within `metres` of `p` (its box is enough to keep a board out of a crown or a roof). */
const nearTo = (c: Collider, p: Vec2, metres: number): boolean => {
  const s = c.shape
  return s.kind === 'circle' ? distance(s.center, p) < s.radius + metres : false
}
