// Agent playtester step-52, 2026-12-21 (notes/play/night-step-52): "Twice (5:10 and 13:56) I heard two animals call from the
// very place where I had just killed two. The first time I dropped the map and spun round, and only the dead lay there."
// A pair a shot wakes warns and then turns on you three seconds later (R81), which is its call; killed within the three
// seconds, both turned all the same, and called from where they lay. The gun stayed up for them, too, half a minute.
import { expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachState } from '../../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../../contract/game.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { TRUCE } from '../../data/animals.ts'
import { actorId, packId, seedOf } from '../../ids.ts'
import { advanceBreach } from '../../acts/breach.ts'
import { corridorBreachState, corridorLevel } from '../../../testing/levels.ts'
import { buildPark, PLANS, riskOf } from '../../../testing/parks.ts'

it('a pair shot dead calls no more, and minds nothing', () => {
  const base = corridorLevel()
  const level = { ...base, packs: [{ ...base.packs[0]!, species: 'velociraptor' as const, count: 2 }] }
  const b = corridorBreachState(level)
  // Eight metres ahead of you, side by side, so one shot meets each.
  const pair = [-1, 1].map((side, i): Actor => ({ id: actorId(i), kind: 'velociraptor', at: { x: b.player.at.x + 14, z: b.player.at.z + side * 2.5 }, facing: 0, mode: 'feeding', timer: 0, rounds: 1, pack: packId(0), pen: null, cause: null }))
  const attention = pair.map(() => ({ state: 'ignoring' as const, seconds: 0, by: null, noticed: 0 }))
  const breach: BreachState = { ...b, actors: pair, attention }
  const park = buildPark(PLANS.THRILL_SEEKER)
  let act: BreachAct = { version: 1, act: 'breach', seed: seedOf(1), park, risk: riskOf(PLANS.THRILL_SEEKER), level, breach }
  const heard: GameEvent[] = []
  const aim = (i: number): number => Math.atan2(-(pair[i]!.at.x - b.player.at.x), -(pair[i]!.at.z - b.player.at.z))
  let diedAt = -1
  for (let i = 0; i < (TRUCE.warnBeforeAttackSeconds + 4) * TICK_HZ; i++) {
    const next = act.breach.actors.findIndex((a) => a.mode !== 'dead')
    if (next < 0 && diedAt < 0) diedAt = i
    const input = next < 0 ? IDLE_INPUT : { ...IDLE_INPUT, yawDelta: aim(next) - act.breach.player.yaw, fire: act.breach.player.cooldown === 0 }
    const out = advanceBreach(act, input)
    if (!out.ok || out.state.act !== 'breach') throw new Error('the night ended')
    act = out.state
    if (diedAt >= 0) heard.push(...out.events)
  }
  expect(diedAt).toBeGreaterThan(-1)
  expect(diedAt).toBeLessThan(TRUCE.warnBeforeAttackSeconds * TICK_HZ)
  expect(heard.filter((e) => e.kind === 'attention' && e.state !== 'ignoring')).toEqual([])
  expect(act.breach.attention.every((a) => a.state === 'ignoring')).toBe(true)
})
