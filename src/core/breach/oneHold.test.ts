/**
 * What E was pressed for it stays with (457; playtest far-9, 2026-12-27, 1809 in the stables and 4878 at the stove: "my hand WENT ON TO THE SIREN BY ITSELF", twice it began one it did not mean to). And
 * what came of the stove (459: "what the stove's damper is for, never cleared").
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import { newArea } from '../areas/site.ts'
import { areaOf } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import type { HeartId } from '../data/areas.ts'
import { TICK_HZ } from '../data/scale.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { breachView } from '../view/firstPersonView.ts'
import { hallWorkOf, workPlace } from './hallAt.ts'
import { usableOf } from './usable.ts'

const laid = new Map<HeartId, BreachAct>()
beforeAll(() => {
  const played = playIsle(8, landingZoo(8), 'sensible', 22, { breeds: 'none' }).isle
  for (const area of ['woods', 'stables'] as const) {
    const isle = areaOf(played, area) === undefined ? { ...played, areas: [...played.areas, newArea(8, area, 0)] } : played, j = startJourney(isle), seen: HeartId[] = ['landing', area]
    laid.set(area, layLeg(isle, { ...j, areas: seen, seen, done: ['landing'], leg: { kind: 'area', area } }))
  }
}, 600_000)

const step = (act: BreachAct, input: Partial<FirstPersonInput>): { readonly act: BreachAct; readonly events: readonly GameEvent[] } => {
  const next = advanceBreach(act, { ...IDLE_INPUT, ...input })
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  return { act: next.state, events: next.events }
}
/** He stands before that, down in the hall, and looks at it; whatever hunts lies dead, unless it is to be heard of. */
function before(act: BreachAct, thing: Vec2, front: number, calm = true): BreachAct {
  const zone = act.level.rooms!.length - 1, at = { x: thing.x + 0.75 * Math.sin(front), z: thing.z + 0.75 * Math.cos(front) }, b = act.breach
  return { ...act, breach: { ...b, opening: null, armed: true, phase: 'crossing', tick: Math.max(b.tick, 5000) as Tick, actors: calm ? b.actors.map((a) => ({ ...a, mode: 'dead' as const })) : b.actors, player: { ...b.player, at, yaw: Math.atan2(-(thing.x - at.x), -(thing.z - at.z)), pitch: 0, inside: null, underground: act.level.rooms![zone]!.hatches[0]!.pen } } }
}
const atTheWork = (act: BreachAct, calm = true): BreachAct => { const zone = act.level.rooms!.length - 1, room = act.level.rooms![zone]!, { at, facing } = workPlace(room, hallWorkOf(act.level, zone)!); return before(act, at, facing, calm) }
const atTheCrank = (act: BreachAct): BreachAct => { const { lever } = act.level.rooms!.at(-1)!, on = before(act, lever.at, 0); return { ...on, breach: { ...on.breach, player: { ...on.breach.player, at: lever.at, yaw: lever.facing } } } }
const lever = (act: BreachAct): number => act.breach.rooms!.zones.at(-1)!.lever

// Playtest day-6, 2026-12-27 (592): four short presses at the straw chute, seven seconds: "short presses do nothing and nobody says so".
describe('592: a tap at what is worked by holding E', () => {
  it.each(['the siren', 'the work of a hall'])('has his hand close on it and slide off, heard once, and out to it again: %s', (what) => {
    let act = what === 'the siren' ? atTheCrank(laid.get('woods')!) : atTheWork(laid.get('stables')!), slipped = 0
    const reach = () => breachView(act, []).hands!.reach!
    for (let i = 0; i < 6; i++) act = step(act, { use: true }).act
    let most = 0
    for (let i = 0; i < 2 * TICK_HZ; i++) { const s = step(act, {}); act = s.act; slipped += s.events.filter((e) => e.kind === 'handSlips').length; if (i % 5 === 0 && i < 20) most = Math.max(most, reach().tries?.slip ?? 0) }
    const after = reach()
    expect([slipped, most > 0.9, after.tries, after.done]).toEqual([1, true, undefined, null])
    // Held, and let go of after a while, he knows what it wants.
    for (let i = 0; i < 1.5 * TICK_HZ; i++) act = step(act, { use: true }).act
    const s = step(act, {})
    expect(s.events.filter((e) => e.kind === 'handSlips')).toEqual([])
  })
  it('and at a hatch\'s wheel a press of four tenths of a second is a tap: his hands turn it on by themselves', () => {
    const { act: from } = { act: laid.get('stables')! }, x = from.level.rooms![0]!.hatches[0]!, front = x.facing, at = { x: x.at.x - 1.3 * Math.sin(front), z: x.at.z - 1.3 * Math.cos(front) }, b = from.breach
    let act: BreachAct = { ...from, breach: { ...b, opening: null, armed: true, phase: 'crossing', tick: Math.max(b.tick, 5000) as Tick, actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...b.player, at, feet: groundAt(from.level, at), yaw: front + Math.PI, underground: null, inside: null } } }
    expect(usableOf(act.level, act.breach)?.kind).toBe('wheel')
    for (let i = 0; i < 0.45 * TICK_HZ; i++) act = step(act, { use: true }).act
    for (let i = 0; i < 4 * TICK_HZ; i++) act = step(act, {}).act
    expect(act.breach.rooms!.zones[0]!.hatches[0]!.state).toBe('ajar')
  })
})

describe('457: a hand that has finished one thing', () => {
  it.each(['woods', 'stables'] as const)('does not begin the siren by the same press: %s', (area) => {
    let act = atTheWork(laid.get(area)!), done = 0
    expect(usableOf(act.level, act.breach)?.kind).toBe('own')
    for (let i = 0; i < 4 * TICK_HZ; i++) { const s = step(act, { use: true }); act = s.act; done += s.events.filter((e) => e.kind === 'hallDone').length }
    expect(done).toBe(1)
    // Turned round to the crank with E down yet.
    act = atTheCrank(act)
    expect(usableOf(act.level, act.breach)?.kind).toBe('crank')
    for (let i = 0; i < 2 * TICK_HZ; i++) act = step(act, { use: true }).act
    expect(lever(act)).toBe(0)
    // His hand is out to it, open, and waits.
    expect(breachView(act, []).hands!.reach).toMatchObject({ grip: 'crank', done: null })
    act = step(act, {}).act
    for (let i = 0; i < TICK_HZ; i++) act = step(act, { use: true }).act
    expect(lever(act)).toBeGreaterThan(0.5)
  })
  it('while E pressed on the way to a thing takes hold of it as it comes to hand, and is not let go of by a glance aside', () => {
    const at = atTheCrank(laid.get('woods')!), away: BreachAct = { ...at, breach: { ...at.breach, player: { ...at.breach.player, yaw: at.breach.player.yaw + Math.PI } } }
    let act = step(away, { use: true }).act
    act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, yaw: at.breach.player.yaw } } }
    for (let i = 0; i < TICK_HZ; i++) act = step(act, { use: true, yawDelta: i > 10 && i < 20 ? 0.12 : 0 }).act
    expect(lever(act)).toBeGreaterThan(0.5)
  })
})
