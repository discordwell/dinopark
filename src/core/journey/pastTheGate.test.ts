/** What is so on the road's first metres, a zone's gate just behind him (gates.ts `through`, `stepThrough`). */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { fromGateFrame } from '../breach/gateLeave.ts'
import { gateFrame } from '../breach/gateWay.ts'
import { pickUpMap } from '../breach/map.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { firstWith, isleWith, legTo } from '../testing/isleWith.ts'

/** A landing with two pairs of hunters, its gate open. */
const night: BreachAct = firstWith(5, (n) => {
  const act = legTo(isleWith(() => true, 10, n), 'landing')
  return act.breach.actors.filter((a) => a.pack !== null).length >= 4 && act.level.way !== undefined ? act : null
}, 8)
const way = night.level.way!, on = (across: number, out: number): Vec2 => fromGateFrame(way, across, out)
/** He a step before its line on the inner side and looking out; the hunters, one after another, at these places of the gate's frame, and nobody else about. */
function before(places: readonly (readonly [across: number, out: number])[]): BreachAct {
  const b = night.breach, at = on(0, 1)
  let k = 0
  const actors = b.actors.map((a) => { const to = a.pack === null ? undefined : places[k++]; return to === undefined ? { ...a, mode: 'dead' as const } : { ...a, at: on(...to), feet: groundAt(night.level, on(...to)) } })
  return { ...night, breach: { ...b, opening: null, armed: true, phase: 'crossing', tick: 9000 as Tick, actors, map: pickUpMap(night.level, 8000 as Tick), mapNight: { ...b.mapNight!, armedAt: 1 as Tick, gateOpens: 1 as Tick, gateUnlocked: 2 as Tick }, player: { ...b.player, at, feet: groundAt(night.level, at), yaw: way.town.gate.yaw + Math.PI, pitch: 0, inside: null, underground: null, stance: 'walk' } } as BreachState }
}
function walked(from: BreachAct, seconds: number, input: Partial<FirstPersonInput>, each: (act: BreachAct, was: BreachAct, events: readonly GameEvent[]) => void): BreachAct {
  let act = from
  for (let i = 0; i < seconds * 30; i++) {
    const r = advanceBreach(act, { ...IDLE_INPUT, moveZ: 1, ...input })
    if (!r.ok || r.state.act !== 'breach') throw new Error('the night is over')
    each(r.state, act, r.events)
    act = r.state
  }
  return act
}

describe('past a zone’s gate', () => {
  it('whoever stood outside it before him stays outside, and nobody is set down in another place (2027-01-01: two at 26 and 42 metres outside stood behind him inside it, one tick after he was through)', () => {
    const end = walked(before([[-6, -26], [8, -40]]), 5, {}, (act, was) => {
      for (const [i, a] of act.breach.actors.entries()) if (a.mode !== 'dead') {
        expect(distance(a.at, was.breach.actors[i]!.at), 'metres in a tick').toBeLessThan(1)
        expect(gateFrame(way, a.at).out).toBeLessThan(0)
      }
    })
    expect(end.journey!.through).toBeDefined()
    expect(end.breach.hits.length).toBe(night.breach.hits.length)
    // Nor one that walks up to it from there, and is held at the line.
    walked(before([[-9, -12], [9, -12.5]]), 12, {}, (act) => { for (const a of act.breach.actors) if (a.mode !== 'dead') expect(gateFrame(way, a.at).out).toBeLessThan(0) })
  })
  it('and what was inside comes no farther than its leaves', () => {
    const end = walked(before([[1, 9], [-2, 14]]), 5, {}, (act) => { if (act.journey!.through !== undefined && act.journey!.through.at < act.breach.tick - 1) for (const a of act.breach.actors) if (a.mode !== 'dead') expect(gateFrame(way, a.at).out).toBeGreaterThan(0) })
    expect(end.journey!.through).toBeDefined()
  })
  it('the map has his mark, and it holds the place he stands on', () => {
    const out = walked(before([]), 2.5, {}, () => {})
    expect(out.journey!.through).toBeDefined()
    let seen = 0
    walked(out, 1, { map: true }, ({ breach: { map, player } }) => { if (map!.raisedSeconds > 0) { seen++; expect(map!.circle).not.toBeNull(); expect(distance(map!.circle!.at, player.at)).toBeLessThanOrEqual(map!.circle!.radiusMetres) } })
    expect(seen).toBeGreaterThan(20)
  })
})
