/**
 * Unit `breach-core`. A heavy one breaks in through an iron grate over one of his keepers' tunnels. The iron bears so much and no more, and there is no dice in it: every time something heavy treads on it, and every second that stands on it with him under it, is
 * added up, and it shows (the earth under it, the bars that sag: view/holeView.ts). When it has borne all it can, something heavy is on it and he is down there near it, earth trickles, the iron groans, once, and after BREAKS_IN.earth seconds it
 * comes down: a foot, the iron, the earth, the rain. What did it does not come down; it draws back. The hole stays for the night (holes.ts).
 *
 * Who stood right under it is hurt once, and not one who is hurt already: nobody dies of a ceiling.
 */
import type { Actor, BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { LandGrate } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { GrateNight, Heavy, RoomsNight } from '../../contract/room.ts'
import { BREAKS_IN as B } from '../data/breaksIn.ts'
import { HEIGHTS } from '../data/ground.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, scale, type Vec2 } from '../geom/vec2.ts'
import { tunnelMetres } from '../ground/tunnelNet.ts'
import { feetOf, groundAt, moveBody, worldOf } from '../ground/world.ts'
import { tickOf } from '../ids.ts'
import { halfOfGrate, lampsBelow } from '../land/place/below.ts'
import { inATunnel } from './aloft.ts'
import { holesIn, rimOf, roundHoles, wayRound } from './holes.ts'

/** One that the iron feels, where it is now. */
interface Body { readonly who: Heavy; readonly tonnes: number; readonly at: Vec2; readonly facing: number }
const weighs = (kind: Actor['kind']): number => B.tonnes[kind]
/** So far past a grate's edge its middle is, and it is on the iron; that of the large one that goes about stops farther off, a foot of it on the bars (bigOneNight.ts, `grate`). */
const FOOT = { pens: 0.3, big: 1.3 } as const
const onIt = (g: LandGrate, { who, at }: Body): boolean => { const h = halfOfGrate(g), by = who === 'headline' ? FOOT.big : FOOT.pens; return Math.abs(at.x - g.at.x) <= h.x + by && Math.abs(at.z - g.at.z) <= h.z + by }

/** Everything heavy that is on its feet up there. */
function heavies(level: BreachLevel, b: BreachState): readonly Body[] {
  const out = b.actors.flatMap((a): Body[] => (weighs(a.kind) < B.from || a.mode === 'dead' || a.mode === 'stunned' || a.gone !== undefined ? [] : [{ who: a.id, tonnes: weighs(a.kind), at: a.at, facing: a.facing }]))
  const big = level.bigOne === undefined ? 0 : weighs(level.bigOne.species)
  return big >= B.from && b.headline.stunned !== true ? [...out, { who: 'headline', tonnes: big, at: b.headline.at, facing: b.headline.facing }] : out
}

/** The night with one of those put where it is held, or a step back from there. */
function put(level: BreachLevel, b: BreachState, who: Heavy, at: Vec2, facing: number, walks: boolean): BreachState {
  if (who === 'headline') return { ...b, headline: { ...b.headline, at, facing, ...(b.headline.feet === undefined ? {} : { feet: groundAt(level, at) }) } }
  return { ...b, actors: b.actors.map((a) => (a.id === who ? { ...a, at, feet: groundAt(level, at), facing, timer: 0, ...(a.mode === 'home' || a.mode === 'feeding' ? { penned: walks ? ('walks' as const) : ('listens' as const) } : {}) } : a)) }
}
/** It lets that grate be for a while: what stood over him at it does not go straight back (animals/atGrates.ts). */
const lets = (b: BreachState, who: Heavy, g: LandGrate): BreachState => (who === 'headline' ? b : { ...b, actors: b.actors.map((a) => (a.id === who ? { ...a, above: { cell: g.cell, since: b.tick, left: b.tick } } : a)) })

const seconds = (b: Pick<BreachState, 'tick'>, since: number): number => ((b.tick as number) - since) / TICK_HZ
const withGrate = (rooms: RoomsNight, to: GrateNight): RoomsNight => ({ ...rooms, grates: rooms.grates?.some((g) => g.cell === to.cell) === true ? rooms.grates.map((g) => (g.cell === to.cell ? to : g)) : [...(rooms.grates ?? []), to] })

/**
 * One of them is a hole already as the night begins, on some islands: by one of the two arches that are nearest to where he comes from, where he sees it down there through the bars, or comes by it, before anything breaks in on him. `start`: where he begins, or comes in.
 */
function brokenBefore(level: BreachLevel, start: Vec2): readonly GrateNight[] | undefined {
  const dug = level.land?.below, W = B.before
  if (dug === undefined || dug.mouths.length === 0 || dug.grates.length === 0) return undefined
  const mouths = [...dug.mouths].sort((a, b) => distance(a.at, start) - distance(b.at, start)).slice(0, 2)
  if (((level.seed >>> 0) * 0.618034 + (mouths[0]!.cell as number) * 0.414214) % 1 >= W.share) return undefined
  const near = mouths.flatMap((m) => {
    const inside = { x: m.at.x - m.out.x, z: m.at.z - m.out.z }
    return dug.grates.map((g) => ({ g, off: distance(g.at, m.at) < W.metres ? tunnelMetres(level, inside, g.at) : Infinity })).filter((x) => x.off <= W.metres).sort((a, b) => a.off - b.off || a.g.cell - b.g.cell).slice(0, 1)
  }).find((x) => rimOf(level, x.g).length > 0)
  return near === undefined ? undefined : [{ cell: near.g.cell, is: 'broken', at: tickOf(0) }]
}

/**
 * The iron grates as the night begins: those on the round of a pen's heavy one have borne its treads by day already, and show it, asleep though it may lie now: so much of all they can. With `brokenBefore`; undefined: none of either.
 */
export function gratesAtDusk(level: BreachLevel, start: Vec2): readonly GrateNight[] | undefined {
  const broken = brokenBefore(level, start) ?? [], worn = (level.rooms ?? []).flatMap((r) => r.pens).flatMap((h): GrateNight[] => {
    const kind = level.animals.find((a) => a.pen === h.pen)?.species
    if (h.keeps === undefined || h.keeps.pack !== null || h.hold === 'out' || kind === undefined || weighs(kind) < B.from) return []
    return (h.keeps.over ?? []).flatMap((k) => { const g = level.land?.below?.grates.find((q) => distance(q.at, h.keeps!.ring[k]!) < 0.1); return g === undefined || broken.some((x) => x.cell === g.cell) ? [] : [{ cell: g.cell, is: 'bears' as const, borne: B.worn }] })
  })
  return broken.length + worn.length === 0 ? undefined : [...broken, ...worn]
}

/** One tick of all of it, after everything up there has stepped; `before`: where that stood then. */
export function stepGrates(level: BreachLevel, before: Pick<BreachState, 'actors' | 'headline'>, given: BreachState, events: GameEvent[]): BreachState {
  const dug = level.land?.below
  if (dug === undefined || dug.grates.length === 0 || given.rooms === undefined) return given
  let b = goRound(level, before, given)
  const up = heavies(level, b), you = b.player, under = inATunnel(level, you), was = new Map(b.rooms!.grates?.map((g) => [g.cell, g]))
  for (const g of dug.grates) {
    const s = was.get(g.cell), on = up.find((h) => onIt(g, h))
    if (s === undefined && on === undefined) continue
    const off = under && distance(g.at, you.at) < B.near ? tunnelMetres(level, you.at, g.at) : Infinity, next = one(level, b, g, s ?? { cell: g.cell, is: 'bears', borne: 0 }, on, up, off, events)
    b = next.b
    if (next.s !== s) b = { ...b, rooms: withGrate(b.rooms!, next.s) }
  }
  return b
}

function one(level: BreachLevel, given: BreachState, g: LandGrate, s: GrateNight, on: Body | undefined, up: readonly Body[], off: number, events: GameEvent[]): { readonly b: BreachState; readonly s: GrateNight } {
  let b = given
  if (s.is === 'bears') {
    if (on === undefined) { if (s.on === undefined) return { b, s }; const { on: _o, ...left } = s; return { b, s: left } }
    const load = Math.sqrt(on.tonnes / B.from), borne = Math.min(1, s.borne + (s.on === on.who ? 0 : load / B.treads) + (off <= B.under ? (load * TICK_SECONDS) / B.stands : 0))
    if (borne < 1 || off > B.near) return borne === s.borne && s.on === on.who ? { b, s } : { b, s: { cell: g.cell, is: 'bears', borne, on: on.who } }
    events.push({ kind: 'grateGives', at: g.at })
    return { b, s: { cell: g.cell, is: 'gives', since: b.tick, by: on.who, from: on.at, facing: on.facing } }
  }
  if (s.is === 'gives') {
    const its = up.find((h) => h.who === s.by), t = seconds(b, s.since)
    // Shot down or gone from there: it holds for now.
    if (its === undefined || distance(its.at, s.from) > 3) return { b, s: { cell: g.cell, is: 'bears', borne: 1 } }
    b = put(level, b, s.by, s.from, s.facing, false)
    if (t >= B.groans && t < B.groans + TICK_SECONDS - 1e-9) events.push({ kind: 'grateGroans', at: g.at })
    return t < B.earth ? { b, s } : { b: comesDown(level, b, g, s.by, events), s: { cell: g.cell, is: 'broken', at: b.tick, by: s.by, from: s.from, facing: s.facing } }
  }
  if (s.by === undefined) return { b, s }
  // It stands with a foot in it, then draws back and lets it be.
  const { by, from, facing, ...done } = s, its = up.find((h) => h.who === by), t = seconds(b, s.at as number)
  // Done; or it is somewhere else, for the night has begun again.
  if (its === undefined || from === undefined || facing === undefined || distance(its.at, from) > 3 || t > B.foot + B.back.metres / B.back.pace + 0.5) return { b: lets(b, by, g), s: done }
  const body = by === 'headline' ? b.headline : b.actors.find((a) => a.id === by)!, left = B.back.metres - distance(from, g.at)
  if (t <= B.foot || left <= 0) return { b: put(level, b, by, from, facing, false), s }
  const { radius, tall } = HEIGHTS.fits.big, step = scale(backFrom(g, from, facing), Math.min(B.back.pace * TICK_SECONDS, left)), { at } = moveBody(worldOf(level), from, feetOf(level, body), step, radius, tall, TICK_SECONDS, false)
  return { b: put(level, b, by, at, facing, true), s: { ...s, from: at } }
}
/** The way it draws back: off the hole, and as far as that lets it backwards. */
function backFrom(g: LandGrate, at: Vec2, facing: number): Vec2 {
  const d = { x: at.x - g.at.x + exact.sin(facing) * 1.5, z: at.z - g.at.z + exact.cos(facing) * 1.5 }, long = exact.hypot2(d.x, d.z)
  return long < 1e-6 ? { x: exact.sin(facing), z: exact.cos(facing) } : scale(d, 1 / long)
}

/** Whoever is so near is shaken by it, as by a fall of so many metres (PlayerState.landed). */
const JOLT = { metres: 9, near: 0.9, him: 2.2 } as const
/** It comes down: on him, if he stands under it still. */
function comesDown(level: BreachLevel, b: BreachState, g: LandGrate, by: Heavy, events: GameEvent[]): BreachState {
  const you = b.player, h = halfOfGrate(g), him = inATunnel(level, you) && Math.abs(you.at.x - g.at.x) <= h.x && Math.abs(you.at.z - g.at.z) <= h.z
  const near = inATunnel(level, you) && distance(you.at, g.at) < JOLT.metres, felt = near ? { ...b, player: { ...you, landed: { at: b.tick, metres: him ? JOLT.him : JOLT.near } } } : b
  events.push({ kind: 'breaksIn', at: g.at, him })
  if (!him || b.hurt !== undefined) return felt
  const first = b.hurtTold === undefined
  events.push({ kind: 'hurt', by, at: g.at, ...(first ? { first: true as const } : {}) })
  return { ...felt, hurt: { at: b.tick, by }, ...(first ? { hurtTold: b.tick } : {}) }
}

type Lamp = { readonly at: Vec2; readonly n: number }
const lamps = new WeakMap<LandGrate, Lamp | null>()
/** The lamp that goes out as one comes down: the nearest under that ceiling, knocked from its hook. */
export function lampBy(level: Pick<BreachLevel, 'land'>, g: LandGrate): Lamp | null {
  let its = lamps.get(g)
  if (its === undefined) {
    const near = (level.land?.below === undefined ? [] : lampsBelow(level.land.below)).map((l, n): Lamp => ({ at: l.at, n })).reduce<Lamp | null>((a, c) => (a === null || distance(c.at, g.at) < distance(a.at, g.at) ? c : a), null)
    lamps.set(g, (its = near !== null && distance(near.at, g.at) < 9 ? near : null))
  }
  return its
}

/** Everything up there goes round the holes there are, but for a small one on its way down one or up (animals/comesIn.ts): its feet are under the ground there. */
function goRound(level: BreachLevel, before: Pick<BreachState, 'actors' | 'headline'>, b: BreachState): BreachState {
  const holes = holesIn(level, b.rooms)
  if (holes.length === 0) return b
  const held = new Set<Heavy>(b.rooms!.grates!.flatMap((g) => (g.is === 'broken' && g.by !== undefined ? [g.by] : []))), down = new Set(b.prowl?.flatMap((m) => (m.inside === undefined ? [] : [m.inside.who])))
  const actors = b.actors.map((a): Actor => {
    if (a.mode === 'dead' || held.has(a.id) || down.has(a.id)) return a
    const rim = weighs(a.kind) < B.from ? B.rim - 0.5 : B.rim, way = a.prowl?.way === undefined ? undefined : wayRound(holes, a.prowl.way, rim), on = way === a.prowl?.way ? a : { ...a, prowl: { ...a.prowl!, way: way! } }
    const feet = feetOf(level, a), by = holes.filter((h) => distance(h.g.at, a.at) < B.rim && Math.abs(feet - h.g.top) < 1 && feet > groundAt(level, a.at) - 0.1), at = by.length === 0 ? a.at : roundHoles(by, before.actors[a.id]?.at ?? a.at, a.at, rim)
    return at === a.at ? on : { ...on, at, feet: groundAt(level, at) }
  }), moved = actors.some((a, k) => a !== b.actors[k])
  const h = b.headline, left = h.way === undefined || held.has('headline') ? undefined : wayRound(holes, h.way.left, B.rim), at = held.has('headline') ? h.at : roundHoles(holes, before.headline.at, h.at, B.rim)
  const headline = at === h.at && (left === undefined || left === h.way!.left) ? h : { ...h, at, ...(h.feet === undefined ? {} : { feet: groundAt(level, at) }), ...(left === undefined ? {} : { way: { ...h.way!, left } }) }
  return moved || headline !== h ? { ...b, actors: moved ? actors : b.actors, headline } : b
}
