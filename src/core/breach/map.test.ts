/**
 * R42, R56: the map. Picked up at the door; held up without a break, a circle shows after about three
 * seconds and closes in on you; what differs from the park as built is written on it in blue ink the
 * first time it is within sight: within two cells with nothing blocking sight, or beside it.
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Collider } from '../geom/shapes.ts'
import { MAP } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { seedOf } from '../ids.ts'
import { corridorBreachState, corridorLevel, corridorPoint, corridorWithAnimal } from '../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { playOpening } from '../../testing/opening.ts'
import { advanceBreach } from '../acts/breach.ts'
import { startBreach } from './start.ts'
import { withWay } from './mapNight.ts'
import { nightLost } from './hits.ts'
import { spawnActors } from './animals/spawn.ts'
import { IGNORING } from './animals/step.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const risk = riskOf(PLANS.THRILL_SEEKER)

function actAt(level: BreachLevel, x: number, y: number, over: Partial<BreachState> = {}): BreachAct {
  const b = corridorBreachState(level)
  return { version: 1, seed: seedOf(1), act: 'breach', park, risk, level, breach: { ...b, player: { ...b.player, at: corridorPoint(x, y) }, ...over } }
}

function play(act: BreachAct, ticks: number, input: FirstPersonInput = IDLE_INPUT): BreachAct {
  let a = act
  for (let i = 0; i < ticks; i++) {
    const r = advanceBreach(a, input)
    if (!r.ok || r.state.act !== 'breach') throw new Error('the breach stopped')
    a = r.state
  }
  return a
}

const raised: FirstPersonInput = { ...IDLE_INPUT, map: true }
const kinds = (a: BreachAct) => a.breach.map?.notes.map((n) => `${n.kind}@${n.at}`) ?? []
/** The relays' notes only: the corridor's headline pen (8-12, 3-7) is a fence down seen from row 8 and 9. */
const relays = (a: BreachAct) => kinds(a).filter((k) => k.startsWith('relay'))

describe('R42, R56: the map', () => {
  test('you have no map until you pick it up at the door; then it shows the command center broken into', () => {
    const level = corridorLevel()
    const start: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }
    expect(start.breach.map).toBeNull()
    const out = playOpening(start).act
    expect(out.breach.opening).toBeNull()
    expect(out.breach.map?.notes[0]).toMatchObject({ kind: 'brokenIn', at: level.bunker })
  })

  test('held up without a break, the circle shows after about three seconds and closes in on you; lowered, it is gone', () => {
    const act = actAt(corridorLevel(), 7, 10)
    const early = play(act, Math.round(MAP.circleAfterSeconds * TICK_HZ) - 3, raised)
    expect(early.breach.map?.circle).toBeNull()
    const shown = play(early, 4, raised)
    expect(shown.breach.map?.circle?.at).toEqual(shown.breach.player.at)
    expect(shown.breach.map?.circle?.radiusMetres).toBeCloseTo(MAP.circleStartMetres, -1)
    const closed = play(shown, Math.round(MAP.circleCloseSeconds * TICK_HZ) + 1, raised)
    expect(closed.breach.map?.circle?.radiusMetres).toBeCloseTo(MAP.circleEndMetres, 5)
    const down = play(closed, 1)
    expect(down.breach.map).toMatchObject({ raisedSeconds: 0, circle: null })
    // A break starts the count again.
    expect(play(down, Math.round(MAP.circleAfterSeconds * TICK_HZ) - 3, raised).breach.map?.circle).toBeNull()
  })

  test('asked by look: the map says it has been held once after the opening, and not before', () => {
    const act = actAt(corridorLevel(), 7, 10)
    expect(act.breach.map?.heldOnce).toBeUndefined()
    expect(play(act, 3).breach.map?.heldOnce).toBeUndefined()
    const once = play(play(act, 2, raised), 3)
    expect(once.breach.map?.heldOnce).toBe(true)
  })

  test('R81: a warning near you knocks the map down, and it stays down until you let go of the key', () => {
    const level = corridorLevel()
    const raptors: BreachLevel = { ...level, packs: level.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
    const b = corridorBreachState(raptors)
    const actors = spawnActors(raptors)
    const pack = actors[0]!
    const act: BreachAct = { ...actAt(raptors, 7, 10), breach: { ...b, actors, attention: actors.map(() => IGNORING), player: { ...b.player, at: { x: pack.at.x, z: pack.at.z + 8 } } } }
    let a = act
    let knockedAt = -1
    for (let i = 0; i < 4 * TICK_HZ && knockedAt < 0; i++) {
      const before = a.breach.attention.some((x) => x.state === 'warning')
      a = play(a, 1, raised)
      if (!before && a.breach.attention.some((x) => x.state === 'warning')) knockedAt = i
    }
    expect(knockedAt).toBeGreaterThan(0)
    expect(a.breach.map?.raisedSeconds).toBe(0)
    expect(a.breach.map?.knocked).toBe(true)
    expect(play(a, 10, raised).breach.map?.raisedSeconds).toBe(0)
    const again = play(play(a, 1), 2, raised)
    expect(again.breach.map?.raisedSeconds).toBeGreaterThan(0)
    expect(again.breach.map?.knocked).toBeUndefined()
  })

  test("R183 (1): under the map's night the warning no longer knocks the map down; the hurt does", () => {
    const level = corridorLevel()
    const raptors: BreachLevel = { ...level, packs: level.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
    const b = corridorBreachState(raptors)
    const actors = spawnActors(raptors)
    const pack = actors[0]!
    const act = withWay({ ...actAt(raptors, 7, 10), breach: { ...b, actors, attention: actors.map(() => IGNORING), player: { ...b.player, at: { x: pack.at.x, z: pack.at.z + 8 } } } }, 'map')
    let a = act
    let warnedAt = -1
    let hurtAt = -1
    for (let i = 0; i < 30 * TICK_HZ && hurtAt < 0; i++) {
      const r = advanceBreach(a, raised)
      if (!r.ok || r.state.act !== 'breach') throw new Error('the breach stopped')
      if (warnedAt < 0 && r.state.breach.attention.some((x) => x.state === 'warning')) warnedAt = i
      if (r.events.some((e) => e.kind === 'hurt' || e.kind === 'hit')) hurtAt = i
      // Until it lands, the map stays up through the warning.
      if (hurtAt < 0) expect(r.state.breach.map?.knocked).toBeUndefined()
      a = r.state
    }
    expect(warnedAt).toBeGreaterThan(0)
    expect(hurtAt).toBeGreaterThan(warnedAt)
    expect(a.breach.map?.raisedSeconds).toBe(0)
    expect(a.breach.map?.knocked).toBe(true)
  })

  test('a dead relay is noted when you first come within sight of it, not from farther', () => {
    const level = corridorLevel()
    expect(relays(play(actAt(level, 7, 10), 1))).toEqual([])
    expect(relays(play(actAt(level, 11, 9), 1))).toEqual([`relayDead@${cell(12, 10)}`])
  })

  test('a wall between hides it, unless you stand beside it', () => {
    const base = corridorLevel()
    const m = base.cellWorldMetres
    // A wall from (12, 9) to (12, 10)'s west edge, between (11, 9) and the relay at (12, 10).
    const wall: Collider = { id: 'w', shape: { kind: 'box', min: { x: 12 * m - 1, z: 8 * m }, max: { x: 12 * m, z: 10 * m + 1 } }, blocksMove: false, blocksSight: true }
    const level: BreachLevel = { ...base, geometry: { ...base.geometry, colliders: [wall] } }
    expect(relays(play(actAt(level, 11, 9), 1))).toEqual([])
    expect(relays(play(actAt(level, 12, 9), 1))).toEqual([`relayDead@${cell(12, 10)}`])
  })

  test('a relay you turn on is noted as restored', () => {
    const level = corridorLevel()
    const on = play(actAt(level, 12, 10, { actors: [], attention: [] }), 46 * TICK_HZ, { ...IDLE_INPUT, use: true })
    expect(on.breach.relaysOn[0]).toBe(true)
    expect(relays(on)).toEqual([`relayDead@${cell(12, 10)}`, `relayRestored@${cell(12, 10)}`])
  })

  test('a loose animal\'s pen is noted as a fence down when you come beside it', () => {
    const level = corridorWithAnimal('triceratops', 'loose')
    const pen = level.animals.find((a) => a.species === 'triceratops')
    const seen = play(actAt(level, 19, 12, { actors: [], attention: [] }), 1)
    expect(seen.breach.map?.notes).toContainEqual(expect.objectContaining({ kind: 'fenceDown', at: pen?.cells[0] }))
  })

  test('the notes stay through a lost night; the map comes back down', () => {
    const level = corridorLevel()
    const noted = play(actAt(level, 11, 9), 2, raised)
    expect(kinds(noted)).toHaveLength(2)
    const back = nightLost(noted.breach, level)
    expect(back.map?.notes).toEqual(noted.breach.map?.notes)
    expect(back.map?.raisedSeconds).toBe(0)
  })
})
