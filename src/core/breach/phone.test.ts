/** 392 (playtest far-8: "it rang once more and stopped as I came ... I wanted so much that somebody be there"): a telephone of the night rings till he answers it, and one of his men, or a breath, is at the other end. */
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
/** So many seconds of it, E pressed at the first: what was said by whom, every sound of the frames, and in order what came out of the piece at his ear, each with whether it was in his ear and not on the wall. */
function goes(act: BreachAct, seconds: number, use = false): { readonly act: BreachAct; readonly said: readonly number[]; readonly heard: ReadonlySet<string>; readonly line: readonly (readonly [sound: string, atHisEar: boolean])[] } {
  let a = act
  const said: number[] = [], heard = new Set<string>(), keys = new Set<string>(), line: [string, boolean][] = []
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    const r = stepNight(a, { ...IDLE_INPUT, use: use && t < 5 })
    a = r.act
    for (const e of r.events) if (e.kind === 'manHeard') said.push(e.by)
    for (const m of breachView(a, r.events).moments ?? []) {
      heard.add(m.cue.sound)
      if (m.key.startsWith('unasked:call:') && !keys.has(m.key)) { keys.add(m.key); line.push([m.cue.sound, m.cue.at === null]) }
    }
  }
  return { act: a, said, heard, line }
}
const purr = ['still.telephone', false] as const
const heardOf = (men: readonly number[]): BreachState['men'] => ({ since: laid.breach.tick, calm: laid.breach.tick, heard: men })
/** He has gone eight metres on from it. */
const gone = (act: BreachAct): BreachAct => ({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at: alongTunnel(h, METRES + 8).at } } })

describe('a telephone in a tunnel', () => {
  it('rings on while he stands before it, and is answered with his hand', () => {
    const stood = goes(rings(0.4, 70), 20)
    expect(stood.heard.has('way.phone')).toBe(true)
    expect(usableOf(stood.act.level, stood.act.breach)?.kind).toBe('phone')
    // Gone from it for a minute, it has rung out.
    expect(phoneAt(laid.level, goes(rings(0.4, 70, {}), 1).act.breach)).not.toBeNull()
    expect(goes(rings(12, 70), 4).heard.has('way.phone')).toBe(false)
  })
  // 392 (far-8): "I wanted so much that somebody be there."
  it('one of his men who has not been heard of has rung, and says so once; and there is no breath', () => {
    const { act, said, line } = goes(rings(0.4, 5), 8, true)
    expect(said).toEqual([3])
    expect(line).toEqual([['lamp.on', false], purr, ['station.dead', false]])
    expect(act.breach.men!.heard, 'he is heard of by it').toEqual([3])
    expect(phoneAt(act.level, act.breach)).toBeNull()
    const on = goes(act, 6, true)
    expect(on.heard.has('way.phone')).toBe(false)
    expect([on.line, on.said]).toEqual([[], []])
    // One of them heard of already, it is the next.
    expect(goes(rings(0.4, 5, { men: heardOf([3]) }), 8, true).said).toEqual([1])
  })
  it('gone from it before he has spoken, he hears nobody, and nobody is counted as heard', () => {
    const r = goes(gone(goes(rings(0.4, 5), CALL.says - 1, true).act), 6)
    expect([r.said, r.line]).toEqual([[], []])
    expect(r.act.breach.men?.heard ?? []).toEqual([])
  })
  // 625 (far-11, 2026-12-27): "whoever rang has hung up. Believed. Wished for one breath on the line."
  it.each([['all of them have been heard of', { men: heardOf([3, 1]) }, [3, 1]], ['none of them is left', { withYou: [] }, []]] as const)('where %s it is one breath at his ear, the click, and the purr, and nobody says anything', (_when, more, heardBefore) => {
    const { act, said, line, heard } = goes(rings(0.4, 5, more), CALL.nobody.purrs + CALL.nobody.every + 0.5, true)
    expect(line).toEqual([['lamp.on', false], ['way.breath', true], ['station.dead', false], purr, purr])
    expect([heard.has('way.paces'), heard.has('animal.breath')], 'no steps and no animal').toEqual([false, false])
    expect(said).toEqual([])
    expect(act.breach.men?.heard ?? [], 'nobody is counted as heard of by it').toEqual(heardBefore)
    // It rings no more, and is not lifted again; the purr goes on, and nothing else comes; gone from it, he does not hear that either.
    expect(phoneAt(act.level, act.breach)).toBeNull()
    const on = goes(act, 6, true)
    expect(on.heard.has('way.phone')).toBe(false)
    expect(on.line).toEqual([purr, purr, purr])
    expect(goes(gone(act), 6).line).toEqual([])
  })
})
