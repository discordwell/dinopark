// R215 (2026-12-21): the quiet sends a pair. Three agent playtesters lost on the map's night heard nothing for 19 and 11
// minutes on two test parks (notes/play/night-step-41, -43: "After 358 nothing made a sound"): every pair fed where it fed
// all night and nothing brought one to a player off the short way.
import { describe, expect, it } from 'vitest'
import type { Actor, ActorAttention, AnimalTickInput, BreachState } from '../../../contract/breach.ts'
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
import { referencePark, type ReferenceParkName } from '../../testing/referenceParks.ts'
import { atTheDoor } from '../../testing/cut.ts'
import type { Seed } from '../../../contract/ids.ts'
import type { BreachAct, GameState } from '../../../contract/game.ts'
import { stepQuiet } from './quiet.ts'
import { stepAnimals } from './step.ts'

const ASLEEP: ActorAttention = { state: 'ignoring', seconds: 0, by: null, noticed: 0 }
/** The map's night as stepQuiet reads it: a level with a way (its switch is QUIET_SENDS.afterSeconds.map). */
const MAP = { ...corridorLevel(), way: {} } as unknown as BreachLevel
const TODAY = corridorLevel()
const YOU = { x: 60, z: 400 }
const AFTER = Math.round(QUIET_SENDS.afterSeconds.map * TICK_HZ)

/** Pack `p`'s two raptors feeding `metres` east of you. */
const pair = (p: number, metres: number): Actor[] =>
  [0, 1].map((i) => ({ id: actorId(2 * p + i), kind: 'velociraptor', at: { x: YOU.x + metres + i, z: YOU.z }, facing: 0, mode: 'feeding', timer: 0, rounds: 1, pack: packId(p), pen: null, cause: null }))

/** You at YOU, out on the crossing, the quiet's clock begun at 0 and `ticks` gone, with these actors. */
function quietFor(level: BreachLevel, ticks: number, actors: readonly Actor[], sent = 0): BreachState {
  const b = corridorBreachState(level)
  return { ...b, tick: tickOf(ticks), player: { ...b.player, at: YOU }, actors, attention: actors.map(() => ASLEEP), quiet: { since: tickOf(0), sent } }
}

describe('R215: the quiet sends a pair', () => {
  const actors = [...pair(0, 120), ...pair(1, 200)]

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
    // Where its way to you first comes that near: within a nav cell of it.
    for (const a of sent) expect(Math.abs(distance(a.searchAt!, YOU) - QUIET_SENDS.shortMetres[0]!)).toBeLessThan(1.5)
    // On its own side of you, toward where it fed.
    expect(sent[0]!.searchAt!.x).toBeGreaterThan(YOU.x)
    expect(after.attention.slice(0, 2).map((x) => [x.state, x.by])).toEqual([['warning', 'shot'], ['warning', 'shot']])
    expect(after.actors.filter((a) => a.pack === packId(1)).map((a) => a.mode)).toEqual(['feeding', 'feeding'])
    expect(after.quiet).toEqual({ since: tickOf(AFTER), sent: 1 })
  })

  it('each pair sent searches nearer you than the last', () => {
    const shorts = QUIET_SENDS.shortMetres.map((_, k) => distance(stepQuiet(MAP, quietFor(MAP, AFTER, actors, k)).actors[0]!.searchAt!, YOU))
    shorts.forEach((m, k) => expect(Math.abs(m - QUIET_SENDS.shortMetres[k]!)).toBeLessThan(1.5))
    for (let k = 1; k < shorts.length; k++) expect(shorts[k]!).toBeLessThan(shorts[k - 1]!)
  })

  it('a hunter within QUIET_SENDS.nearMetres, or anything awake to you or searching, starts the clock again', () => {
    const near = [...pair(0, QUIET_SENDS.nearMetres - 1), ...pair(1, 200)]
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
    const rooms = [{ ways: [], pens: [{ holder: { pack: packId(0), ring: [], roundSeconds: 1 } }] }] as unknown as NonNullable<BreachLevel['rooms']>
    const sent = stepQuiet({ ...MAP, rooms }, quietFor(MAP, AFTER, actors)).actors.filter((a) => a.mode === 'search').map((a) => a.pack)
    expect(sent).toEqual([packId(1), packId(1)])
  })
})

/** A test park's map's night, out of the door. */
function outside(park: ReferenceParkName): BreachAct {
  const found = referencePark(park)
  let s: GameState = atTheDoor(withWay(nightOf(found.park, found.seed as Seed).act, 'map'))
  while (s.act === 'breach' && s.breach.opening !== null) s = (advanceGame(s, { act: 'breach', input: IDLE_INPUT }) as { state: GameState }).state
  return s as BreachAct
}

describe('R215: a pair sent far finds its way', () => {
  // Routed from site cell to site cell, 51 of 807 walks between these parks' packs and places stood jammed on the way (39 of
  // 221 on compact), and two of the four pairs sent when night-step-41's steps were played again (2026-12-21). These did.
  const JAMMED = { compact: [[30, 436, 356, 29], [211, 396, 524, 389], [151, 204, 5, 413]], sprawling: [[422, 380, 180, 417], [14, 72, 348, 382]], exposed: [[254, 58, 533, 77], [340, 180, 692, 341]] } as const
  for (const park of ['compact', 'sprawling', 'exposed'] as const) {
    it(`${park}: there, past what stood in its way, and home`, () => {
      const act = outside(park)
      const { level } = act
      for (const [x, z, toX, toZ] of JAMMED[park]) {
        const to = { x: toX, z: toZ }
        const pack = act.breach.actors.filter((a) => a.pack !== null).reduce((n, a) => (distance(a.at, { x, z }) < distance(n.at, { x, z }) ? a : n)).pack
        const ids = act.breach.actors.filter((a) => a.pack === pack).map((a) => a.id)
        const home = act.breach.actors[ids[0]!]!.at
        const actors = act.breach.actors.map((a): Actor => (a.pack === pack ? { ...a, mode: 'search', timer: 100, searchAt: to, sent: to } : a))
        const attention = actors.map((a): ActorAttention => (a.pack === pack ? { state: 'warning', seconds: 0, by: 'shot', noticed: 0 } : ASLEEP))
        let nearest = Infinity
        let input: AnimalTickInput = { tick: act.breach.tick, player: { ...act.breach.player, at: { x: -5000, z: -5000 } }, shotFrom: null, shotHit: null, noises: [], actors, attention, headline: act.breach.headline, walkedCells: 0, doorGrace: false, lit: false }
        for (let t = 0; t < 200 * TICK_HZ; t++) {
          const r = stepAnimals(level, { ...input, tick: tickOf((act.breach.tick as number) + t) })
          input = { ...input, actors: r.actors, attention: r.attention, headline: r.headline }
          for (const id of ids) if (r.actors[id]!.mode === 'search') nearest = Math.min(nearest, distance(r.actors[id]!.at, to))
          if (ids.every((id) => r.actors[id]!.mode === 'feeding' && r.actors[id]!.sent === undefined)) break
        }
        expect(nearest, `${x},${z} to ${toX},${toZ}`).toBeLessThan(8)
        expect(distance(input.actors[ids[0]!]!.at, home), `home from ${toX},${toZ}`).toBeLessThan(20)
      }
    }, 240_000)
  }

  it("the way is found a little a tick before it is wanted, and the state is the one it would be had it not been", () => {
    const { level, breach } = outside('compact')
    const at = { x: 24.4, z: 332 }
    const begin = (breach.tick as number) - AFTER + Math.round(QUIET_SENDS.aheadSeconds * TICK_HZ)
    let b: BreachState = { ...breach, phase: 'crossing', player: { ...breach.player, at }, quiet: { since: tickOf(begin), sent: 0 } }
    // You walk on in those seconds: it is sent to where you stood as they began.
    for (let t = 0; b.quiet!.sent === 0 && t <= QUIET_SENDS.aheadSeconds * TICK_HZ + 1; t++) b = stepQuiet(level, { ...b, tick: tickOf((breach.tick as number) + t), player: { ...b.player, at: { x: at.x, z: at.z - t * 0.1 } } })
    expect(b.quiet).toEqual({ since: b.tick, sent: 1 })
    const sent = b.actors.filter((a) => a.sent !== undefined)
    expect(sent).toHaveLength(2)
    for (const a of sent) expect(a.sent).toEqual(at)
    const whole = stepQuiet({ ...level }, { ...b, actors: breach.actors, attention: breach.attention, quiet: { since: tickOf((b.tick as number) - AFTER), sent: 0, toward: at } })
    expect(whole.actors).toEqual(b.actors)
  }, 60_000)
})
