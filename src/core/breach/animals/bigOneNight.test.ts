// R219 to R221 (2026-12-22): the opening's animal is about on the map's night, answers each sensor, crosses the way ahead
// and hunts the walk to the gate. Three agent playtesters met it in the first minute and never again (notes/play/night-step-51
// to -53: "It never came. I waited for it all night."): on compact it stood in its pen 300 m and more from every sensor,
// and two of the three test parks had none though a triceratops was loose on each.
import { describe, expect, it } from 'vitest'
import type { AnimalTickInput, BigHunt, BreachState, HeadlineState } from '../../../contract/breach.ts'
import { IDLE_INPUT } from '../../../contract/breach.ts'
import type { BreachAct, GameState } from '../../../contract/game.ts'
import type { Seed } from '../../../contract/ids.ts'
import { BIG_ONE_NIGHT as N, HUNTER_SIGHT } from '../../data/animals.ts'
import { MAP_LIE } from '../../data/mapNight.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { SPECIES } from '../../data/species.ts'
import { nightOf } from '../../frontback/night.ts'
import { advanceGame } from '../../game.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import { cellOfWorld, tickOf } from '../../ids.ts'
import { atTheDoor } from '../../testing/cut.ts'
import { REFERENCE_PARK_NAMES, referencePark, type ReferenceParkName } from '../../testing/referenceParks.ts'
import { withWay } from '../mapNight.ts'
import { doorRelaysOf, wayOut } from '../power.ts'
import { inLampLight } from '../wayLamps.ts'
import { breachView } from '../../view/firstPersonView.ts'
import { bigOneStirs, stepBigOne } from './bigOneNight.ts'
import { indexInPack } from './spawn.ts'
import { stepAnimals } from './step.ts'

const nights = new Map<string, BreachAct>()
/** A test park's night at the door, today's or the map's, its opening behind it. */
function night(name: ReferenceParkName, way: 'map' | undefined): BreachAct {
  const key = `${name}:${way}`
  const kept = nights.get(key)
  if (kept) return kept
  const { seed, park } = referencePark(name)
  const act = withWay(atTheDoor(nightOf(park, seed as Seed).act), way)
  nights.set(key, act)
  return act
}
/** The same past the opening, on the crossing, with these sensors done. */
function crossing(act: BreachAct, done: number): BreachState {
  const on = new Set(doorRelaysOf(act.level).slice(0, done))
  return { ...act.breach, opening: null, phase: 'crossing', relaysOn: act.level.relays.map((r) => on.has(r.id)) }
}
const boxOf = (act: BreachAct, k: number): Vec2 => act.level.relays.find((r) => r.id === doorRelaysOf(act.level)[k])!.box
const hunting = (at: Vec2, hunt: Partial<BigHunt> & Pick<BigHunt, 'leg'>): HeadlineState => ({ phase: 'called', at, facing: 0, unseenFor: 0, goal: at, hunt: { sensors: 0, crossed: 0, since: tickOf(0), ...hunt } })

describe("R221: the map's night's big one is the park's own largest animal out, and the opening's", () => {
  it.each(REFERENCE_PARK_NAMES)('%s', (name) => {
    const { level, breach } = night(name, 'map')
    const big = level.bigOne!
    expect(level.animals.find((a) => a.pen === big.pen)?.species).toBe(big.species)
    expect(SPECIES[big.species].breach.role.kind).toBe('large')
    expect(level.opening.pair.large).toBe(big.species)
    // It is out as itself, not also as one of the loose animals.
    expect(breach.actors.some((a) => a.pen === big.pen)).toBe(false)
    expect(breach.attention).toHaveLength(breach.actors.length)
    // Each pack's animals keep their own places in it, though the big one is not the headline.
    for (const pack of level.packs) expect(breach.actors.filter((a) => a.pack === pack.id).map((a) => indexInPack(level, a))).toEqual(Array.from({ length: pack.count }, (_, i) => i))
  })

  it("leaves today's night as it was", () => {
    expect(night('sprawling', undefined).level.bigOne).toBeUndefined()
    expect(night('sprawling', undefined).level.opening.pair.large).toBe('velociraptor')
    const b = crossing(night('compact', undefined), 1)
    expect(stepBigOne(night('compact', undefined).level, b, [])).toBe(b)
  })
})

describe('R219: it is about, and answers each sensor', () => {
  const act = night('compact', 'map')

  it('calls once for each sensor done, however far off, and not for a lever that is none; charging it hears nothing', () => {
    const far = { ...crossing(act, 1), headline: hunting({ x: 700, z: 20 }, { leg: 'about' }) }
    const heard = bigOneStirs(act.level, far, 1)
    expect(heard.events).toEqual([{ kind: 'bigOneCalls', from: { x: 700, z: 20 } }])
    expect(bigOneStirs(act.level, { ...far, headline: heard.headline }, 1).events).toEqual([])
    expect(bigOneStirs(act.level, { ...far, headline: heard.headline }, 2).events).toHaveLength(1)
    expect(bigOneStirs(act.level, { ...far, headline: { ...far.headline, phase: 'striking' } }, 2).events).toEqual([])
  })

  it('passing by, it charges only one that comes near it; hunting, whatever it sees', () => {
    const b = crossing(act, 1)
    const at = act.level.way!.checkpoint.back!.at
    const gap = (N.passingSightMetres + HUNTER_SIGHT.darkMetres) / 2
    const near = { x: at.x, z: at.z + gap }
    const seen = (leg: BigHunt['leg'], from: Vec2): string => {
      const player = { ...b.player, at, inside: null, underground: null, stance: 'walk' as const }
      const input: AnimalTickInput = { tick: tickOf(10), player, shotFrom: null, shotHit: null, noises: [], actors: [], attention: [], headline: hunting(from, { leg }), walkedCells: 0, doorGrace: false, lit: false }
      return stepAnimals({ ...act.level, geometry: { ...act.level.geometry, colliders: [] } }, input).headline.phase
    }
    expect(['about', 'waits', 'crosses'].map((leg) => seen(leg as BigHunt['leg'], near))).toEqual(['called', 'called', 'called'])
    expect(seen('crosses', { x: at.x, z: at.z + N.passingSightMetres - 1 })).toBe('striking')
    expect(seen('comes', near)).toBe('striking')
  })
})

describe('R219: between the sensors it does not wait for you', () => {
  // The skilled scripted player's night on sprawling, seed 3, never ended: in a refuge beside the second sensor, it stood
  // within 40 m of the door and paced there for 37 minutes, turning aside from its own way each time it set out.
  it('one in a refuge is soon left alone', () => {
    const act = night('sprawling', 'map')
    const done = 2
    // Where that player stood, and where it was as it first turned aside.
    const you = { x: 251.7, z: 248.6 }
    const refuge = act.level.stations.find((s) => s.cell === cellOfWorld(you, act.level.cellWorldMetres))!
    let b: BreachState = { ...crossing(act, 0), relaysOn: act.level.relays.map((r) => r.id === 1 || r.id === 3), actors: [], attention: [], headline: hunting({ x: 225, z: 264 }, { leg: 'about', sensors: done }) }
    b = { ...b, player: { ...b.player, at: you, inside: refuge.cell, underground: null } }
    let near = 0
    for (let i = 0; i < 180 * TICK_HZ; i++) {
      b = { ...b, tick: tickOf(b.tick + 1) }
      const { headline } = stepAnimals(act.level, { tick: b.tick, player: b.player, shotFrom: null, shotHit: null, noises: [], actors: [], attention: [], headline: b.headline, walkedCells: 0, doorGrace: false, lit: false })
      b = stepBigOne(act.level, { ...b, headline }, [])
      if (distance(b.headline.at, you) <= N.nearMetres) near++
    }
    expect(near / TICK_HZ).toBeLessThan(40)
  })
})

describe('R220: after the last sensor it hunts the walk to the gate', () => {
  // Seen on the real screen, compact, 2026-12-22: crouched on black grass 36 m off it, the player was "in the light", for
  // a lamp stood somewhere in that 24 m cell.
  it('finds you by the light the picture shows: 18 m in the dark, 36 in a lamp’s pool; a lamp’s far corner of a cell is dark', () => {
    const act = night('compact', 'map')
    const b = crossing(act, doorRelaysOf(act.level).length)
    const you = { x: 300, z: 240 }
    const phase = (gap: number, inLight: boolean): string => {
      const player = { ...b.player, at: you, inside: null, underground: null, stance: 'walk' as const }
      const input: AnimalTickInput = { tick: tickOf(10), player, shotFrom: null, shotHit: null, noises: [], actors: [], attention: [], headline: hunting({ x: you.x, z: you.z + gap }, { leg: 'comes' }), walkedCells: 0, doorGrace: false, lit: true, inLight: () => inLight }
      return stepAnimals({ ...act.level, geometry: { ...act.level.geometry, colliders: [] } }, input).headline.phase
    }
    expect([phase(30, true), phase(30, false), phase(17, false)]).toEqual(['striking', 'called', 'striking'])
  })

  it('the light it goes by is the lamps the view draws burning, at every place round the last sensor', () => {
    const act = night('compact', 'map')
    const b = crossing(act, doorRelaysOf(act.level).length)
    const { x, z } = boxOf(act, doorRelaysOf(act.level).length - 1)
    let lit = 0
    let dark = 0
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
      const at = { x: x + i * 6, z: z + j * 6 }
      const drawn = breachView({ ...act, breach: { ...b, player: { ...b.player, at, inside: null, underground: null } } }, []).lamps.some((l) => l.on && distance({ x: l.at.x, z: l.at.z }, at) <= N.lampMetres)
      expect(inLampLight(act.level, act.park, b.relaysOn, at, N.lampMetres), `${at.x},${at.z}`).toBe(drawn)
      if (drawn) lit++
      else dark++
    }
    expect(Math.min(lit, dark)).toBeGreaterThan(5)
  })

  /** The night's big one stepped alone for `seconds`, the player standing at `you` out of its sight (in a refuge): where it stood, and each errand. */
  function hunts(name: ReferenceParkName, from: Vec2, seconds: number): { legs: string[]; stood: Vec2[]; nearest: number } {
    const act = night(name, 'map')
    const k = doorRelaysOf(act.level).length
    const you = boxOf(act, k - 1)
    let b: BreachState = { ...crossing(act, k), actors: [], attention: [], headline: hunting(from, { leg: 'about', sensors: k, crossed: k }) }
    b = { ...b, player: { ...b.player, at: you, inside: act.level.stations[0]!.cell, underground: null } }
    const legs: string[] = []
    const stood: Vec2[] = []
    let nearest = Infinity
    for (let i = 0; i < seconds * TICK_HZ; i++) {
      b = { ...b, tick: tickOf(b.tick + 1) }
      const { headline } = stepAnimals(act.level, { tick: b.tick, player: b.player, shotFrom: null, shotHit: null, noises: [], actors: [], attention: [], headline: b.headline, walkedCells: 0, doorGrace: false, lit: false })
      b = stepBigOne(act.level, { ...b, headline }, [])
      const hunt = b.headline.hunt!
      if (legs.at(-1) !== hunt.leg) legs.push(hunt.leg)
      if (hunt.until !== undefined) stood.push(b.headline.at)
      nearest = Math.min(nearest, distance(b.headline.at, you))
    }
    return { legs, stood, nearest }
  }

  it.each(REFERENCE_PARK_NAMES)('%s: it comes near where you were, again and again, and never stands in the gate’s way', (name) => {
    const act = night(name, 'map')
    const gate = wayOut(act.level)
    const you = boxOf(act, doorRelaysOf(act.level).length - 1)
    // From a place on the way to the gate, where it waits for the last horn, and from the far side of you.
    for (const share of [0.6, -0.4]) {
      const from = { x: Math.max(10, Math.min(710, you.x + (gate.x - you.x) * share)), z: Math.max(10, Math.min(470, you.z + (gate.z - you.z) * share)) }
      const { legs, stood, nearest } = hunts(name, from, 120)
      expect(legs).toContain('comes')
      expect(legs).toContain('looks')
      expect(nearest).toBeLessThanOrEqual(N.hunts.shortMetres * 2)
      for (const p of stood) expect(distance(p, act.level.way!.town.gate.at)).toBeGreaterThan(N.hunts.gateMetres / 2)
    }
  })

  // Played on the real screen, compact, 2026-12-22: crouched in the dark it went by 19 m off, looked round and found nothing;
  // then it came straight to where the player had crept on to, for it was told where he was.
  it('goes by what it hears: one who creeps by it is not followed, one who walks upright is', () => {
    const act = night('compact', 'map')
    const k = doorRelaysOf(act.level).length
    const heard = boxOf(act, k - 1)
    const crept = { x: heard.x + 40, z: heard.z }
    const base = crossing(act, k)
    const looked: BreachState = {
      ...base, tick: tickOf(base.tick + 100), player: { ...base.player, at: crept, inside: null, underground: null, stance: 'crouch' },
      headline: hunting({ x: heard.x + 14, z: heard.z }, { leg: 'looks', sensors: k, crossed: k, heard, until: tickOf(base.tick + 100) }),
    }
    const near = (b: BreachState): Vec2 => b.headline.hunt!.you!
    expect(distance(near(stepBigOne(act.level, looked, [])), heard)).toBeLessThanOrEqual(N.hunts.shortMetres + 6)
    expect(distance(near(stepBigOne(act.level, looked, [{ kind: 'footstep', stance: 'walk' }])), crept)).toBeLessThanOrEqual(N.hunts.shortMetres + 6)
  })

  // Seen on the real screen, compact, 2026-12-22: turned by three rounds it stood where it was for its minute's rest, a
  // tyrannosaur two metres off doing nothing; and so it did over a player it had just bitten.
  it('turned, or having bitten, it goes off at once, and hears no sensor for its minute', () => {
    const act = night('compact', 'map')
    const b = crossing(act, 1)
    const rest = tickOf(b.tick + 60 * TICK_HZ)
    const at = { x: 300, z: 240 }
    const { goal: _g, ...was } = hunting(at, { leg: 'comes', sensors: 1 })
    const turned: BreachState = { ...b, headline: { ...was, phase: 'away', until: rest, turnedAt: b.tick } }
    const off = stepBigOne(act.level, turned, [])
    const { headline } = stepAnimals(act.level, { tick: tickOf(b.tick + 1), player: b.player, shotFrom: null, shotHit: null, noises: [], actors: [], attention: [], headline: off.headline, walkedCells: 0, doorGrace: false, lit: false })
    expect(distance(headline.at, at)).toBeGreaterThan(0.1)
    expect(bigOneStirs(act.level, { ...off, headline }, 2).events).toEqual([])
    expect(bigOneStirs(act.level, { ...off, tick: rest, headline }, 2).events).toHaveLength(1)
  })

  it('the open gate ends the night with it charging at your back', () => {
    const act = night('compact', 'map')
    const gate = act.level.way!.town.gate.at
    const b = crossing(act, doorRelaysOf(act.level).length)
    const tick = tickOf(100 * TICK_HZ)
    let state: GameState = { ...act, breach: { ...b, tick, armed: true, map: { raisedSeconds: 0, circle: null, notes: [] }, player: { ...b.player, at: { ...gate }, inside: null, underground: null }, mapNight: { ...b.mapNight!, armedAt: tickOf(0), gateOpens: tickOf(tick - (MAP_LIE.gateOpenSeconds + 1) * TICK_HZ) }, headline: { phase: 'striking', at: { x: gate.x, z: gate.z - 6 }, facing: Math.PI, unseenFor: 0, hits: 0 } } }
    // At once, or as the gate shuts behind you; nothing of it reaches you.
    const struck: string[] = []
    for (let i = 0; i < 8 * TICK_HZ && state.act === 'breach'; i++) {
      const next = advanceGame(state, { act: 'breach', input: IDLE_INPUT })
      if (!next.ok) throw new Error(JSON.stringify(next.refusal))
      struck.push(...next.events.filter((e) => e.kind === 'hurt' || e.kind === 'hit').map((e) => e.kind))
      state = next.state
    }
    expect(state.act).toBe('ending')
    expect(struck).toEqual([])
  })
})
