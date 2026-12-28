/** far-faults 179 (2026-12-25): the tyrannosaurus of an area he comes to by road "crosses his way once, to be seen", and in 15 areas of 27 it found no place to in 200 seconds of walking; where it did he had it before him for three seconds in two. */
import { expect, test } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../../contract/breach.ts'
import type { BreachAct } from '../../../contract/game.ts'
import { tickOf } from '../../ids.ts'
import { advanceBreach } from '../../acts/breach.ts'
import { newArea } from '../../areas/site.ts'
import { areaOf, type Isle } from '../../areas/state.ts'
import { FELT } from '../../data/felt.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { distance } from '../../geom/vec2.ts'
import { openBetween } from '../../ground/sight.ts'
import { onwardTo } from '../../ground/ways.ts'
import { groundAt } from '../../ground/world.ts'
import { startJourney } from '../../journey/areas.ts'
import { layLeg, stepInto } from '../../journey/legs.ts'
import { isleWith } from '../../testing/isleWith.ts'
import { feltWayOf, hasGoneBy } from '../felt.ts'
import { wrapAngle } from '../player.ts'
import { bigOneStirs } from './bigOneNight.ts'
import { yawOf } from './prowlRounds.ts'

/** The pen of the plain a tyrannosaurus has, or could: a diplodocus' is as wide. */
const widePen = (i: Isle): number => { const pens = areaOf(i, 'safari')?.site.pens ?? [], own = pens.findIndex((p) => p.species === 'tyrannosaurus'); return own >= 0 ? own : pens.findIndex((p) => p.species === 'diplodocus') }

/**
 * The plain of a scripted island, the first from this one on that has such a pen, in the night on which its tyrannosaurus crosses his way. Which islands have one of their own changes with whatever changes the days
 * (none of the four that were named here had, once a small break by day went by other numbers, 2026-12-28), so where the pen has another in it, it is put there.
 */
function crossesOn(from: number): { readonly seed: number; readonly act: BreachAct } {
  const played = isleWith((i) => widePen(i) >= 0, 14, from), wide = widePen(played)
  let isle: Isle = { ...played, areas: played.areas.map((a) => (a.id === 'safari' ? { ...a, site: { ...a.site, pens: a.site.pens.map((p, i) => (i === wide ? { ...p, species: 'tyrannosaurus' as const, fence: 'wire' as const } : p)) } } : a)) }
  for (const a of ['stables', 'high'] as const) if (areaOf(isle, a) === undefined) isle = { ...isle, areas: [...isle.areas, newArea(2, a, 0)] }
  const start = layLeg(isle, startJourney(isle)), j = startJourney(isle)
  // As the first area by road or as the second: where another area has a tyrannosaur too it is not in the first.
  const act = ([['landing', 'safari', 'stables', 'high'], ['landing', 'stables', 'safari', 'high']] as const).map((areas) => {
    const seen = areas.slice(0, areas.indexOf('safari') + 1), done = seen.slice(0, -1), x = { ...j, areas: [...areas], done }
    const before = { ...start, journey: { ...x, seen: done }, breach: { ...start.breach, tick: tickOf(240 * TICK_HZ), armed: true, rounds: 6, opening: null, phase: 'crossing' as const } }
    return stepInto(before, layLeg(isle, { ...x, seen, leg: { kind: 'area', area: 'safari' } })) as BreachAct
  }).find((a) => feltWayOf(a.level, a.journey!) === 'crosses')!
  return { seed: played.seed, act }
}

/** Nothing else about. */
const alone = (act: BreachAct): BreachAct => ({ ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } })
const next = (act: BreachAct, input: Partial<FirstPersonInput>): BreachAct => { const r = advanceBreach(act, { ...IDLE_INPUT, ...input }); if (!r.ok || r.state.act !== 'breach') throw new Error('the night ended'); return r.state }

/** He walks to the nearest hatch, nothing else about: how near it comes, metres (Infinity: it did not cross), and how many seconds he has it before him. `till`: no farther than that. */
function walks(act: BreachAct, till: (act: BreachAct) => boolean = () => false): { readonly near: number; readonly before: number; readonly act: BreachAct } {
  let now = alone(act)
  const { level } = now, gates = level.rooms![0]!.hatches.filter((h) => h.stall === undefined).map((h) => h.gate.outside)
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

// Counted over whole scripted nights, 2026-12-28 (tools/play/goesBy.ts): it went by behind him, or was forgotten at the siren, and never came again.
test('one who has turned away as it goes by is to have it another time, after the siren too; one who has seen it is not', () => {
  const { act } = crossesOn(5), sets = (a: BreachAct): boolean => a.breach.headline.hunt?.leg === 'crosses' && a.breach.tick >= (a.breach.headline.hunt.sets as number)
  let away = walks(act, sets).act
  expect(sets(away)).toBe(true)
  const yaw = yawOf(away.breach.headline.at, away.breach.player.at), looked = away.breach.player.yaw
  for (let t = 0; t < 40 * TICK_HZ && away.breach.headline.hunt?.shows !== true; t++) away = next(away, { yawDelta: wrapAngle(yaw - away.breach.player.yaw) })
  expect(away.breach.headline.hunt?.shows).toBe(true)
  expect(hasGoneBy(away.breach)).toBe(false)
  expect(bigOneStirs(away.level, away.breach, 1).headline.hunt?.shows).toBe(true)
  // He stands and looks as he did, and it goes by.
  let saw = away
  for (let t = 0; t < 90 * TICK_HZ && !hasGoneBy(saw.breach); t++) saw = next(saw, { yawDelta: Math.max(-0.12, Math.min(0.12, wrapAngle(looked - saw.breach.player.yaw))) })
  expect(hasGoneBy(saw.breach)).toBe(true)
  expect(saw.breach.headline.hunt?.shows).toBeUndefined()
}, 300_000)
