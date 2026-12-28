/** R418: which one thing is seen from under a hatch's lid where nothing that lives is about (data/lids.ts), on the side he looks to and where nothing stands before it; and where it is by now. */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { LidNow } from '../../contract/room.ts'
import { LIDS, type LidSight } from '../data/lids.ts'
import { HATCH_PEEK, ROOM } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, forward, scale, type Spot, type Vec2 } from '../geom/vec2.ts'
import { clear } from '../ground/sight.ts'
import { netOf, PERSON, walksStraight } from '../ground/ways.ts'
import { groundAt } from '../ground/world.ts'
import { createRng } from '../rng.ts'
import { yawTo } from './room.ts'
import { offLook } from './usable.ts'

/** A lid: its zone and its place among that zone's hatches. */
export interface Lid { readonly zone: number; readonly hatch: number }

/**
 * Whether a point is in plain sight from the gap under a lid. The eye there stands inside the hatch's own body, which the world's sight lines stop at, so that is left out; the block the lid leans back on, a metre
 * and a half high behind it, does hide what is that way.
 */
export function seenFrom(level: BreachLevel, { zone, hatch }: Lid, p: Spot): boolean {
  const h = level.rooms![zone]!.hatches[hatch]!, from = h.at, front = forward(h.stall !== undefined ? h.facing : yawTo(from, h.gate.at)), d = distance(p, from)
  if (d > 1e-6 && ((p.x - from.x) * front.x + (p.z - from.z) * front.z) / d < -BEHIND_IT) return false
  return clear(level, { ...from, y: groundAt(level, from) + HATCH_PEEK.eyeMetres }, p, `hatch:${zone}:${hatch}`)
}
/** The cosine of half the way the block takes of all round him: two metres to each side, and so far behind. */
const BEHIND_IT = ROOM.hatchBlock.behindMetres / exact.hypot2(ROOM.hatchBlock.behindMetres, ROOM.hatchBlock.wideMetres / 2)

/** Whether something that lives is there to be seen: near him, or not far off where he looks. */
export function aliveInSight(level: BreachLevel, b: Pick<BreachState, 'actors' | 'player'>, lid: Lid): boolean {
  const { at, yaw } = b.player, A = LIDS.alive
  return b.actors.some((a) => {
    const d = distance(a.at, at)
    return a.mode !== 'dead' && (d <= A.near || (d <= A.ahead && offLook(at, yaw, a.at) <= (A.degrees * Math.PI) / 180)) && seenFrom(level, lid, { ...a.at, y: groundAt(level, a.at) + 0.9 })
  })
}

/** Its own frame on the ground: `out` metres from the lid the way it was set, `aside` to the right of that. */
export function outFrom(now: Pick<LidNow, 'from' | 'yaw'>, out: number, aside: number): Vec2 {
  const ahead = forward(now.yaw)
  return add(now.from, add(scale(ahead, out), scale({ x: -ahead.z, z: ahead.x }, aside)))
}

/** How far off `what` can be there with its middle the way `yaw` from the lid (0: it comes up to it), seen whole from the gap and on ground that is right for it; null: it cannot. */
function fits(level: BreachLevel, what: LidSight, lid: Lid, from: Vec2, yaw: number): number | null {
  const floor = groundAt(level, from)
  const seen = (out: number, aside: number, high: number, [low, up]: readonly [number, number]): boolean => {
    const p = outFrom({ from, yaw }, out, aside), y = groundAt(level, p)
    return y - floor >= low && y - floor <= up && seenFrom(level, lid, { ...p, y: y + high })
  }
  switch (what) {
    case 'nose': return [LIDS.nose.from - 1, 6, 3.5, 1.6].every((out) => seen(out, 0, 0.3, [-0.7, 0.7])) ? 0 : null
    case 'ball': { const B = LIDS.ball; return [1, 0.75, 0.5, 0.25].every((k) => seen(B.close + (B.from - B.close) * k, ballBends(k), B.radius, [-B.flat, B.flat])) ? 0 : null }
    // Seen over whatever is before them, and on ground they can go along: he sees them walk, and not through a thicket.
    case 'crest': {
      const C = LIDS.crest, on = (off: number, k: number): Spot => { const p = outFrom({ from, yaw }, off, k * C.half); return { ...p, y: groundAt(level, p) } }
      return C.off.find((off) => ALONG.every((k) => seen(off, k * C.half, C.high, C.level)) && seen(off, 0, C.smallHigh, C.level) && walksStraight(netOf(level), PERSON, on(off, -1), on(off, 0)) && walksStraight(netOf(level), PERSON, on(off, 0), on(off, 1))) ?? null
    }
    // Those are the pen's own, and are asked by themselves (ofThePen).
    case 'warm': case 'torn': case 'open': return null
    case 'lamp': { const L = LIDS.lamp; return L.off.find((off) => ALONG.every((k) => seen(off, k * L.half, L.high, L.level))) ?? null }
  }
}
const ALONG = [-1, -0.5, 0, 0.5, 1] as const

/** The bed of a whole pen whose own is away, seen from its lid: the way to it, and how far; null: it has none, or something keeps it, or it is not before him. */
function warmBed(level: BreachLevel, lid: Lid, looks: number, round: boolean): { readonly yaw: number; readonly off: number } | null {
  const h = level.rooms![lid.zone]!.hatches[lid.hatch]!, W = LIDS.warm
  if (h.bed === undefined || h.keeps !== undefined || h.stall !== undefined || h.fence !== 'whole') return null
  const off = distance(h.at, h.bed)
  return off <= W.metres && (round || offLook(h.at, looks, h.bed) <= W.aside) && seenFrom(level, lid, { ...h.bed, y: groundAt(level, h.bed) + W.high }) ? { yaw: yawTo(h.at, h.bed), off } : null
}
/** Why nobody is in this pen, of what he has not had; `off`: how far off that is. By lightning he sees all of it, wherever he looks but at the block behind him. */
function ofThePen(level: BreachLevel, lid: Lid, looks: number, round: boolean, nobody: boolean, had: readonly LidSight[]): Pick<LidNow, 'what' | 'yaw' | 'off'> | null {
  const h = level.rooms![lid.zone]!.hatches[lid.hatch]!, bolt = nobody ? 'open' as const : h.fence === 'broken' ? 'torn' as const : null
  if (bolt !== null && h.stall === undefined && !had.includes(bolt) && (round || offLook(h.at, looks, h.gate.at) <= LIDS.bolt.aside)) return { what: bolt, yaw: yawTo(h.at, h.gate.at), off: distance(h.at, h.gate.at) }
  const bed = had.includes('warm') ? null : warmBed(level, lid, looks, round)
  return bed === null ? null : { what: 'warm', ...bed }
}
/** How far off the straight line the ball is with so much of its way left. */
export const ballBends = (left: number): number => LIDS.ball.bends * exact.sin(Math.PI * left) * left

/** One tick under the lid, after his step (acts/breach.ts). */
export function stepUnderLid(level: BreachLevel, b: BreachState): BreachState {
  const peek = b.rooms?.peek
  // On the journey alone: a night on one park has one hall and its lids as they were.
  if (peek === undefined || level.rooms![peek.zone]!.hall === undefined) return b
  const { lids } = b.rooms!, up = (b.tick - peek.since) / TICK_HZ - LIDS.begins, every = Math.round(LIDS.again * TICK_HZ)
  if (up < 0 || up > LIDS.tries || lids?.peek === peek.since || (b.tick - peek.since - Math.round(LIDS.begins * TICK_HZ)) % every !== 0) return b
  const h = level.rooms![peek.zone]!.hatches[peek.hatch]!, had = lids?.had ?? []
  const set = (now?: LidNow): BreachState => ({ ...b, rooms: { ...b.rooms!, lids: { ...lids, had: now === undefined ? had : [...had, now.what], peek: peek.since, ...(now === undefined ? {} : { now }), ...(now?.what === 'ball' ? { ball: now } : {}) } } })
  // What lives there is what he sees, and nothing is put beside it.
  if (aliveInSight(level, b, peek)) return set()
  // Of those that are left the ones few places have room for before the two that come up to him nearly anywhere (tools/play/underLids.ts); and once the last of the night's sensors is out (R371) nothing that lives.
  const nobody = level.rooms![peek.zone]!.silence === 'nobody' && b.rooms!.zones[peek.zone]!.thrownAt !== undefined
  const rng = createRng(level.seed).fork(`lid:${peek.hatch}`), near = rng.next() < 0.5, hand = rng.next() < 0.5 ? 1 as const : -1 as const
  const order: readonly LidSight[] = ['crest', 'lamp', near ? 'nose' : 'ball', near ? 'ball' : 'nose']
  // The pen's own first: why nobody is in it.
  const pens = ofThePen(level, peek, b.player.yaw, up >= LIDS.round.after, nobody, had)
  if (pens !== null) return set({ since: b.tick, from: h.at, hand, ...pens })
  // Where he goes on looking at what hides everything, it comes from farther round, and is heard there.
  for (const what of order) for (const aside of up < LIDS.round.after ? LIDS.aside : [...LIDS.aside, ...LIDS.round.aside]) {
    if (had.includes(what) || (nobody && LIDS.lives.includes(what))) continue
    const yaw = b.player.yaw + aside, off = fits(level, what, peek, h.at, yaw)
    if (off !== null) return set({ what, since: b.tick, from: h.at, yaw, off, hand })
  }
  return b
}

/** Seconds since the one that goes on now began, and it; null: none does. */
export function lidNow(b: Pick<BreachState, 'rooms' | 'tick' | 'player'>): { readonly now: LidNow; readonly t: number } | null {
  const now = b.rooms?.lids?.now, t = now === undefined ? Infinity : (b.tick - now.since) / TICK_HZ
  return now === undefined || t < 0 || t > LIDS.most ? null : { now, t }
}

const smooth = (t: number): number => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k) }

/** The small one, `t` seconds in: how far from the lid and to which side, what it does, whether it looks at him; null: not seen yet, or gone. */
export function noseAt(t: number): { readonly out: number; readonly aside: number; readonly does: 'run' | 'idle' | 'walk'; readonly toward: boolean; readonly seconds: number } | null {
  const N = LIDS.nose, runs = N.heard + (N.from - N.stands) / N.runs, looks = runs + N.looks, comes = looks + N.comes, sniffs = comes + N.sniffs, off = t - sniffs
  if (t < N.heard) return null
  if (t < runs) return { out: N.from - (t - N.heard) * N.runs, aside: 0, does: 'run', toward: true, seconds: t }
  if (t < looks) return { out: N.stands, aside: 0, does: 'idle', toward: true, seconds: t - runs }
  if (t < comes) return { out: N.stands - (N.stands - N.close) * smooth((t - looks) / N.comes), aside: 0, does: 'walk', toward: true, seconds: t }
  if (off < 0) return { out: N.close, aside: 0, does: 'idle', toward: true, seconds: t - comes }
  const far = off * N.pace
  return far > N.gone ? null : { out: N.close + far * exact.cos(N.aside), aside: far * exact.sin(N.aside), does: 'run', toward: false, seconds: off }
}
/** When its nose is in, when it sneezes. */
export const NOSE_IN = LIDS.nose.heard + (LIDS.nose.from - LIDS.nose.stands) / LIDS.nose.runs + LIDS.nose.looks + LIDS.nose.comes
export const SNEEZES = NOSE_IN + LIDS.nose.sniffs - 0.12

/** The ball, `t` seconds in: how far out and aside, and how far it has rolled; it stays where it has come to. */
export function ballAt(t: number, hand: 1 | -1): { readonly out: number; readonly aside: number; readonly rolled: number } {
  const B = LIDS.ball, k = Math.max(0, 1 - t / B.seconds), left = k * k, way = B.from - B.close
  return { out: B.close + way * left, aside: hand * ballBends(left), rolled: way * (1 - left) }
}

/** The large one and its young one, `t` seconds in, going to `hand`: how far along the crest each is, and whether it stands, which is always to the right of his look: his own arm holds the lid up left of it; null: they are past. */
export function crestAt(t: number, hand: 1 | -1 = 1): { readonly large: number; readonly small: number; readonly stands: boolean } | null {
  const C = LIDS.crest, way = 2 * C.half, at = way * (0.5 + hand * C.stops), arrives = at / C.pace, catches = (C.behind - C.near) / (C.pace * 1.25), small = Math.min(way + 9, (t < arrives + catches ? t * C.pace + Math.max(0, t - arrives) * C.pace * 0.25 : at + C.behind - C.near + (t - arrives - catches) * C.pace)) - C.behind
  const large = t < arrives ? t * C.pace : at + Math.max(0, t - arrives - catches - 0.5) * C.pace
  return large > way ? null : { large: large - C.half, small: small - C.half, stands: t >= arrives && large <= at }
}

/** The man's lamp, `t` seconds in: how far along, how high it is held over his hand's height, how much of it is turned this way, and whether it burns. */
export function lampAt(t: number): { readonly along: number; readonly bob: number; readonly toward: number; readonly burns: boolean } {
  const L = LIDS.lamp, k = Math.min(1, t / L.walks), walks = k < 1
  return { along: -L.half + 1.6 * L.half * k, bob: walks ? L.bobs * exact.sin(2 * Math.PI * L.stepsHertz * t) : 0, toward: smooth((t - L.walks - 0.35) / L.turns), burns: t < L.walks + L.stands + L.turns }
}
