// R215 (2026-12-21): the quiet sends a pair. Three agent playtesters lost on the map's night heard nothing for 19 and 11
// minutes on two test parks (docs/play/night-step-41, -43: "After 358 nothing made a sound"): every pair fed where it fed
// all night and nothing brought one to a player off the short way.
import { describe, expect, it } from 'vitest'
import type { Actor, ActorAttention, BreachState } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { QUIET_SENDS } from '../../data/breach.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { distance } from '../../geom/vec2.ts'
import { actorId, packId, tickOf } from '../../ids.ts'
import { corridorBreachState, corridorLevel } from '../../../testing/levels.ts'
import { advanceGame } from '../../game.ts'
import { IDLE_INPUT } from '../../../contract/breach.ts'
import { withWay } from '../mapNight.ts'
import { nightOf } from '../../frontback/night.ts'
import { referencePark } from '../../testing/referenceParks.ts'
import { atTheDoor } from '../../testing/cut.ts'
import type { Seed } from '../../../contract/ids.ts'
import type { BreachAct, GameState } from '../../../contract/game.ts'
import { stepQuiet } from './quiet.ts'

const ASLEEP: ActorAttention = { state: 'ignoring', seconds: 0, by: null, noticed: 0 }
/** The map's night as stepQuiet reads it: a level with a way (its switch is QUIET_SENDS.afterSeconds.map). */
const MAP = { ...corridorLevel(), way: {} } as unknown as BreachLevel
const TODAY = corridorLevel()
const YOU = { x: 0, z: 0 }
const AFTER = Math.round(QUIET_SENDS.afterSeconds.map * TICK_HZ)

/** Pack `p`'s two raptors feeding round (x, 0). */
const pair = (p: number, x: number): Actor[] =>
  [0, 1].map((i) => ({ id: actorId(2 * p + i), kind: 'velociraptor', at: { x: x + i, z: 0 }, facing: 0, mode: 'feeding', timer: 0, rounds: 1, pack: packId(p), pen: null, cause: null }))

/** You at YOU, out on the crossing, the quiet's clock begun at 0 and `ticks` gone, with these actors. */
function quietFor(level: BreachLevel, ticks: number, actors: readonly Actor[], sent = 0): BreachState {
  const b = corridorBreachState(level)
  return { ...b, tick: tickOf(ticks), player: { ...b.player, at: YOU }, actors, attention: actors.map(() => ASLEEP), quiet: { since: tickOf(0), sent } }
}

describe('R215: the quiet sends a pair', () => {
  const actors = [...pair(0, 120), ...pair(1, -200)]

  it("is off on today's night: the state is as given, with no clock", () => {
    const b = { ...quietFor(TODAY, AFTER + 1, actors), quiet: undefined }
    expect(stepQuiet(TODAY, b)).toBe(b)
  })

  it('after QUIET_SENDS.afterSeconds with nothing near, rouses the nearest sleeping pair to search short of you, warning, and adds no animal', () => {
    expect(stepQuiet(MAP, quietFor(MAP, AFTER - 1, actors)).actors.every((a) => a.mode === 'feeding')).toBe(true)
    const after = stepQuiet(MAP, quietFor(MAP, AFTER, actors))
    expect(after.actors).toHaveLength(actors.length)
    const sent = after.actors.filter((a) => a.pack === packId(0))
    expect(sent.map((a) => a.mode)).toEqual(['search', 'search'])
    for (const a of sent) expect(distance(a.searchAt!, YOU)).toBeCloseTo(QUIET_SENDS.shortMetres[0]!)
    // On its own side of you, toward where it fed.
    expect(sent[0]!.searchAt!.x).toBeGreaterThan(0)
    expect(after.attention.slice(0, 2).map((x) => [x.state, x.by])).toEqual([['warning', 'shot'], ['warning', 'shot']])
    expect(after.actors.filter((a) => a.pack === packId(1)).map((a) => a.mode)).toEqual(['feeding', 'feeding'])
    expect(after.quiet).toEqual({ since: tickOf(AFTER), sent: 1 })
  })

  it('each pair sent searches nearer you than the last', () => {
    const shorts = QUIET_SENDS.shortMetres.map((_, k) => distance(stepQuiet(MAP, quietFor(MAP, AFTER, actors, k)).actors[0]!.searchAt!, YOU))
    expect(shorts.map((m) => Math.round(m))).toEqual([...QUIET_SENDS.shortMetres])
    for (let k = 1; k < shorts.length; k++) expect(shorts[k]!).toBeLessThan(shorts[k - 1]!)
  })

  it('a hunter within QUIET_SENDS.nearMetres, or anything awake to you or searching, starts the clock again', () => {
    const near = [...pair(0, QUIET_SENDS.nearMetres - 1), ...pair(1, -200)]
    expect(stepQuiet(MAP, quietFor(MAP, AFTER, near)).quiet).toEqual({ since: tickOf(AFTER), sent: 0 })
    const searching = actors.map((a) => (a.pack === packId(1) ? { ...a, mode: 'search' as const } : a))
    expect(stepQuiet(MAP, quietFor(MAP, AFTER, searching)).actors[0]!.mode).toBe('feeding')
    const awake = quietFor(MAP, AFTER, actors)
    expect(stepQuiet(MAP, { ...awake, attention: awake.attention.map((x, i) => (i === 3 ? { ...x, state: 'warning' as const, by: 'sight' as const } : x)) }).actors[0]!.mode).toBe('feeding')
  })

  it('stands still while you are in a station, and sends none there', () => {
    const b = quietFor(MAP, AFTER, actors)
    const inside = stepQuiet(MAP, { ...b, player: { ...b.player, inside: MAP.stations[0]!.cell } })
    expect(inside.quiet).toEqual({ since: tickOf(1), sent: 0 })
    expect(inside.actors.every((a) => a.mode === 'feeding')).toBe(true)
  })

  it("never sends a held pen's pair (lane/room), and sends the next nearest in its place", () => {
    const room = { hatches: [{ holder: { pack: packId(0), ring: [], roundSeconds: 1 } }] } as unknown as BreachLevel['room']
    const sent = stepQuiet({ ...MAP, room }, quietFor(MAP, AFTER, actors)).actors.filter((a) => a.mode === 'search').map((a) => a.pack)
    expect(sent).toEqual([packId(1), packId(1)])
  })
})

describe("R215 on a test park: a player stood far from every pair hears one come (night-step-41's quiet)", () => {
  it("compact, the map's night: standing where night-step-41's player was stopped, a pair comes searching within the quiet's time", () => {
    const { park, seed } = referencePark('compact')
    let s: GameState = atTheDoor(withWay(nightOf(park, seed as Seed).act, 'map'))
    while (s.act === 'breach' && s.breach.opening !== null) s = (advanceGame(s, { act: 'breach', input: IDLE_INPUT }) as { state: GameState }).state
    const act = s as BreachAct
    // The record's last place: a fenced ground at the park's west edge, 104 m and more from every pair.
    const lost = { x: 24.4, z: 332 }
    s = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: lost }, phase: 'crossing' } }
    let closest = Infinity
    for (let i = 0; i < AFTER + 40 * TICK_HZ && s.act === 'breach'; i++) {
      s = (advanceGame(s, { act: 'breach', input: IDLE_INPUT }) as { state: GameState }).state
      if (s.act !== 'breach') break
      for (const a of s.breach.actors) if (a.mode === 'search') closest = Math.min(closest, distance(a.at, lost))
    }
    expect(s.act === 'breach' && s.breach.quiet?.sent).toBe(1)
    expect(closest).toBeLessThan(QUIET_SENDS.shortMetres[0]! + 8)
  }, 60_000)
})
