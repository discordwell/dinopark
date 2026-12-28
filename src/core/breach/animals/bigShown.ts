/**
 * Unit `breach-animals`. R371, 158, 179: where the largest hunter of an area he came to by road can be shown to him, once, whole and against the sky as it goes by before him (data/felt.ts `FELT.shown`).
 * A line it walks straight, by the net its own body goes by, that lies in his picture for some seconds whether he stands or walks on, with nothing before it: through a gap in the trees, over a road,
 * along a rim, behind a fence, at the end of a lane, it is all one here. Until 2026-12-25 such places were looked for on the flat night's grid, on which every slope and sunk pen is solid: over 12 islands
 * it crossed in 5 areas of 15 within 200 s, and in one of them he had it before him for three seconds.
 */
import type { BreachState, HeadlineState, PlayerState } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { FELT, type GoesBy } from '../../data/felt.ts'
import { BIG_ONE_NIGHT } from '../../data/animals.ts'
import { PLAYER } from '../../data/breach.ts'
import { TICK_SECONDS } from '../../data/scale.ts'
import * as exact from '../../geom/exactMath.ts'
import { add, distance, forward, right, scale, sub, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { clear } from '../../ground/sight.ts'
import { wayDown } from '../../ground/ways.ts'
import { groundAt, isEdge, worldOf } from '../../ground/world.ts'
import { collidersIn } from '../../geom/colliders.ts'
import { signedDistance } from '../../geom/shapes.ts'
import { wrapAngle } from '../player.ts'
import { wayOut } from '../power.ts'
import { nearestOnSegment } from '../roomPlace.ts'
import { bigComesTo } from './bigWay.ts'
import { yawOf } from './prowlRounds.ts'

const S = FELT.shown
const spot = (level: BreachLevel, p: Vec2): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) })
const eased = (x: number): number => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }

/** How far off it is seen, metres, so many seconds into its walk and so far from its end (breach/felt.ts opensFor). */
export const seenTo = (seconds: number, left: number): number => S.shut + (S.open - S.shut) * eased(seconds / FELT.opens.seconds) * eased(left / FELT.opens.metres)

/** One who stands at a place and looks a way; low, he goes on at half the pace; `still`: he is only asked about as he stands there. */
export interface Looks { readonly at: Vec2; readonly yaw: number; readonly stance?: PlayerState['stance']; readonly still?: true }
const paceOf = ({ stance, still }: Looks): number => (still === true ? 0 : stance === 'crouch' ? PLAYER.crouch : PLAYER.walk)
export interface Shown { readonly to: Vec2; readonly at: Vec2; readonly worth: number }

/** The best line it can walk from `from` so that he, looking as he does, sees it whole; null: none good enough. `half`: only every second of them, for one who asks again and again; `then`: how he will stand and look a little farther on, from where he is to see it as well. */
export function shownFrom(level: BreachLevel, he: Looks, from: Vec2, half?: 0 | 1, then?: Looks): Shown | null {
  const ahead = forward(he.yaw), aside = right(he.yaw), d = sub(from, he.at)
  const f = d.x * ahead.x + d.z * ahead.z, r = d.x * aside.x + d.z * aside.z, gap = distance(from, he.at)
  if (gap < S.begins[0]! || gap > S.begins[1]! || f < S.ahead) return null
  let best: Shown | null = null, n = 0
  for (const over of S.over) for (const deeper of S.deeper) {
    if (half !== undefined && n++ % 2 !== half) continue
    const side = r >= 0 ? -over : over, deep = f + deeper
    const to = add(he.at, add(scale(ahead, deep), scale(aside, side))), long = distance(from, to)
    if (long < S.metres[0]! || long > S.metres[1]! || !keepsOff(he, ahead, from, to, long)) continue
    if (!strides(level, from, to)) continue
    const worth = worthOf(level, he, ahead, from, to)
    if (worth !== null && (best === null || worth > best.worth) && (then === undefined || stillShown(level, then, from, to)) && bigComesTo(level, to) !== null) best = { to, at: add(from, scale(sub(to, from), 0.5)), worth }
    if (best !== null && best.worth >= S.enough) return best
  }
  return best
}

/** What it pushes through: planting. */
const PLANTED = /^land:(hedge|bed|thicket|reeds):/
/**
 * Whether it walks a line straight, as an animal of its size does and not as the net has it (bigWay.ts), which takes it round every log and up no lip a raptor could not step on: over 7 islands 19 lines in
 * 20 across his way were refused for that. It strides over what is no higher than `strides.over`, through planting, up and down a bank of `strides.bank`, and goes under nothing.
 */
export function strides(level: BreachLevel, from: Vec2, to: Vec2): boolean {
  const T = S.strides, w = worldOf(level), long = distance(from, to), n = Math.ceil(long / T.every)
  let was = groundAt(level, from)
  for (let k = 0; k <= n; k++) {
    const p = add(from, scale(sub(to, from), k / n)), foot = groundAt(level, p)
    if (Math.abs(foot - was) > T.bank) return false
    was = foot
    const stands = collidersIn(w.set, { min: { x: p.x - T.wide, z: p.z - T.wide }, max: { x: p.x + T.wide, z: p.z + T.wide } }, (c) => c.blocksMove && !isEdge(c) && (c.band === undefined || (c.band.from < foot + T.tall && c.band.to > foot + (PLANTED.test(c.id) ? T.planted : T.over))))
    if (stands.some((c) => signedDistance(c.shape, p).distance < T.wide)) return false
  }
  return true
}

/** One tick of its walk over such a line: straight, its feet on the ground as a body so long has it, up and down no faster than it can. */
export function stridesOn(level: BreachLevel, h: HeadlineState, to: Vec2, speed: number): HeadlineState {
  const T = S.strides, gap = distance(h.at, to), dir = scale(sub(to, h.at), 1 / Math.max(1e-6, gap)), at = add(h.at, scale(dir, Math.min(gap, speed * TICK_SECONDS)))
  const under = [-T.long, 0, T.long].reduce((sum, m) => sum + groundAt(level, add(at, scale(dir, m))), 0) / 3, feet = h.feet ?? groundAt(level, h.at), by = T.climbs * TICK_SECONDS
  const off = wrapAngle(yawOf(h.at, to) - h.facing), turn = (T.turns * Math.PI * TICK_SECONDS) / 180
  return { ...h, at, feet: feet + Math.max(-by, Math.min(by, under - feet)), facing: wrapAngle(h.facing + Math.max(-turn, Math.min(turn, off))) }
}

const PACE = BIG_ONE_NIGHT.pace.crosses
/** It comes no nearer to him than it may, whether he stands or walks on as he looks. */
function keepsOff(he: Looks, ahead: Vec2, from: Vec2, to: Vec2, long: number): boolean {
  for (let m = 0; m <= long; m += 3) {
    const p = add(from, scale(sub(to, from), m / long)), on = add(he.at, scale(ahead, paceOf(he) * Math.min(S.walksOn, S.lead + m / PACE)))
    if (distance(p, he.at) < S.nearest || distance(p, on) < S.nearest) return false
  }
  return true
}

interface Over { readonly trees: readonly { readonly at: Vec2; readonly foot: number; readonly wide: number; readonly from: number; readonly to: number }[]; readonly decks: readonly { readonly a: Vec2; readonly b: Vec2; readonly half: number; readonly upper: number }[] }
const overs = new WeakMap<BreachLevel, Over>()
/** What the picture has and the rules' sight does not: crowns of trees, a road's tall marks, the boards and rails of bridges. */
function oversOf(level: BreachLevel): Over {
  let known = overs.get(level)
  if (known === undefined) overs.set(level, (known = {
    trees: (level.land?.stands ?? []).filter((s) => s.kind === 'tree' || s.kind === 'mark').map(({ at, kind }) => ({ at, foot: groundAt(level, at), ...S.hides[kind as 'tree' | 'mark'] })),
    decks: (level.land?.crossings ?? []).filter((c) => c.kind === 'deck'),
  }))
  return known
}
/** Whether one of them stands before a place, seen from an eye. */
function hidden({ trees, decks }: Over, eye: Spot, at: Spot): boolean {
  const H = S.hides, d = sub(at, eye), rise = at.y - eye.y, long = exact.hypot2(d.x, d.z), way = { x: d.x / long, z: d.z / long }
  for (const t of trees) {
    const q = sub(t.at, eye), on = q.x * way.x + q.z * way.z
    if (on < 1 || on > long - 1 || Math.abs(q.x * way.z - q.z * way.x) > t.wide) continue
    const y = eye.y + (rise * on) / long - t.foot
    if (y > t.from && y < t.to) return true
  }
  return decks.some(({ a, b, half, upper }) => {
    // The bridge's own measure: along it and across it, where the line comes in and goes out.
    const l = distance(a, b), u = { x: (b.x - a.x) / l, z: (b.z - a.z) / l }, e = sub(eye, a)
    let [t0, t1] = [0, 1]
    for (const [from, by, lo, hi] of [[e.x * u.x + e.z * u.z, d.x * u.x + d.z * u.z, 0, l], [e.x * u.z - e.z * u.x, d.x * u.z - d.z * u.x, -half, half]] as const) {
      if (Math.abs(by) < 1e-9) { if (from < lo || from > hi) return false; continue }
      const [x, y] = [(lo - from) / by, (hi - from) / by]
      t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y))
      if (t0 > t1) return false
    }
    const [y0, y1] = [eye.y + rise * t0 - upper, eye.y + rise * t1 - upper]
    return Math.max(y0, y1) > H.deck[0]! && Math.min(y0, y1) < H.deck[1]!
  })
}

/** Whether he has it before him now: in his picture, near enough for the air that is open to him, and nothing before its shoulders. */
export function hasItBefore(level: BreachLevel, he: Looks, big: Vec2): boolean {
  const off = distance(big, he.at), foot = groundAt(level, big), eye: Spot = { x: he.at.x, z: he.at.z, y: groundAt(level, he.at) + PLAYER.eyeHeight }
  return off < S.clear[1]! && Math.abs(wrapAngle(yawOf(he.at, big) - he.yaw)) <= S.sees && clear(level, eye, { ...big, y: foot + bodyOf(level).shoulders })
}
/** Whether a line it was to walk is still one on which he sees it, now that it sets out. */
export const stillShown = (level: BreachLevel, he: Looks, from: Vec2, to: Vec2): boolean => { const ahead = forward(he.yaw); return keepsOff(he, ahead, from, to, distance(from, to)) && worthOf(level, he, ahead, from, to) !== null }
const bodyOf = (level: BreachLevel): (typeof S.bodies)[GoesBy] => S.bodies[level.bigOne?.species as GoesBy] ?? S.bodies.tyrannosaurus

/** What the line is worth, seconds: how long he has it whole in his picture, walking on and, for half as long, standing, and more where the sky is behind it. Null: not long enough. */
function worthOf(level: BreachLevel, he: Looks, ahead: Vec2, from: Vec2, to: Vec2): number | null {
  const long = distance(from, to), step = PACE * S.every, n = Math.floor(long / step), all = oversOf(level), body = bodyOf(level)
  const near = (p: Vec2): boolean => distance(p, he.at) < S.open + 4
  const over: Over = { trees: all.trees.filter((t) => near(t.at)), decks: all.decks.filter((c) => near(c.a) || near(c.b)) }
  const goes = scale(sub(to, from), 1 / long)
  const least = [S.least[0]!, he.still === true ? S.least[0]! : S.least[1]!] as const
  let stands = 0, walks = 0, sky = 0, looks = 0
  for (let k = 1; k <= n; k++) {
    const t = k * S.every, at = add(from, scale(sub(to, from), (k * step) / long)), foot = groundAt(level, at), far = seenTo(t, long - k * step)
    /** How clearly he has it before him there, 0 to 1. */
    const sees = (eyeAt: Vec2): number => {
      const off = distance(at, eyeAt), clearly = Math.min(1, (S.clear[1]! - off) / (S.clear[1]! - S.clear[0]!))
      if (clearly <= 0 || off > far - 2 || Math.abs(wrapAngle(yawOf(eyeAt, at) - he.yaw)) > S.picture) return 0
      const eye: Spot = { x: eyeAt.x, z: eyeAt.z, y: groundAt(level, eyeAt) + PLAYER.eyeHeight }
      if (!clear(level, eye, { ...at, y: foot + body.legs }) || !clear(level, eye, { ...at, y: foot + body.head }) || hidden(over, eye, { ...at, y: foot + body.shoulders })) return 0
      // From its head to its tail, or it is a dark place in a gap.
      for (const m of [body.long, -body.long]) { const end = { ...add(at, scale(goes, m)), y: foot + body.shoulders }; if (!clear(level, eye, end) || hidden(over, eye, end)) return 0 }
      looks++
      // The ground behind its shoulders, as far as the air is open: none.
      const past = S.open / off, end = { x: eyeAt.x + (at.x - eyeAt.x) * past, z: eyeAt.z + (at.z - eyeAt.z) * past }
      if (groundAt(level, end) < eye.y + (foot + body.shoulders - eye.y) * past) sky++
      return clearly
    }
    stands += sees(he.at) * S.every
    walks += sees(add(he.at, scale(ahead, paceOf(he) * Math.min(S.walksOn, S.lead + t)))) * S.every
    // What is left cannot be enough.
    const left = (n - k) * S.every
    if (stands + left < least[0] || walks + left < least[1]) return null
  }
  return stands < least[0] || walks < least[1] ? null : Math.min(walks, 2 * stands) + (S.sky * sky) / Math.max(1, looks)
}

const ways = new WeakMap<BreachLevel, Map<number, readonly Vec2[]>>()
/** The ways he may be on: from the area's gate to each of its hatches, or from where he is to the gate once its siren holds; a place every four metres. Empty until they are worked out (`warmWay`). */
function waysOf(level: BreachLevel, b: Pick<BreachState, 'player' | 'relaysOn'>): readonly (readonly Vec2[])[] {
  const gate = spot(level, wayOut(level)), rooms = level.rooms ?? []
  if (rooms.every((r) => b.relaysOn[r.job] === true)) return [wayDown(level, spot(level, b.player.at), gate)?.map((w) => w.at) ?? []]
  let known = ways.get(level)
  if (known === undefined) ways.set(level, (known = new Map()))
  const all = rooms.flatMap((r) => r.hatches).filter((h) => h.stall === undefined)
  // One of them a time: each is some hundred steps of the net.
  const next = all.findIndex((_, i) => !known.has(i))
  const down = next < 0 ? null : wayDown(level, spot(level, all[next]!.gate.outside), gate)
  if (down !== null) known.set(next, down.map((w) => w.at).reverse())
  return [...known.values()]
}

/** Where he will be and look, so many metres on: down the way he is on, as he looks along it; or straight on. */
export function heGoesTo(level: BreachLevel, b: Pick<BreachState, 'player' | 'relaysOn'>, metres: number): Looks {
  const { at, yaw } = b.player, ahead = forward(yaw)
  let best: { readonly way: readonly Vec2[]; readonly i: number; readonly fits: number } | null = null
  for (const way of waysOf(level, b)) {
    let i = -1, near: number = S.onWay
    way.forEach((p, k) => { const d = distance(p, at); if (d < near) { near = d; i = k } })
    if (i < 0 || i + 3 >= way.length) continue
    const d = sub(way[i + 3]!, way[i]!), fits = (d.x * ahead.x + d.z * ahead.z) / Math.max(1e-6, exact.hypot2(d.x, d.z)) - near / (4 * S.onWay)
    if (best === null || fits > best.fits) best = { way, i, fits }
  }
  if (best === null || best.fits < 0) return { at: add(at, scale(ahead, Math.min(metres, S.straightOn))), yaw }
  let k = best.i, gone = 0
  while (k + 3 < best.way.length && gone < metres) { gone += distance(best.way[k]!, best.way[k + 1]!); k++ }
  return { at: best.way[k]!, yaw: yawOf(best.way[k]!, best.way[Math.min(best.way.length - 1, k + 3)]!) }
}

/** Places it could go to be shown from: round each of `places` on his way, each of the `waits` about it. */
const BESIDE = S.waits.ahead.flatMap((f) => S.waits.aside.map((r) => ({ f, r })))

/**
 * Where it stands before him, to be shown as he comes: the place whose turn it is (one every second tick); null: not there. It is set down there, out of his sight and hearing where it is and where it comes to be:
 * walking, it had two or three times his way round every bank and pen, came late, and followed at his back.
 */
export function placeAhead(level: BreachLevel, b: Pick<BreachState, 'player' | 'relaysOn' | 'tick'>, big: Vec2): Vec2 | null {
  if ((b.tick as number) % 2 !== 0) return null
  const turn = (b.tick as number) / 2, metres = S.places[Math.floor(turn / BESIDE.length) % S.places.length]!, { f, r } = BESIDE[turn % BESIDE.length]!, you = b.player.at
  if (distance(big, you) < S.unheard) return null
  const he = heGoesTo(level, b, metres), p = add(he.at, add(scale(forward(he.yaw), f), scale(right(he.yaw), r)))
  if (distance(p, you) < S.unheard) return null
  const at = bigComesTo(level, p)
  return at === null || shownFrom(level, he, at) === null ? null : { x: at.x, z: at.z }
}

/** A place it can set out from before him as he stands and looks, `you` where he is now, and the line it walks from there: some looked at each time it is asked, `turn` by turn. Null: none of those. */
export function setsOutBefore(level: BreachLevel, he: Looks, you: Vec2, big: Vec2, turn: number, then?: Looks): { readonly from: Vec2; readonly line: Shown } | null {
  const { ahead, aside, unseen, looks } = S.atOnce, all = ahead.length * aside.length
  if (distance(big, you) < unseen) return null
  for (let i = 0; i < looks; i++) {
    const k = (turn * looks + i) % all, p = add(he.at, add(scale(forward(he.yaw), ahead[Math.floor(k / aside.length)]!), scale(right(he.yaw), aside[k % aside.length]!)))
    if (distance(p, you) < unseen) continue
    const at = bigComesTo(level, p)
    if (at === null || distance(at, you) < unseen) continue
    const from = { x: at.x, z: at.z }, line = shownFrom(level, he, from, undefined, then)
    if (line !== null) return { from, line }
  }
  return null
}

/** From where it stands before him and he sees no line of it, a few strides to a place near by from which he will: one looked at a tick. */
export function stepsAside(level: BreachLevel, b: Pick<BreachState, 'player' | 'relaysOn' | 'tick'>, big: Vec2): Vec2 | null {
  const turn = (b.tick as number) % (S.aside.ways * S.aside.metres.length), metres = S.aside.metres[turn % S.aside.metres.length]!, a = (2 * Math.PI * Math.floor(turn / S.aside.metres.length)) / S.aside.ways
  const to = add(big, { x: exact.cos(a) * metres, z: exact.sin(a) * metres }), gap = distance(to, b.player.at)
  if (gap < S.begins[0]! || gap > S.begins[1]! + 6 || distance(b.player.at, nearestOnSegment(b.player.at, big, to)) < S.passes) return null
  const he = heGoesTo(level, b, (PLAYER.walk * metres) / BIG_ONE_NIGHT.pace.waits)
  return shownFrom(level, he, to) === null || !strides(level, big, to) ? null : to
}

/** Whether he still comes toward where it stands. */
export function comesToIt(level: BreachLevel, b: Pick<BreachState, 'player' | 'relaysOn'>, big: Vec2): boolean {
  const { at } = b.player, on = sub(heGoesTo(level, b, 24).at, at), it = sub(big, at)
  return on.x * it.x + on.z * it.z > 0
}

/** Off from him by the straightest line there is away from him, and never past him: by the net's ways it came round by where he walked. Null: none here. */
export function stepsOff(level: BreachLevel, big: Vec2, you: Vec2): Vec2 | null {
  const gap = distance(big, you), away = yawOf(you, big)
  for (const metres of S.off.metres) for (const turn of S.off.turns) for (const side of turn === 0 ? [0] : [1, -1]) {
    const to = add(big, scale(forward(away + side * turn), metres))
    if (distance(you, nearestOnSegment(you, big, to)) >= gap - 1 && strides(level, big, to) && bigComesTo(level, to) !== null) return to
  }
  return null
}
