/** far-faults 179 (2026-12-25): the tyrannosaurus of an area he comes to by road "crosses his way once, to be seen", and in 15 areas of 27 it found no place to in 200 seconds of walking; where it did he had it before him for three seconds in two. */
import { onFoot } from '../roomPlace.ts'
import { expect, test } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../../contract/breach.ts'
import type { BreachAct } from '../../../contract/game.ts'
import { tickOf } from '../../ids.ts'
import { advanceBreach } from '../../acts/breach.ts'
import { playIsle } from '../../areas/play.ts'
import { withArea, type Area, type Isle } from '../../areas/state.ts'
import { landingZoo } from '../../areas/zoo.ts'
import { kindOf } from '../../data/areas.ts'
import { FELT } from '../../data/felt.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { distance } from '../../geom/vec2.ts'
import { openBetween } from '../../ground/sight.ts'
import { onwardTo } from '../../ground/ways.ts'
import { groundAt } from '../../ground/world.ts'
import { startJourney } from '../../journey/areas.ts'
import { layLeg, stepInto } from '../../journey/legs.ts'
import { firstWith, withKind, withPen, type ZoneThere } from '../../testing/isleWith.ts'
import { feltWayOf, hasGoneBy } from '../felt.ts'
import { wrapAngle } from '../player.ts'
import { bigOneStirs } from './bigOneNight.ts'
import { heGoesTo, setsOutBefore } from './bigShown.ts'
import { yawOf } from './prowlRounds.ts'

/** The pen of the plain a tyrannosaurus has, or could: a diplodocus' is as wide. */
const widePen = (a: Area): number => { const { pens } = a.site, own = pens.findIndex((p) => p.species === 'tyrannosaurus'); return own >= 0 ? own : pens.findIndex((p) => p.species === 'diplodocus') }

/**
 * The safari of a scripted island, the first from this one on where she crosses his way by night. Few have a tyrannosaurus there of their own (none of twelve on squares, 2026-12-28), so she is put in (`hers`).
 */
function crossesOn(from: number): { readonly seed: number; readonly act: BreachAct } {
  for (let seed = from; seed < from + 24; seed++) {
    const got = hers(playIsle(seed, landingZoo(seed), 'sensible', 14).isle)
    if (got === null) continue
    const { isle, id } = got, start = layLeg(isle, startJourney(isle)), j = startJourney(isle), [one, two] = j.areas.filter((a) => a !== 'landing' && a !== id)
    // As the first area by road or as the second: where another area has a tyrannosaur too it is not in the first.
    const act = ([['landing', id, one, two], ['landing', one, id, two]] as const).map((all) => {
      const areas = all.filter((a) => a !== undefined), seen = areas.slice(0, areas.indexOf(id) + 1), done = seen.slice(0, -1), x = { ...j, areas, done }
      const before = { ...start, journey: { ...x, seen: done }, breach: { ...start.breach, tick: tickOf(240 * TICK_HZ), armed: true, rounds: 6, opening: null, phase: 'crossing' as const } }
      return stepInto(before, layLeg(isle, { ...x, seen, leg: { kind: 'area', area: id } })) as BreachAct
    }).find((a) => feltWayOf(a.level, a.journey!) === 'crosses')
    if (act !== undefined) return { seed, act }
  }
  throw new Error(`on no island from ${from} on does she cross his way`)
}
/**
 * The island with a tyrannosaurus in a safari of his: in the pen it has, in that of one as wide, or in one built for her; where his is built so full that she has no room (on 34 islands of 36, 2026-12-29) in one bought for her instead of it, a smaller
 * pen beside hers. Null: there is no ground for that either.
 */
function hers(his: Isle): Pick<ZoneThere, 'isle' | 'id'> | null {
  const { isle, id, area } = withKind(his, 'safari', 0), wide = widePen(area)
  if (wide >= 0) return { id, isle: withArea(isle, { ...area, site: { ...area.site, pens: area.site.pens.map((p, i) => (i === wide ? { ...p, species: 'tyrannosaurus' as const, fence: 'wire' as const } : p)) } }) }
  try { return { id, isle: withPen(isle, id, 'tyrannosaurus') } } catch { /* no room */ }
  try { const more = withKind({ ...his, areas: his.areas.filter((a) => kindOf(a.id) !== 'safari') }, 'safari', 0); return { id: more.id, isle: withPen(withPen(more.isle, more.id, 'tyrannosaurus'), more.id, 'gallimimus') } } catch { return null }
}

/** Nothing else about. */
const alone = (act: BreachAct): BreachAct => ({ ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } })
const next = (act: BreachAct, input: Partial<FirstPersonInput>): BreachAct => { const r = advanceBreach(act, { ...IDLE_INPUT, ...input }); if (!r.ok || r.state.act !== 'breach') throw new Error('the night ended'); return r.state }

/** He walks to the nearest hatch, nothing else about: how near it comes, metres (Infinity: it did not cross), and how many seconds he has it before him. `till`: no farther than that. */
function walks(act: BreachAct, till: (act: BreachAct) => boolean = () => false): { readonly near: number; readonly before: number; readonly act: BreachAct } {
  let now = alone(act)
  // One there is a way to by his walks, by which this walker goes: to one pen's front on island 20 there was none, though a person comes there over open ground (2026-12-31).
  const { level, breach: { player: he } } = now, gates = level.rooms![0]!.pens.filter((h) => h.stall === undefined).map((h) => onFoot(h).outside).filter((g) => onwardTo(level, { ...he.at, y: he.feet ?? 0 }, { ...g, y: groundAt(level, g) }) !== null)
  const to = gates.reduce((a, b) => (distance(b, now.breach.player.at) < distance(a, now.breach.player.at) ? b : a))
  let before = 0, near = Infinity
  for (let t = 0; t < 120 * TICK_HZ; t++) {
    const p = now.breach.player, on = onwardTo(level, { ...p.at, y: p.feet ?? 0 }, { ...to, y: groundAt(level, to) })!
    now = next(now, { moveZ: 1, yawDelta: Math.max(-0.12, Math.min(0.12, wrapAngle(yawOf(p.at, on.aim) - p.yaw))) })
    if (till(now)) break
    const { headline: h, player } = now.breach, crosses = h.hunt?.leg === 'crosses'
    expect(h.phase, 'it does not hunt him').toBe('called')
    if (hasGoneBy(now.breach) && !crosses) break
    if (!crosses || now.breach.tick < (h.hunt!.sets as number)) continue
    near = Math.min(near, distance(h.at, player.at))
    if (Math.abs(wrapAngle(yawOf(player.at, h.at) - player.yaw)) < 0.6 && openBetween(level, player.at, h.at, 2.5) && distance(h.at, player.at) < 40) before++
  }
  return { near, before: before / TICK_HZ, act: now }
}

test('one who walks from an area\'s gate to its nearest hatch has the tyrannosaurus go by before him, whole, once, well off, and is not hunted', () => {
  // Not on every ground is there a place for it (on 9 of 12 plains, 2026-12-28): on one of three at the least.
  let from = 5, seen = 0
  for (let n = 0; n < 3 && seen <= 3; n++) {
    const { seed, act } = crossesOn(from)
    expect(act.level.bigOne?.species).toBe('tyrannosaurus')
    const { near, before } = walks(act)
    expect(near, 'metres').toBeGreaterThan(FELT.shown.turnsAside - 1)
    from = seed + 1
    seen = before
  }
  expect(seen, 'seconds he has it before him').toBeGreaterThan(3)
  // Most of it is playing islands till one has such a pen; with the gates where the day has them it takes the third. On whole nights he has it before him as often as before: 21 of 24, with and without (tools/play/goesBy.ts --looks, 2026-12-28).
}, 600_000)

const sets = (a: BreachAct): boolean => a.breach.headline.hunt?.leg === 'crosses' && a.breach.tick >= (a.breach.headline.hunt.sets as number)
/** He turns away as it sets out, until it is held back; null: on that ground it never set out. */
function turnsAway(act: BreachAct): BreachAct | null {
  let away = walks(act, sets).act
  if (!sets(away)) return null
  const yaw = yawOf(away.breach.headline.at, away.breach.player.at)
  for (let t = 0; t < 40 * TICK_HZ && away.breach.headline.hunt?.shows !== true; t++) away = next(away, { yawDelta: wrapAngle(yaw - away.breach.player.yaw) })
  return away
}
/** Whether it could go by before one who stands as he does and looks that way, or down his way from there (`then`). */
const canShow = ({ level, breach: b }: BreachAct, yaw: number, then = 0): boolean => { const he = { ...b.player, yaw }, looks = then === 0 ? he : { ...he, yaw: heGoesTo(level, { ...b, player: he }, then).yaw }; return Array.from({ length: 16 }, (_, k) => k).some((k) => setsOutBefore(level, looks, { x: 1e4, z: 1e4 }, k) !== null) }
const ROUND = Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12)
const looksThere = (a: BreachAct, yaw: number): BreachAct => next(a, { yawDelta: Math.max(-0.12, Math.min(0.12, wrapAngle(yaw - a.breach.player.yaw))) })

// Counted over whole scripted nights, 2026-12-28 (tools/play/goesBy.ts): it went by behind him, or was forgotten at the siren, and never came again.
test('one who has turned away as it goes by is to have it another time, after the siren too; one who has seen it is not', () => {
  // He stands and looks a way where there is ground for it, and it goes by: from where he stood on island 19 there was none the way he had looked before (2026-12-29); and where there is none any way he looks, there is nothing to ask.
  const { away, way } = firstWith(5, (from) => {
    const a = turnsAway(crossesOn(from).act), open = a === null ? undefined : ROUND.map((r) => r + a.breach.player.yaw).find((yaw) => canShow(a, yaw))
    return open === undefined ? null : { away: a!, way: open }
  })
  expect(away.breach.headline.hunt?.shows).toBe(true)
  expect(hasGoneBy(away.breach)).toBe(false)
  expect(bigOneStirs(away.level, away.breach, 1).headline.hunt?.shows).toBe(true)
  let saw = away
  for (let t = 0; t < 90 * TICK_HZ && !hasGoneBy(saw.breach); t++) saw = looksThere(saw, way)
  expect(hasGoneBy(saw.breach)).toBe(true)
  expect(saw.breach.headline.hunt?.shows).toBeUndefined()
}, 300_000)

// Island 19, 2026-12-29: it was laid out by turns for how he looks and for how he would if he walked on; he stood, and every sixteen seconds he heard it set out where he did not look, eleven times in three minutes.
test('for one who stands and looks where there is no ground for it, it does not set out again and again', () => {
  const { away, way } = firstWith(19, (from) => {
    const a = turnsAway(crossesOn(from).act), blind = a === null ? undefined : ROUND.map((r) => r + a.breach.player.yaw).find((yaw) => !canShow(a, yaw) && canShow(a, yaw, FELT.shown.then))
    return blind === undefined ? null : { away: a!, way: blind }
  })
  let now = away, times = 0
  for (let t = 0; t < 90 * TICK_HZ && !hasGoneBy(now.breach); t++) { const was = now; now = looksThere(now, way); if (now.breach.headline.hunt?.leg === 'crosses' && was.breach.headline.hunt?.leg !== 'crosses') times++ }
  expect(times, 'times it set out').toBeLessThan(2)
}, 600_000)
