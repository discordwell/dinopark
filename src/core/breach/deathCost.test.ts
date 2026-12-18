/**
 * R129 (2026-12-18), "going down costs a man, and the last man costs the night". A seventh stranger: "I was
 * never in danger of losing: each death cost nothing I could see, and I woke at the start or at a station
 * with full ammo." A death costs a member waiting at the save or with you; with nobody of the detail left,
 * the DEATH_COST.losesNightAt-th death since the last of them fell loses the night, and it begins again at
 * the door, whole. R129 (3): measured, it is every second death (tools/nights-lost.ts).
 */
import { describe, expect, it } from 'vitest'
import type { BreachState, Hit, PlayerDeath } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { DEATH_COST } from '../data/breach.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { losesTheNight, memberLost, nightLost, reload } from './hits.ts'
import { doorSnapshot } from './start.ts'

function mapInHand(): BreachAct {
  let act = atTheDoor(cutAt(buildReferencePark('compact')).act)
  for (let i = 0; act.breach.opening !== null; i++) {
    if (i > 60 * 30) throw new Error('the map was never taken')
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('the opening left the breach')
    act = next.state
  }
  return act
}

const tick = (n: number): Tick => n as Tick
const losesAt: number = DEATH_COST.losesNightAt
const death = (n: number): PlayerDeath => ({ by: 'headline', at: { x: 0, z: 0 }, tick: tick(n) })

describe('R129: going down costs a man, and the last man costs the night', () => {
  const start = mapInHand().breach
  const detail = start.withYou

  it('the night begins with the detail whole and the door as where a lost night begins again', () => {
    expect(detail.length).toBeGreaterThan(0)
    expect(start.save.at).toBe('door')
    // Where a lost night begins again is the door's save, rebuilt from the level and where you took the map.
    expect(start.cut).toBeDefined()
    expect(doorSnapshot(mapInHand().level, start.cut!.player, start.cut!.tick)).toEqual(start.save.snapshot)
  })

  it('a death with a member left costs him for good: the one waiting at the save, else the one with you longest', () => {
    const [first, second] = detail
    const lost = memberLost({ ...start, withYou: detail })
    expect(lost.lost).toBe(first)
    expect(lost.state.dead).toContain(first)
    expect(lost.state.withYou).toEqual(detail.slice(1))
    if (second !== undefined) {
      const waiting = { ...start, save: { ...start.save, at: start.player.inside ?? ('door' as const) }, waiting: [{ station: 0 as never, members: [second] }] }
      const atSave = memberLost({ ...waiting, save: { ...waiting.save, at: 0 as never } })
      expect(atSave.lost).toBe(second)
    }
  })

  it(`with nobody left, death number ${losesAt} since the last of the detail fell loses the night`, () => {
    const fell: Hit[] = detail.map((m, i) => ({ tick: tick(100 + i), cause: { kind: 'headline' }, takenBy: m, died: true, by: 'headline' }))
    const alone: BreachState = { ...start, tick: tick(500), withYou: [], dead: [...start.dead, ...detail], hits: fell, armed: true, relaysOn: start.relaysOn.map(() => true) }
    for (let n = 1; n <= losesAt; n++) {
      const died: BreachState = { ...alone, deaths: Array.from({ length: n }, (_, k) => death(200 + k)) }
      expect(losesTheNight(died, reload(died, mapInHand().level)), `death ${n}`).toBe(n === losesAt)
    }
    // A member still with you: no night is lost.
    const withOne: BreachState = { ...alone, withYou: detail.slice(0, 1), dead: start.dead, deaths: [death(200), death(201)] }
    expect(losesTheNight(withOne, { ...withOne })).toBe(false)
  })

  it('a lost night begins again at the door, whole: the detail, the relays, the rifle; the clock and the deaths run on', () => {
    const died: BreachState = { ...start, tick: tick(9000), withYou: [], dead: [...start.dead, ...detail], armed: true, rounds: 0, relaysOn: start.relaysOn.map(() => true), deaths: [death(8000), death(9000)], reloads: 1 }
    const again = nightLost(died, mapInHand().level)
    expect(again.withYou).toEqual(detail)
    expect(again.dead).toEqual(start.dead)
    expect(again.relaysOn).toEqual(start.relaysOn)
    expect(again.armed).toBe(start.armed)
    expect(again.save.at).toBe('door')
    expect(again.player.at).toEqual(start.player.at)
    expect(again.tick).toBe(9000)
    expect(again.deaths).toHaveLength(2)
    expect(again.reloads).toBe(2)
    expect(again.lostNights).toEqual([9000])
    expect(again.phase).toBe('crossing')
    // The next death counts from the night begun again.
    const next: BreachState = { ...again, withYou: [], dead: [...again.dead, ...detail], deaths: [...(again.deaths ?? []), death(9500)] }
    expect(losesTheNight(next, reload(next, mapInHand().level))).toBe(losesAt === 1)
  })
})
