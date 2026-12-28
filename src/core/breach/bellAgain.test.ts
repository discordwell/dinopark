/**
 * 598 (playtest far-11, 2026-12-27, 3111 to 3119, in the town road's hall): "wanted to ring the BELL a second time to call the heavy feet away from my door (own idea): it hangs there with rope, toggle, but gives nothing any
 * more, 12 s, sorry for it. A bell rings as often as you pull."
 */
import { beforeAll, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { PackId, Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { playIsle } from '../areas/play.ts'
import { stocked } from '../testing/stocked.ts'
import { areaOf } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import type { HeartId } from '../data/areas.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance } from '../geom/vec2.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { hallWorkOf, workPlace } from './hallAt.ts'
import { keptPenOf } from './roomPlace.ts'
import { usableOf } from './usable.ts'

let laid: BreachAct
beforeAll(() => {
  const played = playIsle(8, landingZoo(8), 'sensible', 8, { breeds: 'none' }).isle, area = 'townroad' as const, seen: HeartId[] = ['landing', area]
  const isle = areaOf(played, area) === undefined ? { ...played, areas: [...played.areas, stocked(8, area, 4)] } : played
  laid = layLeg(isle, { ...startJourney(isle), areas: seen, seen, done: ['landing'], leg: { kind: 'area', area } })
}, 400_000)

it('the bell in the hall rings as often as one pulls, once for each pull, and of those overhead fewer come each time', () => {
  const zone = laid.level.rooms!.length - 1, room = laid.level.rooms![zone]!, { at, facing } = workPlace(room, hallWorkOf(laid.level, zone)!), you = { x: at.x + 0.75 * Math.sin(facing), z: at.z + 0.75 * Math.cos(facing) }, b = laid.breach
  // Four pairs walk about over the hall, minding nothing.
  const free = [...new Set(b.actors.filter((a) => a.pack !== null && b.prowl!.some((m) => m.pack === a.pack) && keptPenOf(laid.level, a) === null).map((a) => a.pack as number))].slice(0, 4), away = (k: number) => add(room.mast.at, { x: 40 * Math.cos(k * 1.6), z: 40 * Math.sin(k * 1.6) })
  expect(free.length, 'the ground has pairs that walk').toBeGreaterThanOrEqual(3)
  const stand = (act: BreachAct): BreachAct => ({ ...act, breach: { ...act.breach, prowl: b.prowl!, actors: b.actors.map((a) => { const k = free.indexOf(a.pack as number); return k === -1 ? { ...a, mode: 'dead' as const } : { ...a, at: add(away(k), { x: a.id % 2, z: 0 }) } }) } })
  let act = stand({ ...laid, breach: { ...b, opening: null, armed: true, phase: 'crossing', tick: 5000 as Tick, player: { ...b.player, at: you, yaw: Math.atan2(-(at.x - you.x), -(at.z - you.z)), pitch: 0, inside: null, underground: room.hatches[0]!.pen } } })
  const goes = (seconds: number, use: boolean): number => {
    let rung = 0
    for (let i = 0; i < seconds * TICK_HZ; i++) { const next = advanceBreach(act, { ...IDLE_INPUT, use }); if (!next.ok || next.state.act !== 'breach') throw new Error('left the hall'); rung += next.events.filter((e) => e.kind === 'hallDone' && e.what === 'bell').length; act = next.state }
    return rung
  }
  const called = (): number => new Set(act.breach.prowl!.filter((m) => m.guards !== undefined && distance(m.guards.at[0]!, room.mast.at) < 6).map((m) => m.pack as PackId)).size, came: number[] = []
  for (let k = 0; k < 4; k++) {
    act = stand(act)
    expect(usableOf(act.level, act.breach)?.kind, `pull ${k + 1}: the rope is in his reach`).toBe('own')
    expect(goes(1.2, true), `pull ${k + 1}`).toBe(1)
    came.push(called())
    // Held on it rings no more; let go of and pulled again it does.
    expect(goes(2, true)).toBe(0)
    goes(0.4, false)
  }
  expect([came[0], came.at(-1)], came.join()).toEqual([free.length, 0])
  for (let k = 1; k < came.length; k++) if (came[k - 1]! > 0) expect(came[k]!, came.join()).toBeLessThan(came[k - 1]!)
}, 120_000)
