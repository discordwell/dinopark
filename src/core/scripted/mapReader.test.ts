/**
 * lane/way, 2026-12-19: the map-reading scripted player (mapReader.ts). Two nights of tools/way-nights.ts never ended
 * before these held: the first-timer slid along a fence for 57 minutes (exposed, seed 1: it walked few metres and was
 * never stopped long, so no leg ever ended), and the slow player held the key through a warning's knock for 50 (compact,
 * seed 3: R81 keeps a knocked map down until the key is let go).
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed, Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { withWay } from '../breach/mapNight.ts'
import { MAP_READERS } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { FRESH_MIND, nextBreachStep, nextOpeningInput } from './breachBot.ts'
import { NIGHT_PLAYERS } from '../testing/night.ts'
import { freshWayMind, mapReading } from './mapReader.ts'

function armed(): BreachAct {
  const found = referencePark('compact')
  let act = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
  while (act.breach.opening !== null) {
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
  }
  return act
}

const later = (act: BreachAct, seconds: number): BreachAct => ({ ...act, breach: { ...act.breach, tick: (act.breach.tick + Math.round(seconds * TICK_HZ)) as Tick } })

describe('the map reader', () => {
  // Read once already, nothing new since (else every objective being new is a reason to read).
  const first = armed()
  const start = { ...first, breach: { ...first.breach, mapNight: { ...first.breach.mapNight!, readAt: first.breach.tick } } }

  it('reads again after readEverySeconds though it walked no leg and was never stopped', () => {
    const r = MAP_READERS.firstTimer
    const read = { ...freshWayMind(start.breach), readAt: start.breach.tick as number }
    expect(mapReading(later(start, r.readEverySeconds - 1), 'firstTimer', read, false).input).toBeNull()
    expect(mapReading(later(start, r.readEverySeconds), 'firstTimer', read, false).input?.map).toBe(true)
  })

  it('lets go of a knocked-down map and tries again only knockedWaitSeconds after', () => {
    const r = MAP_READERS.slow
    const knocked = { ...start, breach: { ...start.breach, map: { ...start.breach.map!, raisedSeconds: 0, knocked: true as const } } }
    const reading = { ...freshWayMind(start.breach), readingSince: start.breach.tick as number }
    const let_go = mapReading(knocked, 'slow', reading, false)
    expect(let_go.input).toBeNull()
    expect(let_go.mind.readingSince).toBe(-1)
    const clear = { ...start, breach: { ...start.breach, map: { ...start.breach.map!, knocked: undefined } } }
    expect(mapReading(later(clear, r.knockedWaitSeconds - 0.5), 'slow', let_go.mind, false).input).toBeNull()
    expect(mapReading(later(clear, r.knockedWaitSeconds), 'slow', let_go.mind, false).input).toEqual({ ...IDLE_INPUT, map: true })
  })

  it('does not walk on a circle looser than lostMetres, however long it has read (a first-timer was lost for good at R183s numbers)', () => {
    const r = MAP_READERS.firstTimer
    const reading = { ...freshWayMind(start.breach), readingSince: start.breach.tick as number }
    const at = (radiusMetres: number) => later({ ...start, breach: { ...start.breach, map: { ...start.breach.map!, raisedSeconds: r.readMostSeconds + 1, circle: { at: start.breach.player.at, radiusMetres } } } }, r.readMostSeconds + 1)
    expect(mapReading(at(r.lostMetres + 1), 'firstTimer', reading, false).input?.map).toBe(true)
    expect(mapReading(at(r.lostMetres), 'firstTimer', reading, false).mind.readingSince).toBe(-1)
  })

  it("R183 (1): lets go of the map its own reaction time after a growl, and does not raise it into one just heard", () => {
    const reading = { ...freshWayMind(start.breach), readingSince: start.breach.tick as number }
    const up = { ...start, breach: { ...start.breach, map: { ...start.breach.map!, raisedSeconds: 1, circle: { at: start.breach.player.at, radiusMetres: 40 } } } }
    const growled = { ...up, breach: { ...up.breach, actors: up.breach.actors.map((a, i) => (i === 0 ? { ...a, toldAt: up.breach.tick, at: { x: up.breach.player.at.x + 10, z: up.breach.player.at.z } } : a)) } }
    const reaction = 1.2
    expect(mapReading(later(growled, reaction - 0.1), 'firstTimer', reading, false, reaction).input?.map).toBe(true)
    const let_go = mapReading(later(growled, reaction), 'firstTimer', reading, false, reaction)
    expect(let_go.input).toBeNull()
    expect(let_go.mind.readingSince).toBe(-1)
    const due = { ...freshWayMind(start.breach), readAt: -1 }
    expect(mapReading(later(growled, 1), 'firstTimer', due, false, reaction).input).toBeNull()
    expect(mapReading(later(up, 10), 'firstTimer', due, false, reaction).input?.map).toBe(true)
  })

  it('reads through a growl that stands (compact 3, skilled: the big one stood on it striking for 40 minutes, unable to land, and it never read again)', () => {
    const r = MAP_READERS.skilled
    const due = { ...freshWayMind(start.breach), readAt: -1 }
    const p = start.breach.player.at
    const near = { ...start, breach: { ...start.breach, headline: { ...start.breach.headline, at: { x: p.x + 1, z: p.z }, toldAt: start.breach.tick } } }
    expect(mapReading(later(near, r.knockedWaitSeconds / 2), 'skilled', due, false, 0).input).toBeNull()
    const reading = mapReading(later(near, r.knockedWaitSeconds), 'skilled', due, false, 0)
    expect(reading.input?.map).toBe(true)
    // ...and does not let go for that old growl.
    expect(mapReading(later(near, r.knockedWaitSeconds + 1), 'skilled', reading.mind, false, 0).input?.map).toBe(true)
    // A growl from beyond earshot is not heard.
    const far = { ...near, breach: { ...near.breach, headline: { ...near.breach.headline, at: { x: p.x + 200, z: p.z } } } }
    expect(mapReading(later(far, 0.1), 'skilled', due, false, 0).input?.map).toBe(true)
  })

  it('with an animal at it, moves by what it sees, not by its belief (exposed 1 and 3, the first-timer spun 38 minutes beside a crouched raptor)', () => {
    const p = start.breach.player
    const raptor = { ...start.breach.actors[0]!, at: { x: p.at.x + 5, z: p.at.z }, mode: 'crouch' as const, rounds: 1 }
    const near = { ...start, breach: { ...start.breach, rounds: 0, actors: [raptor, ...start.breach.actors.slice(1)] } }
    const read = { ...freshWayMind(near.breach), readAt: near.breach.tick as number }
    const sure = nextBreachStep(near, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', { ...FRESH_MIND, way: read })
    const lost = nextBreachStep(near, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', { ...FRESH_MIND, way: { ...read, offset: { x: 40, z: -30 }, yawOff: 1.2 } })
    expect(lost.input).toEqual(sure.input)
  })

  // Round three, step 2 (tools/way-nights.ts, exposed 4, skilled): every step that answered before the map's reading (there
  // underground; here the shelter's choice, the simplest to stage) dropped its sense of place: the job it chose and its
  // belief went, so it turned for another job and knew where it stood without reading: 631 m walked toward a job 208 m off.
  it('keeps the job it chose and its belief through a step that answers before the reading', () => {
    const elsewhere = { ...start, breach: { ...start.breach, phase: 'atStrongpoint' as const } }
    const way = { ...freshWayMind(elsewhere.breach), offset: { x: 12, z: -7 }, aim: start.level.relays[0]!.cell }
    expect(nextBreachStep(elsewhere, NIGHT_PLAYERS.skilled, 'escape', 'skilled', { ...FRESH_MIND, way }).mind.way).toEqual(way)
  })
})
