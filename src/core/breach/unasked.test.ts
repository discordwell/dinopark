/**
 * R389 (playtest day-4: "Now I know I can be kind in here as well, and the game does not tell me so, it lets me find it"): the one thing of an area he can do for an animal and nobody asks of him. It is within his reach,
 * it takes its time, let go of it falls back, and the animal answers it.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { HeartId } from '../data/areas.ts'
import { UNASKED } from '../data/unasked.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { distance } from '../geom/vec2.ts'
import { atTheDoor } from '../testing/cut.ts'
import { stepNight } from '../testing/oneNight.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { slingNow, unaskedEntities, unaskedMoments } from '../view/unaskedView.ts'
import { withOneNight } from './oneNight.ts'
import { clearBelow } from './roomPlace.ts'
import { unaskedAt, unaskedIn } from './unaskedAt.ts'
import { usableOf } from './usable.ts'

const nights = new Map<HeartId, BreachAct>()
/** The compact park as the area `hall` of a journey, he below ground at its thing, his face to it and every hunter dead. */
function at(hall: HeartId): BreachAct {
  let act = nights.get(hall)
  if (act === undefined) {
    const found = referencePark('compact'), laid = withOneNight(atTheDoor(nightOf(found.park, found.seed as Seed).act), { how: { halls: 1, hall, late: 0, ...(hall === 'landing' ? { chair: true as const } : {}) } })
    const unasked = unaskedIn(laid.level)!, room = laid.level.rooms![unasked.zone!]!, out = { x: Math.sin(unasked.facing), z: Math.cos(unasked.facing) }, you = { x: unasked.at.x + out.x * 0.75, z: unasked.at.z + out.z * 0.75 }
    expect(clearBelow(room, you), `${hall}: one can stand before it`).toBe(true)
    const b = laid.breach
    act = { ...laid, level: { ...laid.level, unasked }, breach: { ...b, opening: null, phase: 'crossing', armed: true, actors: b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })), player: { ...b.player, at: you, yaw: Math.atan2(out.x, out.z), underground: room.hatches[0]!.pen, inside: null, stance: 'walk' } } as BreachState }
    nights.set(hall, act)
  }
  return act
}
const goes = (act: BreachAct, seconds: number, input: Partial<FirstPersonInput>): { readonly act: BreachAct; readonly events: GameEvent[] } => {
  let a = act
  const events: GameEvent[] = []
  for (let t = 0; t < seconds * TICK_HZ; t++) { const r = stepNight(a, { ...IDLE_INPUT, ...input }); a = r.act; events.push(...r.events) }
  return { act: a, events }
}

describe.each(['landing', 'woods'] as const)('%s', (hall) => {
  it('is within his reach from where one stands before it, takes its time, and falls back if he lets go', () => {
    const from = at(hall), what = from.level.unasked!.what
    expect(unaskedAt(from.level, from.breach)).not.toBeNull()
    expect(usableOf(from.level, from.breach)?.kind).toBe('unasked')
    const half = goes(from, UNASKED.seconds[what] / 2, { use: true }).act
    expect(half.breach.unasked!.share).toBeGreaterThan(0.4)
    expect(half.breach.unasked!.done).toBeUndefined()
    expect(goes(half, UNASKED.seconds[what], {}).act.breach.unasked!.share).toBe(0)
    const { act: done, events } = goes(half, UNASKED.seconds[what] / 2 + 0.2, { use: true })
    expect(done.breach.unasked!.done).toBeDefined()
    expect(events.filter((e) => e.kind === 'unasked' && e.share === 1)).toHaveLength(1)
    // Done, there is nothing left for his hand there; and nothing of his is more or less for it.
    expect(unaskedAt(done.level, done.breach)).toBeNull()
    expect(done.breach.rounds).toBe(from.breach.rounds)
    expect(done.breach.relaysOn).toEqual(from.breach.relaysOn)
  })
})

it('the landing: the calf wakes, comes to the glass, and is heard at it', () => {
  const from = at('landing'), z = from.level.unasked!.zone!
  expect(slingNow(from.level, from.breach, z)).toBeNull()
  const done = goes(from, UNASKED.seconds.sling + 0.1, { use: true }).act
  let seen = done
  const heard = new Set<string>()
  for (let t = 0; t < 9 * TICK_HZ; t++) { seen = stepNight(seen).act; for (const m of unaskedMoments(seen.level, seen.breach)) heard.add(m.key.replace(/:\d+$/, '')) }
  expect(slingNow(seen.level, seen.breach, z)).toMatchObject({ clip: 'on' })
  for (const what of ['unasked:sighs', 'unasked:foot', 'unasked:there']) expect([...heard]).toContain(what)
})

it('the woods: who taps in the tree is let out, taps no more, and goes with him', () => {
  const from = at('woods'), room = from.level.rooms![from.level.unasked!.zone!]!
  const taps = (a: BreachAct): boolean => { let any = false, x = a; for (let t = 0; t < 7 * TICK_HZ; t++) { x = stepNight(x).act; any ||= unaskedMoments(x.level, x.breach).some((m) => m.key.startsWith('unasked:taps')) } return any }
  expect(taps(from)).toBe(true)
  let a = goes(from, UNASKED.seconds.hollow + 0.1, { use: true }).act
  expect(taps(a)).toBe(false)
  // He walks off round the trunk; it comes after him by the way he went, and through nothing.
  a = goes(a, 1, {}).act
  for (const yawDelta of [1.2, 0.5, 0.4]) a = goes(goes(a, 1 / TICK_HZ, { yawDelta }).act, 1.6, { moveZ: 1 }).act
  a = goes(a, 3, {}).act
  const small = a.breach.unasked!.small!
  expect(distance(small.at, a.breach.player.at)).toBeLessThan(UNASKED.chick.behind + 0.5)
  expect(distance(small.at, from.level.unasked!.at)).toBeGreaterThan(1)
  expect(clearBelow(room, small.at)).toBe(true)
  expect(unaskedEntities(a.level, a.breach).some((e) => e.key === 'unasked:chick')).toBe(true)
})
