/**
 * 468 (playtest far-9, 2026-12-27, 5597 to 5614): over a barricade a horned one came at the car, "growled 1.5 s at my window and pushed its horned face into the car ... the car was dead, there was no time to get out and
 * nowhere to go: that one happened TO me." Its growl comes three seconds before now, and there are two things he can do in them.
 */
import { expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachEvent, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { RoadSpec } from '../../contract/journey.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { JEEP } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, forward, right, scale } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { cellOfWorld } from '../ids.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { roadNight } from './road.ts'

const laid = roadNight({ seed: 2, zones: ZONES, from: AT.stables, to: [AT.high, AT.hatchery], late: 1, bad: [1, 1], hunters: ['velociraptor'], wild: 'triceratops', strays: [], crossed: true } satisfies RoadSpec, oneNight('compact'))
const b = laid.breach, id = b.jeeps!.findIndex((j) => j.dead === undefined), jeep = b.jeeps![id]!, wild = b.actors.find((a) => a.kind === 'triceratops')!
/** He sits in a jeep that has stopped for good; it stands off his window on the driver's side, and has had enough of him. */
const side = scale(right(jeep.yaw), -1), from = add(jeep.at, scale(side, 9)), tick = 6000 as Tick
const M = laid.level.cellWorldMetres, its = [-2, -1, 0, 1, 2].flatMap((x) => [-2, -1, 0, 1, 2].map((z) => cellOfWorld(add(jeep.at, { x: x * M, z: z * M }), M))).filter((c) => c !== null)
const level = { ...laid.level, territories: laid.level.territories.map((x) => (x.pen === wild.pen ? { ...x, cells: its } : x)) }
const seated: BreachAct = { ...laid, level, breach: { ...b, tick, opening: null, armed: true, phase: 'crossing', withYou: b.withYou, jeeps: b.jeeps!.map((j, i) => (i === id ? { ...j, dead: (tick - 900) as Tick } : j)),
  actors: b.actors.map((a): Actor => (a.id === wild.id ? { ...a, at: from, feet: groundAt(laid.level, from), mode: 'wander', facing: Math.atan2(from.x - jeep.at.x, from.z - jeep.at.z) } : { ...a, mode: 'dead', at: { x: -400, z: -400 } })),
  attention: b.attention.map((x, i) => (i === (wild.id as number) ? { state: 'hostile' as const, seconds: 60, by: 'sight' as const, noticed: 5 } : x)),
  player: { ...b.player, at: add(jeep.at, scale(forward(jeep.yaw), JEEP.seat.ahead)), feet: groundAt(laid.level, jeep.at), yaw: jeep.yaw + Math.PI / 2, inside: null, underground: null, jeep: { id, since: (tick - 90) as Tick, sits: true, door: add(jeep.at, scale(side, 1.75)) } as never } } }

/** Seconds from its first growl to its blow, whether there was one, and where he is at the end; `does`: what he does from the growl on. */
function growledAt(does: (since: number) => Partial<FirstPersonInput>): { readonly growl: number; readonly blow: number; readonly act: BreachAct } {
  let act = seated, growl = Infinity, blow = Infinity
  for (let i = 0; i < 14 * TICK_HZ; i++) {
    const t = i / TICK_HZ, r = advanceBreach(act, { ...IDLE_INPUT, ...(growl < Infinity ? does(t - growl) : {}) })
    if (!r.ok || r.state.act !== 'breach') throw new Error('the night was over')
    act = r.state
    for (const e of r.events as BreachEvent[]) { if (e.kind === 'tell' && growl === Infinity) growl = t; if ((e.kind === 'hurt' || e.kind === 'guardSaves' || e.kind === 'hit') && blow === Infinity) blow = t }
    if (blow < Infinity) break
  }
  return { growl, blow, act }
}

it('its growl comes three seconds before its blow at one who sits in a car', () => {
  const still = growledAt(() => ({}))
  expect(still.growl, 'it growls').toBeLessThan(4)
  expect(still.blow, 'and comes in at the window').toBeLessThan(Infinity)
  expect(still.blow - still.growl).toBeGreaterThanOrEqual(JEEP.sits.growls - 0.05)
}, 60_000)
it('down on the floor it does not reach him', () => {
  expect(growledAt(() => ({ crouch: true })).blow).toBe(Infinity)
}, 60_000)
it('out he goes on the side it does not stand at, though he looks at it, and it does not reach him before he is there', () => {
  const out = growledAt((s) => (s > 1 && s < 1.1 ? { use: true } : {})), p = out.act.breach.player
  expect(p.jeep).toBeUndefined()
  expect(distance(p.at, from)).toBeGreaterThan(distance(jeep.at, from) + 0.5)
  expect(out.blow - out.growl).toBeGreaterThan(1 + JEEP.outSeconds + 1)
}, 60_000)
