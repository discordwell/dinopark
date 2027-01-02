/**
 * Unit `breach-animals`. R219, R220 (the coordinating session's, 2026-12-22, reversible; `BIG_ONE_NIGHT` in
 * src/core/data/animals.ts; notes/design/round-10/big-one.md): where the big one goes on the map's night. The animal the
 * opening shows walks off from its bite and is about all night, out of sight; each sensor's horn is answered by its call;
 * from the second on it crosses the way ahead of you, not hunting; and after the last it hunts the walk to the town's gate:
 * it goes to stand on your way, comes down it to near where it last heard you, looks round, and begins again.
 *
 * Nothing here moves it: each errand is a goal on the park's own walking grid and a time, and step.ts walks it there
 * (`stepHunt`), at the errand's pace, and charges when it sees you. Passing by, it is told where you are as an errand is
 * planned, to keep off you; hunting, it knows only where it last heard or saw you (`heard`). It never stands within `hunts.gateMetres` of the town's gate.
 */
import { onFoot } from '../roomPlace.ts'
import { LAND } from '../../data/land.ts'
import type { BigHunt, BreachEvent, BreachState, HeadlineState, HuntLeg } from '../../../contract/breach.ts'
import type { Tick } from '../../../contract/ids.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { WayLevel } from '../../../contract/way.ts'
import { levelColliders, levelNav } from '../../../level/geometry.ts'
import { FELT } from '../../data/felt.ts'
import { DINNER } from '../../data/dinner.ts'
import { ROAD_LIFE } from '../../data/journey.ts'
import { dinnerHatch, liftAt } from '../dinnerAt.ts'
import { BIG_ONE_NIGHT as N } from '../../data/animals.ts'
import { JOB, PLAYER } from '../../data/breach.ts'
import { OPENING_PLAN } from '../../data/opening.ts'
import { TICK_HZ } from '../../data/scale.ts'
import * as exact from '../../geom/exactMath.ts'
import { moveCircle } from '../../geom/move.ts'
import { openBetween } from '../../ground/sight.ts'
import { add, distance, forward, scale, sub, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { tickOf } from '../../ids.ts'
import { jobsLeft, socketsDone, socketsOf, wayOut } from '../power.ts'
import { openingPoint } from '../opening.ts'
import { leftAt } from '../outThere.ts'
import { clearLine, costFrom, dropField, fieldTo, openNear, warmField, wayPoints } from '../way.ts'
import { groundAt } from '../../ground/world.ts'
import { warmWay, wayDown } from '../../ground/ways.ts'
import { ALONGSIDE } from '../../data/ownNight.ts'
import { rumblesOf } from '../train.ts'
import { bigAnswers } from './alongside.ts'
import { comesToIt, placeAhead, stepsAside, stepsOff, type Shown } from './bigShown.ts'
import { BIG_BODY, bigByNet, bigComesTo, bigGets, bigGoesRound, bigPasses, bigStands, bigUnderWay } from './bigWay.ts'
import { startHeadline } from './spawn.ts'
import { underGround } from '../aloft.ts'
import { atGrate, bigGrowls, bigHearsUnder, grateOf, nearIt, hadEnough, seesUnder } from './atGrates.ts'
import { AT_GRATE } from '../../data/atGrates.ts'

/** Whether this night's big one goes by the rules here: the map's night with a big one out, and not the one-room prototype. */
export const huntsTheNight = (level: BreachLevel): level is BreachLevel & { readonly way: WayLevel } =>
  N.on && level.way !== undefined && level.bigOne !== undefined

/** The big one is something near you: striking, or on its feet within `BIG_ONE_NIGHT.nearMetres`; on today's night whenever it is called. */
export const bigOneNear = (b: Pick<BreachState, 'headline' | 'player'>): boolean =>
  b.headline.phase === 'striking' || (b.headline.phase === 'called' && (b.headline.hunt === undefined || distance(b.headline.at, b.player.at) <= N.nearMetres))

/** Whether a called big one is walking at `tick`, not standing or finding its way (the view's clip, its footfalls, step.ts's step). */
export const bigOneWalks = (h: HeadlineState, tick: number): boolean => bigOneSetsOut(h, tick) && bigUnderWay(h)

/** Whether its errand has it go somewhere at `tick`, whether or not it has a way there. */
export function bigOneSetsOut(h: HeadlineState, tick: number): boolean {
  if (h.phase !== 'called' || h.goal === undefined) return false
  if (h.hunt === undefined) return h.until === undefined
  return h.hunt.until === undefined && tick >= (h.hunt.sets ?? h.hunt.since) && distance(h.at, h.goal) > ARRIVED
}

/** It stands there once this near its goal, metres. */
const ARRIVED = 1.5
/** The errands on which it is not hunting: it passes by, and sees you only `passingSightMetres` off. */
export const PASSING: readonly HuntLeg[] = ['leaves', 'about', 'waits', 'crosses', 'train', 'home', 'dines', 'grate']

const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
/** A way over the grid is about this much longer than the straight line, as the errands' times are judged. */
const DETOUR = 1.25
/** About, it looks at where to be next this often, ticks: what it asks (a way to a sensor, to the gate) is not free. */
const THINKS = 6
/** The seconds a goal's way is found in before it sets out (`warmField`'s share a tick; the whole field is about 0.67 million units). */
const FINDS = 1.2

/** As control comes back (R219): past where it bit, on its way home with its back to you (`BIG_ONE_NIGHT.leaves`). */
export function bigOneLeavesTheDoor(level: BreachLevel, tick: Tick): HeadlineState {
  const home = startHeadline(level)
  if (!huntsTheNight(level)) return home
  const door = level.opening.door
  // R446: it goes on from where he saw the last of it, off in the dark; or, where another ate the man, from behind the house whose shutters it tore: the way on is open.
  const { out } = level.opening
  if (out !== undefined) {
    const past = out.eater.round === true ? leftAt(out) : openingPoint(level, { u: 0, v: N.leaves.behindMetres })
    const at = level.heights !== undefined && bigByNet(level) ? putDown(level, past, door) : (openNear(level, past, N.leaves.metres, home.at) ?? past)
    return { ...home, phase: 'called', at, goal: level.heights === undefined ? home.at : bigByNet(level) ? goesFrom(level, at, door) : leavesFor(level), facing: yawTo(door, at), hunt: { leg: 'leaves', sensors: 0, crossed: 0, since: tick } }
  }
  // Walled in, the post's yard holds no animal that size: it has gone out over the wall, and is heard going beyond it.
  if (level.houses !== undefined) {
    const out = openNear(level, door, N.leaves.beyondMetres, home.at)
    return out === null ? home : { ...home, phase: 'called', at: out, goal: level.heights === undefined ? home.at : leavesFor(level), facing: yawTo(door, out), hunt: { leg: 'leaves', sensors: 0, crossed: 0, since: tick } }
  }
  const bite = openingPoint(level, OPENING_PLAN.bite)
  const farther = N.leaves.turnsDegrees.map((turn) => {
    const to = add(door, scale(forward(level.opening.outward + (turn * Math.PI) / 180), N.leaves.metres))
    return moveCircle(levelColliders(level), bite, sub(to, bite), level.geometry.agentRadius).position
  })
  const past = farther.find((p) => distance(p, door) >= N.leaves.metres - 1) ?? farther.reduce((a, p) => (distance(p, door) > distance(a, door) ? p : a), bite)
  // On ground it can walk home from: on sprawling it was put down in a pocket between the post's wall and a bank, and stood in it all night.
  const at = level.heights === undefined ? past : bigByNet(level) ? putDown(level, past, door) : (openNear(level, past, N.leaves.metres, home.at) ?? past)
  return { ...home, phase: 'called', at, goal: level.heights === undefined ? home.at : bigByNet(level) ? goesFrom(level, at, door) : leavesFor(level), facing: yawTo(door, at), hunt: { leg: 'leaves', sensors: 0, crossed: 0, since: tick } }
}

/** Where it goes from the door by the net: where it would by the line, or off the side you are likely making for, or anywhere well off, the first its way to which keeps off the door. */
function goesFrom(level: BreachLevel & { readonly way: WayLevel }, at: Vec2, door: Vec2): Vec2 {
  const keeps = (to: Vec2 | null): boolean => to !== null && bigPasses(level, at, to, door) >= distance(at, door) - 8
  const first = bigComesTo(level, leavesFor(level))
  if (keeps(first)) return first!
  const aside = offTo(level, at, door, N.about.metres, nearerRing(level, door))
  return (keeps(aside) ? aside : offTo(level, at, door, N.about.metres)) ?? aside ?? first ?? at
}

/** The way out for a body its size, whole: as it is by the end of the opening, so a night opened from its save goes on as it would have (where it asked in the first seconds after, it went another way). */
export function wayOutWhole(level: BreachLevel): void {
  if (!huntsTheNight(level) || !bigByNet(level)) return
  const out = wayOut(level)
  warmWay(level, { x: out.x, z: out.z, y: groundAt(level, out) }, Infinity, BIG_BODY)
}

/** R335: the place nearest `past`, off the door, that it can walk out of to the town's gate and so to anywhere: on exposed it was put down in a pocket and never left it. */
export function putDown(level: BreachLevel, past: Vec2, door: Vec2): Vec2 {
  // Worked out while the opening plays (warmHome); what is left of it here.
  wayOutWhole(level)
  for (let r = 0; r <= 120; r += 6) {
    const round = r === 0 ? 1 : 16
    let best: Vec2 | null = null
    for (let k = 0; k < round; k++) {
      const p = { x: past.x + exact.cos((2 * Math.PI * k) / round) * r, z: past.z + exact.sin((2 * Math.PI * k) / round) * r }
      const at = distance(p, door) < N.leaves.metres - 6 ? null : bigComesTo(level, p)
      if (at !== null && (best === null || distance(at, door) < distance(best, door))) best = at
    }
    if (best !== null) return best
  }
  return past
}

/**
 * A sensor done (`done` of the night's): the big one calls from where it is, and is about again to be sent on its next
 * errand (`stepBigOne`). Charging, stunned or resting it hears nothing, and a lever that is no sensor calls nothing.
 */
export function bigOneStirs(level: BreachLevel, b: BreachState, done: number): { readonly headline: HeadlineState; readonly events: readonly BreachEvent[] } {
  const h = b.headline
  const none = { headline: h, events: [] }
  if (!huntsTheNight(level) || h.phase === 'striking' || h.phase === 'contain' || done <= (h.hunt?.sensors ?? 0)) return none
  const rests = h.until ?? h.hunt?.until
  if (h.phase === 'away' && rests !== undefined && b.tick < rests) return none
  // R371: where it is still to be shown to him it is so after the siren too, on his way back to the gate. (Till 2026-12-28 the siren had it forget that.)
  return { headline: errand(h, b, 'about', h.at, { sensors: done, crossed: h.hunt?.crossed ?? 0, ...(h.hunt?.shows === true ? { shows: true as const } : {}), heard: b.player.at }), events: [{ kind: 'bigOneCalls', from: h.at }] }
}

/** The big one set on an errand to `goal` from this tick: what it was at before it is dropped but its sensors and what `more` keeps. */
function errand(h: HeadlineState, b: BreachState, leg: HuntLeg, goal: Vec2, more: Partial<BigHunt> & Pick<BigHunt, 'sensors' | 'crossed'>): HeadlineState {
  const { until: _u, hits: _h, turnedAt: _limp, framed: _f, toldAt: _t, toldSeen: _s, stunned: _up, ...rest } = h
  const setsOut = b.tick + (leg === 'crosses' ? 0 : ticks(FINDS))
  const seconds = (distance(h.at, goal) * DETOUR * 1.5) / errandPace(leg) + 8
  return { ...rest, phase: 'called', goal, unseenFor: 0, hunt: { leg, since: b.tick, sets: tickOf(setsOut), by: tickOf(setsOut + ticks(seconds)), ...more } }
}

/**
 * R389: he waits at its own pen. It comes to stand at `to`, across its ground from him, and looks at him there. From far off it is set down beyond that place, out of his sight and hearing, as when it is to be shown to him
 * (bigShown.ts `placeAhead`): walking it came when he had long gone. Null: it is after him, down, or has other business.
 */
export function homeward(level: BreachLevel, b: BreachState, to: Vec2): HeadlineState | null {
  const h = b.headline, hunt = h.hunt
  if (h.phase !== 'called' || hunt === undefined || h.stunned === true || (hunt.leg !== 'about' && hunt.leg !== 'leaves' && hunt.leg !== 'waits')) return null
  const you = b.player.at, on = scale(sub(to, you), 1 / Math.max(1e-6, distance(to, you))), { way: _w, feet: _f, ...free } = h
  if (distance(h.at, to) <= N.home.walks) return errand(h, b, 'home', to, kept(hunt))
  if (distance(h.at, you) < N.home.unseen) return null
  for (const far of N.home.from) for (const turn of [0, 0.35, -0.35, 0.7, -0.7]) {
    const c = exact.cos(turn), s = exact.sin(turn), at = bigComesTo(level, add(to, { x: (on.x * c - on.z * s) * far, z: (on.x * s + on.z * c) * far }))
    if (at !== null && distance(at, you) >= N.home.unseen) return errand({ ...free, at: { x: at.x, z: at.z }, facing: yawTo(at, you) }, b, 'home', to, kept(hunt))
  }
  return null
}

/** Its pace on an errand with `left` metres of it to go, metres a second. */
export const errandPace = (leg: HuntLeg, left = 0): number => (leg === 'comes' && left > N.hunts.farMetres ? N.pace.cuts : leg === 'leaves' ? N.pace.leaves : leg === 'waits' ? N.pace.waits : leg === 'crosses' ? N.pace.crosses : leg === 'cuts' ? N.pace.cuts : leg === 'comes' || leg === 'looks' ? N.pace.comes : N.pace.about)

/** On a night with heights it goes off from the door round what stands between, by a field built while the opening plays. */
export function warmHome(level: BreachLevel): void {
  if (!huntsTheNight(level) || level.heights === undefined) return
  warmField(level, leavesFor(level), 1, undefined, JOB.warmUnitsPerTick)
  if (!bigByNet(level)) return
  const out = wayOut(level)
  warmWay(level, { x: out.x, z: out.z, y: groundAt(level, out) }, N.last.warms, BIG_BODY)
}

const leaving = new WeakMap<BreachLevel, Vec2>()
/**
 * Where it goes from the door on a night with heights: away from the side you are likely making for. Home, on compact, lay that way: no longer held up at a
 * corner (step.ts wayRound), it walked beside every player from his first step and bit him at half a minute.
 */
function leavesFor(level: BreachLevel & { readonly way: WayLevel }): Vec2 {
  let to = leaving.get(level)
  if (to === undefined) {
    const { door } = level.opening
    const home = startHeadline(level).at
    const from = level.houses !== undefined ? (openNear(level, door, N.leaves.beyondMetres, home) ?? home) : (openNear(level, openingPoint(level, OPENING_PLAN.bite), N.leaves.metres, home) ?? home)
    const ring = nearerRing(level, door)
    const bearing = (p: Vec2): number => exact.atan2(p.z - door.z, p.x - door.x)
    let best: { readonly at: Vec2; readonly score: number } | null = null
    for (const metres of [N.about.metres, 90, 60]) {
      for (let k = 0; k < 24; k++) {
        const a = (2 * Math.PI * k) / 24
        const spot = openNear(level, { x: door.x + exact.cos(a) * metres, z: door.z + exact.sin(a) * metres }, metres / 8, home)
        if (spot === null || passesWithin(from, spot, door) < distance(from, door) - 8) continue
        const off = Math.abs(exact.atan2(exact.sin(bearing(spot) - bearing(ring)), exact.cos(bearing(spot) - bearing(ring))))
        // Well off his way first, and the farther the better.
        const score = Math.min(off, 1.9) * 100 + metres / 4
        if (best === null || score > best.score) best = { at: spot, score }
      }
    }
    leaving.set(level, (to = best?.at ?? home))
  }
  return to
}

/** What an errand keeps of the last. */
const kept = (hunt: BigHunt): Pick<BigHunt, 'sensors' | 'crossed' | 'passes' | 'heard' | 'shows' | 'above'> => ({ sensors: hunt.sensors, crossed: hunt.crossed, ...(hunt.above === undefined ? {} : { above: hunt.above }), ...(hunt.shows === true ? { shows: true as const } : {}), ...(hunt.passes === undefined ? {} : { passes: hunt.passes }), ...(hunt.heard === undefined ? {} : { heard: hunt.heard }) })

/** One tick of its errands, after the animals and the jobs have stepped. Any other night's state is as given. */
export function stepBigOne(level: BreachLevel, given: BreachState, events: BreachEvent[]): BreachState {
  if (!huntsTheNight(level) || given.opening !== null || given.phase !== 'crossing') return given
  const b = hearsYou(level, given, events)
  const h = b.headline
  warmWays(level, b)
  if (h.phase === 'striking' || h.phase === 'contain') return b
  const dines = toDinner(level, b, h)
  if (dines !== null) return { ...b, headline: dines }
  const over = toTheGrate(level, b, h, events)
  if (over !== null) return { ...b, headline: over }
  const done = socketsDone(level, b.relaysOn)
  if (h.phase === 'away') {
    // Turned, fed or stunned, the errand is over; a night begun again at the door sets it about afresh.
    if (h.hunt === undefined) return h.until !== undefined ? b : { ...b, headline: errand(h, b, 'about', h.at, { sensors: done, crossed: done }) }
    if (h.hunt.leg === 'gone') {
      // R339: the road to the town is long, and it comes back to it, once, while most of the way to the gate is still before him.
      // But not after it has had its teeth in him.
      const bit = b.hits.some((x) => x.takenBy === 'player' && x.by === 'headline' && (x.tick as number) >= 0)
      const back = level.road !== undefined && !bit && h.hunt.passes === undefined && b.tick - (h.hunt.since as number) >= ticks(ROAD_LIFE.big.backSeconds) && distance(b.player.at, level.way.town.gate.at) >= ROAD_LIFE.big.whileMetres
      return back ? { ...b, headline: errand({ ...h, phase: 'called' }, b, 'about', h.at, { sensors: done, crossed: done, passes: 1 }) } : b
    }
    // It goes off at once, turned or having bitten, and hears no sensor while it would have rested; it stood where it was a
    // minute, a tyrannosaur over a player it had just bitten (seen on the real screen, compact). Stunned, it lies its time.
    const { until, ...off } = h
    const rests = until === undefined || h.stunned === true ? h : off
    // R335: and well off, by ground it can walk; its pen may be a hole it has no way into.
    const away = bigByNet(level) ? offTo(level, h.at, b.player.at, N.about.closerMetres) : null
    return { ...b, headline: { ...rests, ...(away === null ? {} : { goal: away }), hunt: { leg: 'gone', since: b.tick, ...kept(h.hunt), ...(until === undefined ? {} : { until }) } } }
  }
  if (h.hunt === undefined) return b
  const next = nextErrand(level, b, h, h.hunt, events)
  if (next !== h && h.goal !== undefined && next.goal !== undefined && distance(h.goal, next.goal) > 0) dropField(level, h.goal, 1)
  return next === h ? b : { ...b, headline: next }
}

const dining = new WeakMap<BreachLevel, { readonly stands: Vec2; readonly trap: Vec2 } | null>()
/** R435: where she stands at her dinner, her head over the trap it comes up by, and that; null: there is no ground for her by it. */
export function dinesAt(level: BreachLevel): { readonly stands: Vec2; readonly trap: Vec2 } | null {
  const had = dining.get(level), its = had === undefined ? dinnerHatch(level) : null
  if (had !== undefined) return had
  let best: { readonly stands: Vec2; readonly off: number } | null = null
  if (its !== null) {
    const trap = liftAt(its.h).at, { stands } = DINNER.her
    for (let k = 0; k < 24; k++) {
      const a = (k * Math.PI) / 12, want = add(trap, { x: exact.sin(a) * stands, z: exact.cos(a) * stands }), at = bigComesTo(level, want)
      if (at === null) continue
      const off = Math.abs(distance(at, trap) - stands)
      if (off < 3.5 && (best === null || off < best.off - 0.05)) best = { stands: { x: at.x, z: at.z }, off }
    }
    // Not worked out yet how she gets about (bigWay.ts): asked again.
    if (best === null) return null
    dining.set(level, { stands: best.stands, trap })
    return { stands: best.stands, trap }
  }
  dining.set(level, null)
  return null
}

/** R435: her dinner is up in her pen and she has the smell of it: whatever she was about, she goes there; from far off she is set down nearer, out of his sight and hearing, as `homeward` has it. Null: nothing of the kind, or she is at it. */
function toDinner(level: BreachLevel, b: BreachState, h: HeadlineState): HeadlineState | null {
  const d = b.rooms?.dinner, W = DINNER.her
  if (d?.sent === undefined || d.eaten !== undefined || h.hunt === undefined || h.hunt.leg === 'dines' || h.stunned === true || b.tick < d.sent + ticks(DINNER.lift.rises + W.smells) || b.tick % THINKS !== 0) return null
  if (h.phase === 'away' && ((h.until !== undefined && b.tick < h.until) || (h.hunt.until !== undefined && h.hunt.leg === 'gone' && b.tick < h.hunt.until))) return null
  const place = dinesAt(level)
  if (place === null) return null
  const to = place.stands, you = b.player.at, { way: _w, until: _u, turnedAt: _t, ...free } = h, on = errand({ ...free, phase: 'called' }, b, 'dines', to, kept(h.hunt))
  if (distance(h.at, to) <= W.walks) return on
  // He is under the ground and sees nothing of it, or is far enough from there.
  if (!underGround(level, b.player) && distance(h.at, you) < W.unseen) return on
  const from = exact.atan2(h.at.x - to.x, h.at.z - to.z)
  for (const far of W.from) for (const turn of [0, 0.4, -0.4, 0.9, -0.9, 1.5, -1.5, 2.3, -2.3, Math.PI]) {
    const at = bigComesTo(level, add(to, { x: exact.sin(from + turn) * far, z: exact.cos(from + turn) * far }))
    if (at === null || (!underGround(level, b.player) && distance(at, you) < W.unseen)) continue
    const { feet: _f, ...off } = free
    return errand({ ...off, phase: 'called', at: { x: at.x, z: at.z }, facing: yawTo(at, to) }, b, 'dines', to, kept(h.hunt))
  }
  return on
}

/** On these errands it turns aside for what it hears under an iron grate: it is after him, or about nothing. */
const TURNS_ASIDE: readonly HuntLeg[] = ['about', 'waits', 'looks', 'stands', 'comes', 'cuts']
/** It has heard him by an iron grate over his tunnel, one that it gets to: it goes and stands over him. Null: it has not, or it stood on one lately. */
function toTheGrate(level: BreachLevel, b: BreachState, h: HeadlineState, events: readonly BreachEvent[]): HeadlineState | null {
  if (level.land?.below === undefined || h.phase !== 'called' || h.hunt === undefined || !TURNS_ASIDE.includes(h.hunt.leg) || h.hunt.over !== undefined || h.stunned === true || hadEnough(h.hunt.above, b.tick, AT_GRATE.large.again)) return null
  const steps = events.flatMap((e): readonly { readonly kind: 'step' | 'run'; readonly at: Vec2; readonly metres: number }[] => (e.kind === 'footstep' && e.stance !== 'crouch' ? [{ kind: e.stance === 'sprint' ? 'run' : 'step', at: b.player.at, metres: 0 }] : [])), at = steps.length === 0 ? null : atGrate(level, b.player, steps)
  if (!bigHearsUnder(at, h)) return null
  const { grate } = at!, stands = bigStands(level, grate.at, 1)
  // One in a sunk pen it does not get to. It has thought of it, and does not again at his next step.
  if (stands === null || !bigGets(level, h.at, grate.at)) return { ...h, hunt: { ...h.hunt, above: { cell: grate.cell, since: b.tick, left: b.tick } } }
  return errand(h, b, 'grate', { x: stands.x, z: stands.z }, { ...kept(h.hunt), above: { cell: grate.cell, since: b.tick } })
}

/** Your step taken upright, or your shot, is heard where you are; a crouch is quiet (`footstep`, src/core/acts/breach.ts). */
function hearsYou(level: BreachLevel, b: BreachState, events: readonly BreachEvent[]): BreachState {
  const h = b.headline
  if (h.phase !== 'called' || h.hunt === undefined) return b
  const gap = distance(h.at, b.player.at)
  if (bigByNet(level)) {
    const L = N.last
    if (underGround(level, b.player) || !events.some((e) => (e.kind === 'footstep' && e.stance !== 'crouch' && gap <= (e.stance === 'sprint' ? L.runMetres : L.walkMetres)) || ((e.kind === 'shot' || e.kind === 'cameUp' || e.kind === 'gateOpens') && gap <= L.shotMetres))) return b
    return { ...b, headline: { ...h, hunt: { ...h.hunt, heard: b.player.at } } }
  }
  if (gap > N.hunts.hearsMetres || !events.some((e) => e.kind === 'footstep' || e.kind === 'shot')) return b
  return { ...b, headline: { ...h, hunt: { ...h.hunt, heard: b.player.at } } }
}

function nextErrand(level: BreachLevel & { readonly way: WayLevel }, b: BreachState, h: HeadlineState, hunt: BigHunt, events: BreachEvent[]): HeadlineState {
  const tick = b.tick as number
  const you = b.player.at
  // R435: on her way to her dinner, or at it, she has nothing else in her head; the last walk (R335) begins when she has done.
  if (hunt.leg === 'dines') {
    // Where she stands is her errand's own goal: in a night just opened from its save it is not worked out yet how she gets about, and she went off from it (seen on the page).
    const its = dinnerHatch(level), d = b.rooms?.dinner, stands = h.goal ?? h.at
    if (its === null || d === undefined || d.eaten !== undefined) return errand(h, b, 'about', h.at, kept(hunt))
    const facing = yawTo(h.at, liftAt(its.h).at)
    if (hunt.until !== undefined) return h.facing === facing ? h : { ...h, facing }
    if (distance(h.at, stands) <= ARRIVED) return { ...h, facing, hunt: { ...hunt, until: tickOf(tick + ticks(DINNER.her.eats - (d.ate ?? 0))) } }
    // She has no way there after all.
    return hunt.by !== undefined && tick >= (hunt.by as number) + ticks(20) ? { ...h, at: stands, facing } : h
  }
  if (hunt.leg === 'grate') {
    const L = AT_GRATE.large, g = hunt.above === undefined ? undefined : grateOf(level, hunt.above), leaves = (): HeadlineState => errand(h, b, 'about', h.at, { ...kept(hunt), ...(hunt.above === undefined ? {} : { above: { ...hunt.above, left: b.tick } }) })
    if (g === undefined || (hunt.until === undefined && tick - (hunt.since as number) > ticks(L.way * 2)) || (hunt.until !== undefined && tick >= hunt.until)) return leaves()
    // As near as its body gets to the middle of it: it is as long as three of them.
    if (hunt.until === undefined) return distance(h.at, h.goal ?? g.at) <= nearIt(b.rooms, g, ARRIVED * 1.5) ? { ...h, hunt: { ...hunt, since: b.tick, until: tickOf(tick + ticks(L.stands)) } } : h
    const at = atGrate(level, b.player, undefined), sees = seesUnder(level, { at: h.at, ...(h.feet === undefined ? {} : { feet: h.feet }), kind: level.bigOne!.species }, b.player, at), growls = bigGrowls(hunt.above!, sees, b.tick)
    if (growls) events.push({ kind: 'growlsDown', by: 'headline', at: h.at })
    return sees ? { ...h, facing: yawTo(h.at, you), hunt: { ...hunt, until: tickOf(Math.min((hunt.since as number) + ticks(L.most), Math.max(hunt.until as number, tick + ticks(L.sees)))), above: { ...hunt.above!, ...(growls ? { growls: b.tick } : {}) } } } : h
  }
  // On the last road (R339) every siren has sounded; in an area whose gate leads to a road it is about till he is gone.
  const last = level.road !== undefined || (level.onward !== true && socketsDone(level, b.relaysOn) >= socketsOf(level))
  const there = h.goal === undefined || distance(h.at, h.goal) <= ARRIVED || (hunt.by !== undefined && tick >= hunt.by)
  // R335: from when you are down in the last of the rooms, or it has crossed your way to it, so that it is there before you: a train (R326) does not keep it from that.
  if (bigByNet(level) && level.onward !== true && (last || (jobsLeft(level, b.relaysOn).length === 1 && (underGround(level, b.player) || hunt.leg === 'cuts' || hunt.leg === 'stands' || ((hunt.leg === 'about' || hunt.leg === 'train') && hunt.crossed >= hunt.sensors))))) {
    const walks = theLastWalk(level, b, h, hunt, events, last)
    // No place ahead of him yet: about as before. It stood where it was, 36 m from the hut he hid in, for the rest of the night (exposed seed 4, 2026-12-24).
    if (walks !== h || last || hunt.leg !== 'about') return walks
  }
  const stands = (leg: HuntLeg, seconds: number, facing: number): HeadlineState => ({ ...h, facing, hunt: { ...kept(hunt), leg, since: b.tick, until: tickOf(tick + ticks(seconds)), ...(hunt.you === undefined ? {} : { you: hunt.you }) } })
  // R326: the train it came to its fence for by day is out: it goes there again, and roars at it as it goes by.
  const train = !last && PASSING.includes(hunt.leg) ? bigAnswers(level, rumblesOf(level, b), h.at, errandPace('train')) : null
  if (train !== null && hunt.leg !== 'train' && distance(train.at, you) > N.about.clearMetres) return errand(h, b, 'train', train.at, kept(hunt))
  switch (hunt.leg) {
    case 'train': {
      if (train === null) return errand(h, b, 'about', h.at, kept(hunt))
      const facing = there ? yawTo(h.at, train.train) : h.facing
      if (hunt.until === undefined && distance(h.at, train.train) <= ALONGSIDE.roars) {
        events.push({ kind: 'bigOneCalls', from: h.at })
        return { ...h, facing, hunt: { ...hunt, until: b.tick } }
      }
      return facing === h.facing ? h : { ...h, facing }
    }
    case 'home':
      if (hunt.until !== undefined) return tick < (hunt.until as number) ? { ...h, facing: yawTo(h.at, you) } : errand(h, b, 'about', h.at, kept(hunt))
      if (distance(h.at, you) < N.home.nearest) return errand(h, b, 'about', h.at, kept(hunt))
      return there ? stands('home', N.home.stands, yawTo(h.at, you)) : h
    case 'leaves':
      return there || distance(h.at, you) >= N.about.closerMetres ? errand(h, b, 'about', h.at, kept(hunt)) : h
    case 'about': {
      if (last) return comesForYou(level, b, h, hunt)
      // R371: it is to be seen once in an area he came to by road. It stands before him somewhere on his way; from there, or from wherever else it can be, breach/felt.ts has it cross.
      const before = hunt.shows === true && !underGround(level, b.player) && b.player.up === undefined ? placeAhead(level, b, h.at) : null
      if (before !== null) {
        const { way: _w, feet: _f, ...on } = h
        return { ...on, at: before, goal: before, facing: yawTo(before, you), hunt: { ...kept(hunt), leg: 'waits', since: b.tick, until: tickOf(tick + ticks(FELT.shown.waits.seconds)) } }
      }
      if (tick % THINKS !== 0) return h
      // R371: on his way and he has come upon it.
      const off = level.byRoad === true && distance(h.at, you) < N.about.clearMetres ? stepsOff(level, h.at, you) : null
      if (off !== null) return walksTo(h, b, hunt, off)
      // Not from beside you: well off first. Planned from 24 m, its way ran by the refuge you were in; it turned aside, planned
      // again, and paced before the door for 37 minutes (the skilled scripted player, sprawling seed 3).
      const crossing = hunt.sensors >= N.crosses.fromSensor && hunt.crossed < hunt.sensors && distance(h.at, you) >= N.about.tooNear
      if (crossing && (hunt.retry === undefined || tick >= hunt.retry)) {
        const over = crossingAhead(level, b, h)
        if (over !== null) return errand(h, b, 'waits', over.from, { ...kept(hunt), over: { at: over.at, to: over.to } })
        return { ...h, hunt: { ...hunt, retry: tickOf(tick + ticks(N.crosses.againSeconds)) } }
      }
      // On its way and you have come to stand in it: another way. It never walks up to you while it is only about.
      const atYou = !there && distance(h.at, you) < N.about.clearMetres && passesWithin(h.at, h.goal!, you) < distance(h.at, you) - 3
      if (!there && !atYou && tick - (hunt.since as number) <= ticks(8)) return h
      // Another way as it walks is no new errand: it does not stand to find it. Thinking anew five times a second and setting out 1.2 s after each, it stood ten metres off his way to the gate for as long as he was within
      // 45 m and the line to where it would go ran by him (the landing of island 204, half an hour; 2026-12-30).
      const about = (spot: Vec2 | null): HeadlineState => (spot === null ? { ...h, goal: h.at, hunt: { ...hunt, since: b.tick } } : errand(h, b, 'about', spot, { ...kept(hunt), ...(hunt.retry === undefined ? {} : { retry: hunt.retry }), ...(atYou && hunt.sets !== undefined ? { sets: hunt.sets } : {}) }))
      const lurk = lurkingPlace(level, b)
      if (lurk !== null && passesWithin(h.at, lurk, you) >= Math.min(N.about.clearMetres, distance(h.at, you) - 1)) return distance(h.at, lurk) <= ARRIVED * 2 || (h.goal !== undefined && distance(h.goal, lurk) === 0 && !there) ? h : about(lurk)
      const gap = distance(h.at, you)
      const metres = hunt.shows === true ? FELT.shown.about : hunt.sensors > 0 ? N.about.closerMetres : N.about.metres
      if (!atYou && gap >= (hunt.shows === true ? FELT.shown.unheard : N.about.tooNear) && gap <= metres + N.about.behind) return h
      const shun = hunt.sensors > 0 ? null : nearerRing(level, you)
      return about(bigByNet(level) ? offTo(level, h.at, you, metres, shun) : roomFor(level, h.at, you, metres, shun))
    }
    case 'waits': {
      if (last) return comesForYou(level, b, h, hunt)
      if (hunt.over === undefined) {
        // R371: before him, to be shown; or on its way to stand somewhere else.
        // Off from him, it goes on though he is near: it stood by him, thinking again and again (seed 23, he walked up to it as it went).
        if (hunt.until === undefined) return !there && !inItsWay(h, you, Math.min(FELT.shown.turnsAside, distance(h.at, you) - 1)) ? h : hunt.shows !== true ? errand(h, b, 'about', h.at, kept(hunt)) : stands('waits', FELT.shown.waits.seconds, yawTo(h.at, you))
        // He has come upon it, or goes another way than it stands by.
        if (distance(h.at, you) < FELT.shown.passes || tick >= (hunt.until as number) || (tick % THINKS === 0 && !comesToIt(level, b, h.at))) return errand(h, b, 'about', h.at, kept(hunt))
        const aside = !underGround(level, b.player) && distance(h.at, you) < FELT.shown.unheard ? stepsAside(level, b, h.at) : null
        return aside === null ? h : walksTo(h, b, hunt, aside)
      }
      const over = hunt.over
      const gap = distance(you, over.at)
      const again = (): HeadlineState => errand(h, b, 'about', h.at, { ...kept(hunt), retry: tickOf(tick + ticks(N.crosses.againSeconds)) })
      if (inItsWay(h, you) || gap < N.crosses.nearest) return again()
      if (!there) return h
      if (h.goal !== undefined && distance(h.at, h.goal) > ARRIVED) return again()
      if (gap <= N.crosses.atMetres && openBetween(level, you, over.at, 3)) {
        return errand(h, b, 'crosses', over.to, { ...kept(hunt), crossed: hunt.sensors, over })
      }
      const since = hunt.until === undefined ? null : (hunt.until as number)
      if (since === null) return { ...stands('waits', N.crosses.waitSeconds, yawTo(h.at, over.at)), hunt: { ...stands('waits', N.crosses.waitSeconds, 0).hunt!, over } }
      return tick >= since || gap > N.crosses.ahead[1]! ? again() : h
    }
    case 'crosses':
      if (level.byRoad === true) {
        if (there) return errand(h, b, 'about', h.at, kept(hunt))
        if (!inItsWay(h, you, FELT.shown.turnsAside)) return h
        // He had hardly seen it: another time.
        return errand(h, b, 'about', h.at, { ...kept(hunt), ...(tick - (hunt.since as number) < ticks(FELT.shown.again) ? { shows: true as const } : {}) })
      }
      return last ? comesForYou(level, b, h, hunt) : there || inItsWay(h, you) ? errand(h, b, 'about', h.at, kept(hunt)) : h
    case 'cuts':
      return there ? stands('stands', N.hunts.standSeconds, yawTo(h.at, hunt.you ?? you)) : h
    case 'stands':
      return tick < (hunt.until as number) ? h : errand(h, b, 'comes', hunt.you ?? you, { ...kept(hunt), you: hunt.you ?? you })
    case 'comes':
      return there ? stands('looks', N.hunts.lookSeconds, h.facing) : h
    case 'looks': {
      if (tick < (hunt.until as number)) return { ...h, facing: h.facing + looksRound(tick - (hunt.since as number)) }
      if (!last) return errand(h, b, 'about', h.at, kept(hunt))
      const passes = (hunt.passes ?? 0) + 1
      if (passes < N.hunts.passes) return comesForYou(level, b, h, { ...hunt, passes })
      events.push({ kind: 'bigOneLeaves', from: h.at, home: startHeadline(level).at })
      const { goal: _g, ...rest } = h
      return { ...rest, phase: 'away', hunt: { ...kept(hunt), leg: 'gone', since: b.tick, passes } }
    }
    case 'gone':
      return h
  }
}

/** Passing by, you stand where it is about to walk (`crosses.turnsAside`): it goes another way, so only one who walks up to it is seen. */
const inItsWay = (h: HeadlineState, you: Vec2, within: number = N.crosses.turnsAside): boolean =>
  h.goal !== undefined && distance(h.at, you) < N.about.clearMetres && distance(h.at, h.goal) > ARRIVED && passesWithin(h.at, h.goal, you) < within

/** R371: in an area he came to by road, straight to a place near by, at once (bigShown.ts `stridesOn`). */
function walksTo(h: HeadlineState, b: BreachState, hunt: BigHunt, to: Vec2): HeadlineState {
  const next = errand(h, b, 'waits', to, kept(hunt))
  return { ...next, hunt: { ...next.hunt!, sets: b.tick } }
}

/** R371: it sets out over a line on which he sees it (bigShown.ts), once. */
export function crossesOver(b: BreachState, h: HeadlineState, hunt: BigHunt, { at, to }: Shown): HeadlineState {
  const { shows: _s, ...goes } = kept(hunt), { way: _w, ...on } = h
  const next = errand(on, b, 'crosses', to, { ...goes, over: { at, to } }), later = (t: Tick): Tick => tickOf((t as number) + ticks(FELT.shown.lead))
  return { ...next, hunt: { ...next.hunt!, sets: later(next.hunt!.sets!), by: later(next.hunt!.by!) } }
}

/** R371: he has turned away, or had it hardly before him: it is about again, and to be shown another time. */
export const holdsBack = (b: BreachState, h: HeadlineState, hunt: BigHunt): HeadlineState => errand(h, b, 'about', h.at, { ...kept(hunt), shows: true })

/** It turns its head's way slowly to one side and back past the other as it looks round, radians this tick. */
const looksRound = (tick: number, seconds: number = N.hunts.lookSeconds): number => (0.9 * exact.cos((2 * Math.PI * tick) / ticks(seconds)) * 2 * Math.PI) / ticks(seconds)

/**
 * After the last sensor: to stand on the way to the gate from where it last heard you, at the first place `hunts.ahead`
 * metres down it that it can be at before you are near it, by no way that passes you; or, with none, to near there from where it is.
 */
function comesForYou(level: BreachLevel & { readonly way: WayLevel }, b: BreachState, h: HeadlineState, hunt: BigHunt): HeadlineState {
  const you = hunt.heard ?? b.player.at
  const out = wayOut(level)
  const way = wayPoints(level, fieldTo(level, out, 1), you)
  const length = way.length === 0 ? 0 : way[way.length - 1]!.metres
  const at = (metres: number): Vec2 => (way.find((w) => w.metres >= metres) ?? way[way.length - 1] ?? { at: you }).at
  const near = at(Math.min(N.hunts.shortMetres, length))
  for (let s = N.hunts.ahead[0]!; s <= Math.min(N.hunts.ahead[1]!, length - N.hunts.gateMetres); s += 10) {
    const stand = at(s)
    const itsSeconds = (distance(h.at, stand) * DETOUR) / errandPace('cuts') + FINDS
    const yours = Math.max(0, s - HEARD_AHEAD) / PLAYER.walk + 4
    if (itsSeconds > yours || passesWithin(h.at, stand, you) < Math.min(HEARD_AHEAD, distance(h.at, you) - 1)) continue
    if (distance(stand, level.way.town.gate.at) < N.hunts.gateMetres) continue
    return errand(h, b, 'cuts', stand, { ...kept(hunt), heard: you, you: near })
  }
  return errand(h, b, 'comes', near, { ...kept(hunt), heard: you, you: near })
}

/** After the last sensor on the one night (R335, `BIG_ONE_NIGHT.last`): it stands down your way out, comes up it to meet you, looks, and goes back to stand ahead of you. */
function theLastWalk(level: BreachLevel & { readonly way: WayLevel }, b: BreachState, h: HeadlineState, hunt: BigHunt, events: BreachEvent[], last: boolean): HeadlineState {
  const L = N.last
  const tick = b.tick as number
  const out = wayOut(level)
  const under = underGround(level, b.player)
  const you = b.player.at
  const keeps = { ...kept(hunt), ...(hunt.up === undefined ? {} : { up: hunt.up }) }
  const there = h.goal === undefined || distance(h.at, h.goal) <= ARRIVED || (hunt.by !== undefined && tick >= hunt.by)
  const goes = (leg: 'cuts' | 'comes', to: Vec2, more: Partial<BigHunt> = {}): HeadlineState => errand(h, b, leg, to, { ...keeps, ...more })
  const stands = (leg: 'stands' | 'looks', seconds: number, facing: number, more: Partial<BigHunt> = {}): HeadlineState =>
    ({ ...h, facing, hunt: { ...keeps, leg, since: b.tick, until: tickOf(tick + ticks(seconds)), ...(hunt.you === undefined ? {} : { you: hunt.you }), ...more } })
  /** Your way out from `p`, where it is worked out that far. */
  const way = (p: Vec2): ReturnType<typeof wayDown> => wayOutFrom(level, p, out)
  /** Where it stands ahead of `p` on it: the farthest it can be at with room before the gate, by no way that takes it past you. */
  const ahead = (p: Vec2, clear: boolean): Vec2 | null => {
    const down = way(p)
    if (down === null) return null
    const long = down[down.length - 1]!.metres
    // R339: on the long road to the town the next place it stands is by the gate, and it waits there.
    const most = level.road !== undefined ? long - ROAD_LIFE.big.gateMetres : Math.min(L.ahead[1]!, long - L.gateMetres)
    for (const w of [...down].reverse()) {
      if (w.metres > most || w.metres < Math.min(L.ahead[0]!, most) - 1) continue
      const at = bigComesTo(level, w.at)
      if (at !== null && distance(at, level.way.town.gate.at) >= L.gateMetres && (!clear || passesWithin(h.at, at, you) >= Math.min(L.clearMetres, distance(h.at, you) - 1))) return at
    }
    return null
  }
  // As the siren dies: to the way out of the hatch nearest the gate that he may come up by, before he does.
  if (hunt.up === undefined && (under || !last)) {
    if (hunt.leg !== 'cuts' && hunt.leg !== 'stands') {
      if (tick % THINKS !== 0) return h
      const from = comesUpAt(level, b, out)
      const at = from === null ? null : ahead(from, false)
      return at === null ? h : goes('cuts', at, { you: from! })
    }
    return hunt.leg === 'cuts' && there ? stands('stands', 600, yawTo(h.at, hunt.you ?? out)) : h
  }
  // You are up: it has heard the lid, and says so.
  if (hunt.up === undefined) {
    events.push({ kind: 'bigOneCalls', from: h.at })
    return { ...h, facing: yawTo(h.at, you), hunt: { ...kept(hunt), leg: 'stands', since: b.tick, until: tickOf(tick + ticks(L.standSeconds)), up: b.tick, heard: you, you } }
  }
  /** Up your way to meet you: a leg of it, or as far as is short of you. */
  const comes = (): HeadlineState => {
    const to = hunt.heard ?? you
    const down = way(to)
    // Where you came up may be a pen it has no way into: to where your way out leaves it.
    const near = down === null ? null : (down.filter((w) => w.metres >= L.shortMetres).map((w) => bigComesTo(level, w.at)).find((p) => p !== null) ?? null)
    if (near === null) return stands('stands', L.standSeconds, yawTo(h.at, to))
    const its = way(h.at)
    // Between you and the gate it comes back along your own way; otherwise straight for the place.
    const along = down !== null && its !== null ? down.filter((w) => w.metres >= L.shortMetres && distance(w.at, h.at) <= L.legMetres + 3 && w.metres < down[down.length - 1]!.metres - its[its.length - 1]!.metres) : []
    const leg = along.map((w) => bigComesTo(level, w.at)).find((p) => p !== null) ?? near
    return goes('comes', leg, { you: near })
  }
  /** A place on your way out, or on the way behind you, a leg and more from where it is, and not beside you: the farthest within a stand's reach. */
  const elsewhere = (): Vec2 | null => {
    const down = way(you) ?? []
    const spots = down.filter((w, i) => i % 2 === 0 && distance(w.at, h.at) >= L.legMetres && distance(w.at, h.at) <= L.ahead[1]! && distance(w.at, you) >= L.shortMetres && distance(w.at, level.way.town.gate.at) >= L.gateMetres)
    return spots.sort((x, y) => distance(y.at, h.at) - distance(x.at, h.at)).map((w) => bigComesTo(level, w.at)).find((p) => p !== null) ?? offTo(level, h.at, you, 40)
  }
  switch (hunt.leg) {
    case 'cuts':
      return there ? stands('stands', L.standSeconds, yawTo(h.at, hunt.you ?? you)) : h
    case 'stands':
      return tick < (hunt.until as number) || (level.road !== undefined && distance(h.at, you) > ROAD_LIFE.big.comesFrom) ? h : comes()
    case 'comes': {
      // Near you as the crow flies and half the park round by any way it has: it looks from here.
      if (!there && bigGoesRound(h)) return stands('looks', L.lookSeconds, yawTo(h.at, hunt.heard ?? you))
      if (!there) return h
      const arrived = hunt.you === undefined || distance(h.at, hunt.you) <= ARRIVED * 3 || distance(h.at, hunt.heard ?? you) <= L.shortMetres + 3
      return arrived ? stands('looks', L.lookSeconds, h.facing) : stands('stands', L.listenSeconds, yawTo(h.at, hunt.you!))
    }
    case 'looks': {
      if (tick < (hunt.until as number)) return { ...h, facing: h.facing + looksRound(tick - (hunt.since as number), L.lookSeconds) }
      // Nothing there. Back to stand down the way from where you are by now; what it heard is forgotten.
      const { heard: _h, you: _y, ...rest } = keeps as BigHunt
      const stand = ahead(you, true) ?? ahead(you, false)
      // It never waits over one place: from beside the only stand there is, off to another end of your way.
      const at = stand !== null && distance(stand, h.at) >= L.legMetres ? stand : elsewhere()
      return at === null ? comes() : errand(h, b, 'cuts', at, { ...rest, you })
    }
    default: {
      if (tick % THINKS !== 0) return h
      const at = ahead(you, true) ?? ahead(you, false)
      return at === null ? comes() : goes('cuts', at, { you })
    }
  }
}

/** A place some `metres` from you, or as far as there is one, that it can walk to with you at its back. */
function offTo(level: BreachLevel & { readonly way: WayLevel }, from: Vec2, you: Vec2, metres: number, shun: Vec2 | null = null): Vec2 | null {
  const keeps = Math.min(N.about.clearMetres, distance(from, you) - 1)
  for (const far of [metres, metres * 0.7, metres * 0.45]) {
    const spots: Vec2[] = []
    for (let k = 0; k < 16; k++) {
      const a = (2 * Math.PI * k) / 16
      if (shun !== null && exact.cos(a - exact.atan2(shun.z - you.z, shun.x - you.x)) > exact.cos((N.about.shunDegrees * Math.PI) / 180)) continue
      const at = bigComesTo(level, { x: you.x + exact.cos(a) * far, z: you.z + exact.sin(a) * far })
      if (at === null || distance(at, level.way.town.gate.at) < N.last.gateMetres) continue
      spots.push(at)
    }
    // The nearest of them its own way to which keeps off you too: by the line alone it went off past the door he came out of, and bit him in his first minute (sprawling).
    let best: { readonly at: Vec2; readonly passes: number } | null = null
    for (const at of spots.sort((a, b) => distance(from, a) - distance(from, b))) {
      const passes = bigPasses(level, from, at, you)
      if (passes >= keeps) return at
      if (passes > 0 && (best === null || passes > best.passes)) best = { at, passes }
    }
    if (best !== null) return best.at
  }
  return null
}

/** Your way out from `p`, where it is worked out that far; from inside a pen whose keepers' gate is shut, from the step outside that. */
function wayOutFrom(level: BreachLevel, p: Vec2, out: Vec2): ReturnType<typeof wayDown> {
  const spot = (q: Vec2): Spot => ({ x: q.x, z: q.z, y: groundAt(level, q) })
  const down = wayDown(level, spot(p), spot(out))
  if (down !== null) return down
  const gate = (level.rooms ?? []).flatMap((r) => r.pens).reduce<Vec2 | null>((best, x) => (best === null || distance(onFoot(x).outside, p) < distance(best, p) ? onFoot(x).outside : best), null)
  return gate === null ? null : wayDown(level, spot(gate), spot(out))
}

/** Of the places he can come up at from the hall he goes to last, or is in, the one with the shortest walk out: ahead of that one it is ahead of them all. */
function comesUpAt(level: BreachLevel, b: BreachState, out: Vec2): Vec2 | null {
  const zone = level.rooms?.find((r) => b.relaysOn[r.job] !== true) ?? level.rooms?.reduce((x, y) => (distance(y.room.at, b.player.at) < distance(x.room.at, b.player.at) ? y : x))
  if (zone === undefined) return null
  let best: { readonly at: Vec2; readonly metres: number } | null = null
  for (const x of [...zone.pens.map((h) => h.gate.inside), ...(level.land?.below?.mouths ?? []).map((m) => add(m.at, scale(m.out, -m.y / LAND.tunnel.ramp + 1)))]) {
    const down = wayOutFrom(level, x, out)
    const metres = down === null ? null : down[down.length - 1]!.metres
    // So near the gate that there is no room to stand ahead of it: only when there is no other.
    if (metres !== null && (best === null || (metres >= N.last.ahead[0]! + N.last.gateMetres ? best.metres < N.last.ahead[0]! + N.last.gateMetres || metres < best.metres : metres > best.metres))) best = { at: x, metres }
  }
  return best?.at ?? null
}

/** It takes its stand while you are at least this far short of it: past your sight of it in the fog, inside its feet's hearing. */
const HEARD_AHEAD = 30

/** The nearer of the first two rings, which a player with nothing else to go on makes for. */
const nearerRing = (level: BreachLevel & { readonly way: WayLevel }, you: Vec2): Vec2 =>
  distance(you, level.way.airfield.at) <= distance(you, level.way.town.at) ? level.way.airfield.at : level.way.town.at

/** With one sensor left and you near it: where on the walk from it to the gate the big one waits for its horn; null otherwise, or while you are too near that place. */
function lurkingPlace(level: BreachLevel & { readonly way: WayLevel }, b: BreachState): Vec2 | null {
  const left = jobsLeft(level, b.relaysOn)
  if (left.length !== 1 || socketsOf(level) < 2 || distance(left[0]!, b.player.at) > N.about.lurksMetres) return null
  const way = wayPoints(level, fieldTo(level, wayOut(level), 1), left[0]!)
  const metres = Math.min(N.about.lurks, (way[way.length - 1]?.metres ?? 0) - N.hunts.gateMetres)
  const at = metres < N.hunts.ahead[0]! ? undefined : way.find((w) => w.metres >= metres)?.at
  return at === undefined || distance(at, b.player.at) < N.about.tooNear ? null : at
}

/**
 * A place `metres` from you to be about at: of twelve round you, the one nearest it whose straight way there keeps clear of
 * you, not by the gate, and not on `shun`'s side of you.
 */
function roomFor(level: BreachLevel & { readonly way: WayLevel }, from: Vec2, you: Vec2, metres: number, shun: Vec2 | null): Vec2 | null {
  const keeps = Math.min(N.about.clearMetres, distance(from, you) - 1)
  let best: Vec2 | null = null
  for (let k = 0; k < 12; k++) {
    const a = (2 * Math.PI * k) / 12
    if (shun !== null && exact.cos(a - exact.atan2(shun.z - you.z, shun.x - you.x)) > exact.cos((N.about.shunDegrees * Math.PI) / 180)) continue
    const spot = openNear(level, { x: you.x + exact.cos(a) * metres, z: you.z + exact.sin(a) * metres }, metres / 6, from)
    if (spot === null || distance(spot, level.way.town.gate.at) < N.hunts.gateMetres || passesWithin(from, spot, you) < keeps) continue
    if (best === null || distance(from, spot) < distance(from, best)) best = spot
  }
  return best
}

/** The nearest the straight line from `a` to `b` comes to `p`, metres. */
function passesWithin(a: Vec2, b: Vec2, p: Vec2): number {
  const d = sub(b, a)
  const long = d.x * d.x + d.z * d.z
  const t = long === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * d.x + (p.z - a.z) * d.z) / long))
  return distance(add(a, scale(d, t)), p)
}

/** The sensor left with the shortest walk from you. */
function nextSensor(level: BreachLevel, b: BreachState): Vec2 | null {
  let best: { at: Vec2; walk: number } | null = null
  for (const at of jobsLeft(level, b.relaysOn)) {
    const walk = costFrom(level, fieldTo(level, at, 1), b.player.at)
    if (Number.isFinite(walk) && (best === null || walk < best.walk)) best = { at, walk }
  }
  return best === null ? null : best.at
}

/**
 * Where it can cross your way to the nearest sensor left: a point down that way with open ground on both sides of it, the
 * near side to wait at and the far one to walk to, that it can be at before you come; the first such, else the least late.
 */
function crossingAhead(level: BreachLevel & { readonly way: WayLevel }, b: BreachState, h: HeadlineState): { readonly at: Vec2; readonly from: Vec2; readonly to: Vec2 } | null {
  const you = b.player.at
  const to = nextSensor(level, b)
  if (to === null) return null
  const C = N.crosses
  const way = wayPoints(level, fieldTo(level, to, 1), you, C.ahead[1]! + 10)
  const nav = levelNav(level)
  const set = levelColliders(level)
  let best: { at: Vec2; from: Vec2; to: Vec2; late: number } | null = null
  for (let s = C.ahead[0]!; s <= Math.min(C.ahead[1]!, (way[way.length - 1]?.metres ?? 0) - 6); s += 10) {
    const i = way.findIndex((w) => w.metres >= s)
    const at = way[i]?.at
    const before = way[Math.max(0, i - 6)]?.at
    const after = way[Math.min(way.length - 1, i + 6)]?.at
    if (at === undefined || before === undefined || after === undefined || distance(before, after) === 0) continue
    // Seen from where it will begin: nothing that hides it stands between that place on your way and this one.
    const begins = way.find((w) => w.metres >= s - C.atMetres)
    if (begins !== undefined && !openBetween(level, begins.at, at, 3)) continue
    const along = exact.atan2(-(after.x - before.x), -(after.z - before.z))
    for (const off of [90, 70, 110, 50, 130]) {
      for (const side of [1, -1]) {
        const across = forward(along + (side * off * Math.PI) / 180)
        const near = C.aside.map((m) => add(at, scale(across, m))).find((p) => clearLine(nav, at, p))
        const far = C.past.map((m) => add(at, scale(across, -m))).find((p) => clearLine(nav, at, p))
        if (near === undefined || far === undefined || !clearLine(nav, near, far) || (bigByNet(level) && (bigComesTo(level, near) === null || !bigGets(level, near, far)))) continue
        const from = near
        if (distance(from, you) < C.atMetres || distance(at, level.way.town.gate.at) < N.hunts.gateMetres) continue
        if (passesWithin(h.at, from, you) < Math.min(HEARD_AHEAD, distance(h.at, you) - 1)) continue
        const late = (distance(h.at, from) * DETOUR) / errandPace('waits') + FINDS - Math.max(0, s - C.atMetres) / PLAYER.walk
        if (best === null || Math.max(0, late) < Math.max(0, best.late)) best = { at, from, to: far, late }
      }
    }
    if (best !== null && best.late <= 0) break
  }
  return best === null || best.late > C.waitSeconds / 2 ? null : best
}

/** The fields the errands read, built a little a tick before they are wanted: where it goes now, then the gate's and each sensor's left. */
function warmWays(level: BreachLevel, b: BreachState): void {
  if (bigByNet(level)) {
    const out = wayOut(level), gate = { x: out.x, z: out.z, y: groundAt(level, out) }
    // Its own whole by the end of the opening (warmHome), and again after a night is opened from its save; his once one room is left.
    warmWay(level, gate, N.last.warms, BIG_BODY)
    if (jobsLeft(level, b.relaysOn).length <= 1) warmWay(level, gate, N.last.warms)
  }
  let left: number = JOB.warmUnitsPerTick
  const leg = b.headline.hunt?.leg
  const goal = b.headline.phase === 'called' && leg !== 'leaves' && leg !== 'crosses' ? b.headline.goal : undefined
  if (goal !== undefined && distance(goal, b.headline.at) > ARRIVED) left = warmField(level, goal, 1, undefined, left)
  for (const at of [wayOut(level), ...jobsLeft(level, b.relaysOn)]) {
    if (left <= 0) return
    left = warmField(level, at, 1, undefined, left)
  }
}

/** The yaw that faces from `a` to `b` (step.ts yawTo). */
function yawTo(a: Vec2, b: Vec2): number {
  const d = sub(b, a)
  return d.x === 0 && d.z === 0 ? 0 : exact.atan2(-d.x, -d.z) + 0
}
