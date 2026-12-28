/** far-faults 179 (2026-12-25): the tyrannosaurus of an area he comes to by road "crosses his way once, to be seen", and in 15 areas of 27 it found no place to in 200 seconds of walking; where it did he had it before him for three seconds in two. */
import { expect, test } from 'vitest'
import { IDLE_INPUT } from '../../../contract/breach.ts'
import type { BreachAct } from '../../../contract/game.ts'
import { tickOf } from '../../ids.ts'
import { advanceBreach } from '../../acts/breach.ts'
import { playIsle } from '../../areas/play.ts'
import { newArea } from '../../areas/site.ts'
import { landingZoo } from '../../areas/zoo.ts'
import { areaOf } from '../../areas/state.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { distance } from '../../geom/vec2.ts'
import { openBetween } from '../../ground/sight.ts'
import { onwardTo } from '../../ground/ways.ts'
import { groundAt } from '../../ground/world.ts'
import { startJourney } from '../../journey/areas.ts'
import { layLeg, stepInto } from '../../journey/legs.ts'
import { feltWayOf } from '../felt.ts'
import { wrapAngle } from '../player.ts'
import { yawOf } from './prowlRounds.ts'

/** The plain of a scripted island in the night on which its large one crosses his way. */
function crossesOn(seed: number): BreachAct | undefined {
  let isle = playIsle(seed, landingZoo(seed), 'sensible', 22, { breeds: 'none' }).isle
  const areas = ['landing', 'safari', 'stables', 'high'] as const
  for (const a of areas) if (areaOf(isle, a) === undefined) isle = { ...isle, areas: [...isle.areas, newArea(2, a, 0)] }
  const start = layLeg(isle, startJourney(isle)), j = { ...startJourney(isle), areas: [...areas] }
  const at = [1, 2].map((n) => ({ ...j, areas: ['landing', ...(n === 1 ? ['safari', 'stables'] as const : ['stables', 'safari'] as const), 'high'] as const })).map((x) => ({ ...x, seen: x.areas.slice(0, x.areas.indexOf('safari') + 1) }))
  return at.map((x) => {
    const done = x.seen.slice(0, -1), before = { ...start, journey: { ...x, areas: [...x.areas], seen: done, done }, breach: { ...start.breach, tick: tickOf(240 * TICK_HZ), armed: true, rounds: 6, opening: null, phase: 'crossing' as const } }
    return stepInto(before, layLeg(isle, { ...x, areas: [...x.areas], done, leg: { kind: 'area', area: 'safari' } })) as BreachAct
  }).find((a) => feltWayOf(a.level, a.journey!) === 'crosses')
}

test('one who walks from an area\'s gate to its nearest hatch has the tyrannosaurus go by before him, whole, once, well off, and is not hunted', () => {
  // An island whose plain has one of its own by then: which has changes with whatever changes how they grow (tools/areas/seeds.ts plain).
  let act!: BreachAct
  for (const seed of [12, 23, 31, 21, 4, 9, 2]) { const a = crossesOn(seed); if (a) act = a; if (act?.level.bigOne?.species === 'tyrannosaurus') break }
  expect(act.level.bigOne?.species).toBe('tyrannosaurus')
  // Nothing else is about.
  let now: BreachAct = { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
  const { level } = now, gates = level.rooms![0]!.hatches.filter((h) => h.stall === undefined).map((h) => h.gate.outside)
  const to = gates.reduce((a, b) => (distance(b, now.breach.player.at) < distance(a, now.breach.player.at) ? b : a))
  let before = 0, near = Infinity, crossed = false
  for (let t = 0; t < 200 * TICK_HZ; t++) {
    const p = now.breach.player, on = onwardTo(level, { ...p.at, y: p.feet ?? 0 }, { ...to, y: groundAt(level, to) })!
    const r = advanceBreach(now, { ...IDLE_INPUT, moveZ: 1, yawDelta: Math.max(-0.12, Math.min(0.12, wrapAngle(yawOf(p.at, on.aim) - p.yaw))) })
    if (!r.ok || r.state.act !== 'breach') throw new Error('the night ended')
    now = r.state
    const { headline: h, player } = now.breach, crosses = h.hunt?.leg === 'crosses'
    expect(h.phase).toBe('called')
    if (crossed && !crosses) break
    if (!crosses) continue
    crossed = true
    near = Math.min(near, distance(h.at, player.at))
    if (Math.abs(wrapAngle(yawOf(player.at, h.at) - player.yaw)) < 0.6 && openBetween(level, player.at, h.at, 2.5) && distance(h.at, player.at) < 40) before++
  }
  expect(crossed).toBe(true)
  expect(near).toBeGreaterThan(20)
  expect(before / TICK_HZ).toBeGreaterThan(3)
}, 120_000)
