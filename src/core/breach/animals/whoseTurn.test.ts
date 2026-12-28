/**
 * Of a pair one bites at a time (R154, R182). Fault 669 (tools, 2026-12-28): he stood behind a thicket and one of the two stood 3.5 metres before him for as long as he did: the turn was the other's, that did not see him; and
 * where it was its own it was in his view and out of it every other tick, at the thicket's edge, and began to show itself anew each time. Behind 12 of 60 thickets of this park they never sprang.
 */
import { expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachState } from '../../../contract/breach.ts'
import type { BreachAct } from '../../../contract/game.ts'
import { advanceBreach } from '../../acts/breach.ts'
import { TICK_HZ } from '../../data/scale.ts'
import type { Spot } from '../../geom/vec2.ts'
import { HUNTER, netOf, walksStraight } from '../../ground/ways.ts'
import { groundAt } from '../../ground/world.ts'
import { oneNight } from '../../testing/oneNight.ts'

const night = oneNight('exposed'), { level, breach: b } = night, net = netOf(level), gait = HUNTER('velociraptor'), pack = level.packs.find((p) => p.species === 'velociraptor')!.id, TICK = 9000
const on = (x: number, z: number): Spot => ({ x, z, y: groundAt(level, { x, z }) })

/** Seconds till one of them springs, that come at him where he stands behind a thicket; Infinity: none in ten. */
function springs(he: Spot, at: readonly [Spot, Spot]): number {
  const one = (p: Spot, id: number): Actor => ({ id, kind: 'velociraptor', at: { x: p.x, z: p.z }, feet: p.y, facing: Math.PI, mode: 'stalk', timer: 0, rounds: 1, pack, pen: null, cause: null }) as unknown as Actor
  let act = {
    ...night,
    breach: {
      ...b, phase: 'crossing', opening: null, armed: true, rounds: 6, tick: TICK, withYou: [], actors: at.map(one), shotTrail: [], attention: at.map(() => ({ state: 'hostile', seconds: 30, by: 'sight', noticed: 5 })),
      prowl: [{ pack, knows: 'coming', since: TICK - 90, hadYou: TICK, sure: 1, along: 0, sensed: he }],
      player: { ...b.player, at: { x: he.x, z: he.z }, feet: he.y, yaw: 0, pitch: 0, stance: 'walk', stoop: 0, underground: null, inside: null, cooldown: 0, sprintLeft: 6 },
    } as unknown as BreachState,
  } as BreachAct
  for (let i = 0; i < 10 * TICK_HZ; i++) {
    const r = advanceBreach(act, IDLE_INPUT)
    if (!r.ok || r.state.act !== 'breach') throw new Error('over')
    act = r.state
    if (act.breach.actors.some((a) => a.mode === 'leap')) return i / TICK_HZ
  }
  return Infinity
}

it('a pair that has him before it across a thicket springs, wherever that stands', () => {
  const places = level.land!.stands.filter((s) => s.kind === 'thicket').flatMap(({ at: { x, z } }) => {
    const he = on(x, z + 2.3), pair = [on(x, z - 4.7), on(x + 3, z - 6.5)] as const
    return pair.every((p) => walksStraight(net, gait, p, he) && Math.abs(p.y - he.y) < 0.6) ? [{ he, pair }] : []
  }).slice(0, 40)
  expect(places.length).toBeGreaterThan(20)
  const never = places.filter(({ he, pair }) => springs(he, pair) === Infinity)
  // (One may let him be.)
  expect(never.length, never.map(({ he }) => `${he.x.toFixed(0)},${he.z.toFixed(0)}`).join(' ')).toBeLessThanOrEqual(1)
}, 240_000)
