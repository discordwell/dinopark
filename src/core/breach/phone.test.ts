/** 392 (playtest far-8: "it rang once more and stopped as I came ... I wanted so much that somebody be there"): a telephone of the night rings till he answers it, and somebody, or something, is at the other end. */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed, Tick } from '../../contract/ids.ts'
import { CALL } from '../data/unasked.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { atTheDoor } from '../testing/cut.ts'
import { stepNight } from '../testing/oneNight.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { breachView } from '../view/firstPersonView.ts'
import { withOneNight } from './oneNight.ts'
import { phoneAt } from './phone.ts'
import { alongTunnel, tunnelMetres } from './tunnelHappens.ts'
import { usableOf } from './usable.ts'

const found = referencePark('compact'), laid = withOneNight(atTheDoor(nightOf(found.park, found.seed as Seed).act), { how: { halls: 1, hall: 'landing', late: 0, chair: true as const } })
const zone = laid.level.rooms!.findIndex((r) => r.hatches.some((h) => tunnelMetres(h) > 45)), hatch = laid.level.rooms![zone]!.hatches.findIndex((h) => tunnelMetres(h) > 45), h = laid.level.rooms![zone]!.hatches[hatch]!, METRES = 26
/** He stands in the tunnel, so far from the telephone, which has rung for so long; his face to its wall. */
function rings(from: number, seconds: number, more: Partial<BreachState> = {}): BreachAct {
  const b = laid.breach, below = { met: ['phone' as const], stood: [], at: hatch, things: [{ hatch, what: 'phone' as const, metres: METRES, out: true, since: (b.tick - seconds * TICK_HZ) as Tick }] }
  const on = alongTunnel(h, METRES + from), at = { ...laid, breach: { ...b, opening: null, phase: 'crossing' as const, armed: true, actors: b.actors.map((a) => (a.pack === null ? a : { ...a, mode: 'dead' as const })), withYou: [3, 1] as unknown as BreachState['withYou'], ...more, rooms: { ...b.rooms!, below }, player: { ...b.player, at: on.at, underground: h.pen, inside: null, stance: 'walk' as const } } } as BreachAct
  const p = phoneAt(at.level, at.breach)
  return p === null ? at : { ...at, breach: { ...at.breach, player: { ...at.breach.player, yaw: Math.atan2(-(p.at.x - on.at.x), -(p.at.z - on.at.z)) } } }
}
/** So many seconds of it, E pressed at the first: what was said by whom, and every sound of the frames. */
function goes(act: BreachAct, seconds: number, use = false): { readonly act: BreachAct; readonly said: readonly number[]; readonly heard: ReadonlySet<string> } {
  let a = act
  const said: number[] = [], heard = new Set<string>()
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    const r = stepNight(a, { ...IDLE_INPUT, use: use && t < 5 })
    a = r.act
    for (const e of r.events) if (e.kind === 'manHeard') said.push(e.by)
    for (const m of breachView(a, r.events).moments ?? []) heard.add(m.cue.sound)
  }
  return { act: a, said, heard }
}

describe('a telephone in a tunnel', () => {
  it('rings on while he stands before it, and is answered with his hand', () => {
    const stood = goes(rings(0.4, 70), 20)
    expect(stood.heard.has('way.phone')).toBe(true)
    expect(usableOf(stood.act.level, stood.act.breach)?.kind).toBe('phone')
    // Gone from it for a minute, it has rung out.
    expect(phoneAt(laid.level, goes(rings(0.4, 70, {}), 1).act.breach)).not.toBeNull()
    expect(goes(rings(12, 70), 4).heard.has('way.phone')).toBe(false)
  })
  it('one of his men who has not been heard of has rung, and says so once', () => {
    const { act, said, heard } = goes(rings(0.4, 5), 8, true)
    expect(said).toEqual([3])
    expect(heard.has('still.telephone')).toBe(true)
    expect(heard.has('station.dead')).toBe(true)
    expect(phoneAt(act.level, act.breach)).toBeNull()
    expect(goes(act, 6).heard.has('way.phone')).toBe(false)
    expect(act.breach.men!.heard).toEqual([3])
  })
  it('gone from it before he has spoken, he hears nobody, and nobody is counted as heard', () => {
    const lifted = goes(rings(0.4, 5), CALL.says - 1, true).act, away = { ...lifted, breach: { ...lifted.breach, player: { ...lifted.breach.player, at: alongTunnel(h, METRES + 8).at } } }
    const r = goes(away, 6)
    expect(r.said).toEqual([])
    expect(r.act.breach.men?.heard ?? []).toEqual([])
  })
  it('where all of them have been heard, it is the place it is rung from and somebody who goes; where none is left, something', () => {
    const men = { since: laid.breach.tick, calm: laid.breach.tick, heard: [3, 1] }, others = goes(rings(0.4, 5, { men }), 8, true), none = goes(rings(0.4, 5, { withYou: [] }), 8, true)
    expect(others.said).toEqual([])
    expect(others.heard.has('way.paces')).toBe(true)
    expect(none.said).toEqual([])
    expect(none.heard.has('animal.breath')).toBe(true)
    expect(none.heard.has('way.paces')).toBe(false)
  })
})
