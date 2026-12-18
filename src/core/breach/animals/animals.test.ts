/**
 * Unit `breach-animals`: the headline's strike schedule (r88 to r91), flares (r82), fodder packs
 * (r81, table 3.7) and safe places (r73, r83), through `stepAnimals` on the hand-built corridor
 * level. Pending until the unit lands: flip LIVE.
 */
import { describe, expect, it } from 'vitest'
import type { Actor, AnimalTickInput, AnimalTickResult, HeadlineState, PlayerState } from '../../../contract/breach.ts'
import type { SiteCell } from '../../../contract/ids.ts'
import type { BreachLevel, LevelPack } from '../../../contract/level.ts'
import type { SpeciesId } from '../../../contract/park.ts'
import type { Collider } from '../../geom/shapes.ts'
import { lineOfSight } from '../../geom/ray.ts'
import { levelColliders } from '../../../level/geometry.ts'
import { FLARE, FODDER, HEADLINE, LARGE } from '../../data/animals.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { flareId, penId, relayId, tickOf, viewId } from '../../ids.ts'
import { pending } from '../../../testing/pending.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../../testing/levels.ts'
import { cell } from '../../../testing/parks.ts'
import { heldHome, spawnActors, startHeadline } from './spawn.ts'
import { HOSTILE } from '../../../testing/attention.ts'
import { corridorWithAnimal } from '../../../testing/levels.ts'
import { IGNORING, stepAnimals } from './step.ts'
import { distance } from '../../geom/vec2.ts'
import { SPECIES, SPECIES_IDS } from '../../data/species.ts'
import { FENCES } from '../../data/parts.ts'
import { TRUCE } from '../../data/animals.ts'

const LIVE = true
const test = pending('breach-animals', LIVE)

const level = corridorLevel()
const player = corridorBreachState(level).player

function input(over: Partial<AnimalTickInput>): AnimalTickInput {
  return {
    tick: tickOf(0),
    player,
    shotFrom: null,
    shotHit: null,
    flareThrown: null,
    noises: [],
    actors: [],
    headline: startHeadline(level),
    activeFlares: [],
    walkedCells: 0,
    doorGrace: false,
    lit: false,
    ...over,
    // These tests were written before the truce (R43): every animal is hostile unless a test says otherwise.
    attention: over.attention ?? (over.actors ?? []).map(() => HOSTILE),
  }
}

/** Steps `ticks` ticks, walking `cellsPerTick` each, the player standing still otherwise. */
function walk(headline: HeadlineState, actors: readonly Actor[], ticks: number, cellsPerTick: number, over: Partial<AnimalTickInput> = {}): { results: AnimalTickResult[]; last: AnimalTickResult } {
  const results: AnimalTickResult[] = []
  let h = headline
  let a = actors
  for (let t = 0; t < ticks; t++) {
    const r = stepAnimals(level, input({ tick: tickOf(t), headline: h, actors: a, walkedCells: cellsPerTick, ...over }))
    results.push(r)
    h = r.headline
    a = r.actors
  }
  const last = results.at(-1)
  if (!last) throw new Error('no ticks')
  return { results, last }
}

describe('spawning (r70, r81, R14)', () => {
  test('one actor per animal of each pack, none for the headline, each with its pack\'s cause', () => {
    const actors = spawnActors(level)
    const pack = level.packs[0]
    if (!pack) throw new Error('fixture changed')
    expect(actors.filter((a) => a.pack === pack.id)).toHaveLength(pack.count)
    for (const a of actors) expect(a.cause).toEqual(pack.cause)
    expect(startHeadline(level)).toMatchObject({ strikeIndex: 0, walkedCells: 0, phase: 'away' })
  })
})

describe("the headline's schedule (r89 to r91)", () => {
  test('the call comes 3 cells before the first distance, the strike at it', () => {
    const first = level.strikeDistances[0] ?? 0
    const perTick = 0.25
    const { results } = walk(startHeadline(level), [], Math.ceil(first / perTick) + 2, perTick)
    const tickOfEvent = (kind: string) => results.findIndex((r) => r.events.some((e) => e.kind === kind))
    const called = tickOfEvent('headlineCall')
    const struck = tickOfEvent('strikeStart')
    expect(called).toBe(Math.ceil((first - HEADLINE.callCells) / perTick) - 1)
    expect(struck).toBe(Math.ceil(first / perTick) - 1)
  })

  test('walking inside a station or underground does not count', () => {
    const inside = { ...player, inside: cell(10, 10) }
    const { last } = walk(startHeadline(level), [], 200, 0.25, { player: inside })
    expect(last.headline.walkedCells).toBe(0)
    expect(last.headline.phase).toBe('away')
  })

  test('a strike ends when you enter a station, and the next distance starts', () => {
    const first = level.strikeDistances[0] ?? 0
    const striking = walk(startHeadline(level), [], Math.ceil(first / 0.25) + 1, 0.25).last.headline
    expect(striking.phase).toBe('striking')
    const safe = stepAnimals(level, input({ headline: striking, player: { ...player, inside: cell(10, 10) } }))
    expect(safe.events).toContainEqual({ kind: 'strikeEnd', why: 'station' })
    expect(safe.headline).toMatchObject({ phase: 'away', strikeIndex: 1, walkedCells: 0 })
    expect(safe.hits).toEqual([])
  })

  test('R17: a thrown flare draws a strike to it rather than ending it', () => {
    const first = level.strikeDistances[0] ?? 0
    const striking = walk(startHeadline(level), [], Math.ceil(first / 0.25) + 1, 0.25).last.headline
    const flare = { id: flareId(0), at: corridorPoint(10, 6), secondsLeft: 15 }
    const lured = stepAnimals(level, input({ headline: striking, flareThrown: flare, activeFlares: [flare] }))
    expect(lured.events.some((e) => e.kind === 'strikeEnd')).toBe(false)
    expect(lured.headline).toMatchObject({ phase: 'striking', lure: { at: flare.at } })
  })

  test('a striking headline that reaches you lands a lethal hit caused by the headline', () => {
    const first = level.strikeDistances[0] ?? 0
    const striking = walk(startHeadline(level), [], Math.ceil(first / 0.25) + 1, 0.25).last.headline
    const { results } = walk({ ...striking, at: corridorPoint(8, 10) }, [], 30 * TICK_HZ, 0)
    const hit = results.flatMap((r) => r.hits)[0]
    expect(hit).toEqual({ by: 'headline', at: expect.any(Object), cause: { kind: 'headline' }, large: true })
  })
})

describe('fodder (r81, table 3.7)', () => {
  test('a pack notices you within 2 cells and leaps; nothing happens 6 cells away', () => {
    const actors = spawnActors(level)
    const far = walk(startHeadline(level), actors, 5 * TICK_HZ, 0, { player: { ...player, at: corridorPoint(6, 10) } })
    expect(far.results.flatMap((r) => r.hits)).toEqual([])
    const close = walk(startHeadline(level), actors, 10 * TICK_HZ, 0, { player: { ...player, at: corridorPoint(11, 10) } })
    expect(close.results.flatMap((r) => r.events).some((e) => e.kind === 'leap')).toBe(true)
  })

  test('the animals are deterministic: the same input gives the same tick', () => {
    const i = input({ actors: spawnActors(level), player: { ...player, at: corridorPoint(11, 10) } })
    expect(stepAnimals(level, i)).toEqual(stepAnimals(level, i))
  })
})

// ---------------------------------------------------------------- the unit's own rule tests, on variants of the corridor

const m = level.cellWorldMetres

/** Steps `ticks` ticks from `start` on `lvl`, threading actors, the headline and flares. */
function run(lvl: BreachLevel, start: Partial<AnimalTickInput>, ticks: number, each: (t: number) => Partial<AnimalTickInput> = () => ({})) {
  const results: AnimalTickResult[] = []
  let i = input(start)
  for (let t = 0; t < ticks; t++) {
    const r = stepAnimals(lvl, { ...i, tick: tickOf(t), ...each(t), flareThrown: t === 0 ? i.flareThrown : null })
    results.push(r)
    i = { ...i, actors: r.actors, attention: r.attention, headline: r.headline, activeFlares: r.activeFlares }
  }
  return { results, actors: i.actors, headline: i.headline, flares: i.activeFlares, hits: results.flatMap((r) => r.hits), events: results.flatMap((r) => r.events) }
}

/** The corridor with one pack swapped in. */
function withPack(over: Partial<LevelPack>): BreachLevel {
  const pack = level.packs[0]
  if (!pack) throw new Error('fixture changed')
  return { ...level, packs: [{ ...pack, ...over }] }
}

const withAnimal = (species: SpeciesId, state: 'loose' | 'held'): BreachLevel => corridorWithAnimal(species, state)

const penMiddle = { x: 22 * m, z: 14 * m }
const at = (x: number, z: number) => ({ ...player, at: { x, z } })

describe('rifle and packs (r81)', () => {
  // 05 rule 2 (round twelve, over r81's strength in rounds): one hit, one raptor.
  it('05 rule 2: a pack animal falls to one hit, whatever its strength', () => {
    const lvl = withPack({ species: 'velociraptor', strength: 2 })
    const [first] = spawnActors(lvl)
    if (!first) throw new Error('no actors')
    expect(first.rounds).toBe(FODDER.roundsToDrop)
    const once = stepAnimals(lvl, input({ actors: spawnActors(lvl), shotHit: first.id, shotFrom: player.at }))
    expect(once.actors[0]).toMatchObject({ rounds: 0, mode: 'dead' })
    expect(once.events).toContainEqual({ kind: 'actorDown', actor: first.id, by: 'you' })
  })

  it('r81: rifle fire does not stop a large animal', () => {
    const lvl = withAnimal('triceratops', 'loose')
    const [tri] = spawnActors(lvl)
    if (!tri) throw new Error('no actors')
    expect(tri.rounds).toBe(-1)
    const r = run(lvl, { actors: [tri], player: at(penMiddle.x, penMiddle.z - 3 * m) }, 10, () => ({ shotHit: tri.id, shotFrom: player.at }))
    expect(r.actors[0]?.mode).not.toBe('dead')
    expect(r.actors[0]?.rounds).toBe(-1)
  })

  it('r81, section 5, 05 rule 2: a round during the crouch drops it, and its leap never comes', () => {
    const lvl = withPack({ species: 'velociraptor', strength: 2 })
    const r = run(lvl, { actors: spawnActors(lvl), player: at(corridorPoint(11, 10).x, corridorPoint(11, 10).z) }, 10 * TICK_HZ)
    const crouchTick = r.results.findIndex((x) => x.actors.some((a) => a.mode === 'crouch'))
    expect(crouchTick).toBeGreaterThan(0)
    const before = r.results[crouchTick - 1]
    const crouched = r.results[crouchTick]?.actors.find((a) => a.mode === 'crouch')
    if (!before || !crouched) throw new Error('no crouch')
    const shot = stepAnimals(lvl, input({ actors: r.results[crouchTick]?.actors, shotHit: crouched.id, shotFrom: player.at, player: at(corridorPoint(11, 10).x, corridorPoint(11, 10).z) }))
    expect(shot.actors.find((a) => a.id === crouched.id)).toMatchObject({ mode: 'dead', rounds: 0 })
  })
})

describe('fodder notices (table 3.7)', () => {
  const pack = corridorPoint(12, 10)
  const alerts = (lvl: BreachLevel, p: PlayerState, shot: boolean) =>
    stepAnimals(lvl, input({ actors: spawnActors(lvl), player: p, shotFrom: shot ? p.at : null })).events.some((e) => e.kind === 'packAlerted')

  // Found by sound (2026-12-18 20:12Z, careful seed 1, first-timer): a raptor feeding and hostile 4 m off,
  // busy over a member or in its standoff's cooldown, sent packAlerted every tick, a wall of chitter.
  it('one that cannot come (busy over a member, or giving up a standoff) alerts nobody', () => {
    const near = at(pack.x - 1.5 * m, pack.z)
    const [first, ...rest] = spawnActors(level)
    if (first === undefined) throw new Error('fixture changed')
    const only = (a: Actor) => stepAnimals(level, input({ actors: [a, ...rest.map((x) => ({ ...x, mode: 'dead' as const }))], player: near })).events.filter((e) => e.kind === 'packAlerted')
    expect(only(first)).toHaveLength(1)
    expect(only({ ...first, busy: { seconds: 1, dies: true } })).toEqual([])
    expect(only({ ...first, standoff: -5 })).toEqual([])
  })

  it('table 3.7: 2 cells in sight walking, 1 crouched, 3 after a shot', () => {
    const at15 = at(pack.x - 1.5 * m, pack.z)
    const at25 = at(pack.x - 2.5 * m, pack.z)
    expect(alerts(level, at15, false)).toBe(true)
    expect(alerts(level, { ...at15, stance: 'crouch' }, false)).toBe(false)
    expect(alerts(level, at25, false)).toBe(false)
    expect(alerts(level, at25, true)).toBe(true)
  })

  it('section 5: a hunting pack comes from 6 cells, without sight', () => {
    const wall: Collider = { id: 'w', shape: { kind: 'wall', a: { x: pack.x - 2 * m, z: pack.z - m }, b: { x: pack.x - 2 * m, z: pack.z + m }, thickness: 0.5 }, blocksMove: false, blocksSight: true }
    const lvl: BreachLevel = { ...withPack({ behaviour: 'hunting' }), geometry: { ...level.geometry, colliders: [wall] } }
    const p = at(pack.x - 5.5 * m, pack.z)
    expect(alerts(lvl, p, false)).toBe(true)
    expect(alerts(withPack({ behaviour: 'feeding' }), p, false)).toBe(false)
  })

  it('section 5: out of sight for 10 s, a stalking pack goes back to feeding', () => {
    const p = at(corridorPoint(11, 10).x, corridorPoint(11, 10).z)
    const alerted = run(level, { actors: spawnActors(level), player: p }, 2).actors
    const r = run(level, { actors: alerted, player: { ...p, inside: cell(10, 10) } }, 11 * TICK_HZ)
    expect(r.actors.every((a) => a.mode === 'feeding')).toBe(true)
    expect(r.hits).toEqual([])
  })
})

describe('safe places (r73, r83, r89, r91)', () => {
  it('r73: nothing attacks underground', () => {
    const p = { ...at(corridorPoint(11, 10).x, corridorPoint(11, 10).z), underground: penId(0) }
    const r = run(level, { actors: spawnActors(level), player: p }, 10 * TICK_HZ)
    expect(r.hits).toEqual([])
    expect(r.events.some((e) => e.kind === 'leap')).toBe(false)
  })

  it('r89, r91: walking underground does not count, and going underground ends a strike', () => {
    const under = { ...player, underground: penId(0) }
    expect(walk(startHeadline(level), [], 200, 0.25, { player: under }).last.headline.walkedCells).toBe(0)
    const first = level.strikeDistances[0] ?? 0
    const striking = walk(startHeadline(level), [], Math.ceil(first / 0.25) + 1, 0.25).last.headline
    const r = stepAnimals(level, input({ headline: striking, player: under }))
    expect(r.events).toContainEqual({ kind: 'strikeEnd', why: 'underground' })
    expect(r.headline).toMatchObject({ phase: 'away', strikeIndex: 1, walkedCells: 0 })
  })
})

describe("the headline's strikes (r88 to r91)", () => {
  const first = level.strikeDistances[0] ?? 0
  const strikingFrom = (lvl: BreachLevel, p: PlayerState) => run(lvl, { player: p }, Math.ceil(first / 0.25), () => ({ walkedCells: 0.25 }))

  it('r91: breaking its line of sight for 5 seconds ends a strike', () => {
    // Walls on every side hide you from every cell and block the way (R125: where one cell can see
    // you the strike begins there, so only a closed room keeps it unseen).
    const p = at(corridorPoint(8, 10).x, corridorPoint(8, 10).z)
    const wall: Collider = { id: 'w', shape: { kind: 'box', min: { x: p.at.x + 1, z: 0 }, max: { x: p.at.x + 2, z: 20 * m } }, blocksMove: true, blocksSight: true }
    const west: Collider = { id: 'v', shape: { kind: 'box', min: { x: p.at.x - 2, z: 0 }, max: { x: p.at.x - 1, z: 20 * m } }, blocksMove: true, blocksSight: true }
    const north: Collider = { id: 'n', shape: { kind: 'box', min: { x: p.at.x - 2, z: p.at.z - 2 }, max: { x: p.at.x + 2, z: p.at.z - 1 } }, blocksMove: true, blocksSight: true }
    const south: Collider = { id: 's', shape: { kind: 'box', min: { x: p.at.x - 2, z: p.at.z + 1 }, max: { x: p.at.x + 2, z: p.at.z + 2 } }, blocksMove: true, blocksSight: true }
    const lvl: BreachLevel = { ...level, geometry: { ...level.geometry, colliders: [wall, west, north, south] } }
    const s = strikingFrom(lvl, p)
    expect(s.headline.phase).toBe('striking')
    const r = run(lvl, { player: p, headline: s.headline }, HEADLINE.loseSightSeconds * TICK_HZ + 1)
    expect(r.events).toContainEqual({ kind: 'strikeEnd', why: 'lostSight' })
    expect(r.headline).toMatchObject({ phase: 'away', strikeIndex: 1 })
  })

  it('r89, section 5, R125: a strike begins 4 to 6 cells from you, where turning shows it: a cell you can see ahead of you first', () => {
    const cone = (HEADLINE.strikeConeDegrees * Math.PI) / 180
    const bearing = (p: PlayerState, from: { x: number; z: number }) => {
      const yaw = Math.atan2(-(from.x - p.at.x), -(from.z - p.at.z))
      return Math.abs(Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)))
    }
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const p = { ...at(corridorPoint(8, 10).x, corridorPoint(8, 10).z), yaw }
      const open = strikingFrom(level, p)
      const start = open.events.find((e) => e.kind === 'strikeStart')
      if (start?.kind !== 'strikeStart') throw new Error('no strike')
      const cells = Math.hypot(start.from.x - p.at.x, start.from.z - p.at.z) / m
      expect(cells).toBeGreaterThanOrEqual(HEADLINE.strikeStartCells.min)
      expect(cells).toBeLessThanOrEqual(HEADLINE.strikeStartCells.max)
      // Section 5 began it at a cell you could not see, so it came from behind you (actors' measure: all 7 large strikes from 120 to 180 degrees behind).
      expect(bearing(p, start.from)).toBeLessThanOrEqual(cone + 1e-9)
      expect(lineOfSight(levelColliders(level), start.from, p.at)).toBe(true)
    }
    // A hedge hides every cell west of you, where you look: it begins at a cell you can see, behind the hedge's end or behind you.
    const p = { ...at(corridorPoint(8, 10).x, corridorPoint(8, 10).z), yaw: Math.PI / 2 }
    const hedge: Collider = { id: 'h', shape: { kind: 'box', min: { x: p.at.x - 2 * m, z: 0 }, max: { x: p.at.x - 2 * m + 1, z: 20 * m } }, blocksMove: false, blocksSight: true }
    const lvl = { ...level, geometry: { ...level.geometry, colliders: [hedge] } }
    const hidden = strikingFrom(lvl, p)
    const hiddenStart = hidden.events.find((e) => e.kind === 'strikeStart')
    if (hiddenStart?.kind !== 'strikeStart') throw new Error('no strike')
    expect(hiddenStart.from.x).toBeGreaterThan(p.at.x - 2 * m)
    expect(lineOfSight(levelColliders(lvl), hiddenStart.from, p.at)).toBe(true)
  })

  it('r88: rifle fire does nothing to the headline, and its next strike uses the next distance', () => {
    const p = at(corridorPoint(8, 10).x, corridorPoint(8, 10).z)
    const s = strikingFrom(level, p)
    const r = run(level, { player: p, headline: s.headline }, 30 * TICK_HZ)
    expect(r.hits[0]).toEqual({ by: 'headline', at: expect.any(Object), cause: { kind: 'headline' }, large: true })
    expect(r.events).toContainEqual({ kind: 'strikeEnd', why: 'member' })
    const second = level.strikeDistances[1] ?? 0
    const next = run(level, { player: p, headline: r.headline }, Math.ceil(second / 0.25), () => ({ walkedCells: 0.25 }))
    expect(next.events.filter((e) => e.kind === 'strikeStart')).toHaveLength(1)
    expect(next.results.at(-1)?.events.some((e) => e.kind === 'strikeStart')).toBe(true)
  })
})

describe('flares (r82)', () => {
  it('r82: a flare burns 15 seconds, then goes', () => {
    const flare = { id: flareId(3), at: corridorPoint(9, 10), secondsLeft: FLARE.burnSeconds }
    const r = run(level, { flareThrown: flare }, FLARE.burnSeconds * TICK_HZ + 1)
    expect(r.results[0]?.activeFlares).toHaveLength(1)
    expect(r.results[FLARE.burnSeconds * TICK_HZ - 2]?.activeFlares).toHaveLength(1)
    expect(r.flares).toEqual([])
  })

  it('r82: a flare draws a large animal to it and ends its attack', () => {
    const lvl = withAnimal('triceratops', 'loose')
    const p = at(penMiddle.x, penMiddle.z - 3 * m)
    const winding = run(lvl, { actors: spawnActors(lvl), player: p }, 2)
    expect(winding.actors[0]?.mode).toBe('alert')
    const flare = { id: flareId(1), at: { x: penMiddle.x + 2 * m, z: penMiddle.z }, secondsLeft: FLARE.burnSeconds }
    const r = run(lvl, { actors: winding.actors, player: p, flareThrown: flare }, 5 * TICK_HZ)
    expect(r.hits).toEqual([])
    expect(r.actors[0]?.mode).toBe('lured')
    expect(Math.hypot((r.actors[0]?.at.x ?? 0) - flare.at.x, (r.actors[0]?.at.z ?? 0) - flare.at.z)).toBeLessThan(m)
  })
})

describe('large animals (r70, r71)', () => {
  it('r70: a loose triceratops sees you in its territory, lowers its head and charges in a line; the hit carries its fence cause', () => {
    const lvl = withAnimal('triceratops', 'loose')
    const p = at(penMiddle.x, penMiddle.z - 3 * m)
    const r = run(lvl, { actors: spawnActors(lvl), player: p }, 15 * TICK_HZ)
    expect(r.events.some((e) => e.kind === 'charge')).toBe(true)
    expect(r.hits[0]).toMatchObject({ cause: { kind: 'fence', pen: penId(7) }, large: true })
    expect(r.hits).toHaveLength(1)
    expect(r.actors[0]?.mode).toBe('rest')
  })

  it('r70, section 5: a sidestep beats the charge, and after it the animal rests until you have walked 15 cells', () => {
    const lvl = withAnimal('triceratops', 'loose')
    const p = at(penMiddle.x, penMiddle.z - 3 * m)
    const windup = LARGE.chargeWindupSeconds * TICK_HZ + 1
    const r = run(lvl, { actors: spawnActors(lvl), player: p }, 15 * TICK_HZ, (t) => (t > windup ? { player: at(p.at.x + 12, p.at.z) } : {}))
    expect(r.hits).toEqual([])
    expect(r.actors[0]?.mode).toBe('rest')
    const rested = run(lvl, { actors: r.actors, player: at(p.at.x + 12, p.at.z) }, 59, () => ({ walkedCells: 0.25 }))
    expect(rested.actors[0]?.mode).toBe('rest')
    const after = run(lvl, { actors: rested.actors, player: at(p.at.x + 12, p.at.z) }, 1, () => ({ walkedCells: 0.25 }))
    expect(after.actors[0]?.mode).toBe('wander')
  })

  it('r70: nothing happens outside its territory', () => {
    const lvl = withAnimal('triceratops', 'loose')
    const r = run(lvl, { actors: spawnActors(lvl), player: at(corridorPoint(11, 10).x, corridorPoint(11, 10).z) }, 10 * TICK_HZ)
    expect(r.events).toEqual([])
    expect(r.hits).toEqual([])
  })

  it('R126 (e): one that warns you off its ground first steps LARGE.plantMetres toward you, plants facing you, and is seen to', () => {
    const lvl = withAnimal('triceratops', 'loose')
    const p = at(penMiddle.x, penMiddle.z - (TRUCE.blunderMetres - 0.5))
    const warnTicks = Math.floor(TRUCE.warnBeforeAttackSeconds * TICK_HZ) - 1
    const r = run(lvl, { actors: spawnActors(lvl), attention: [IGNORING], player: p }, warnTicks)
    expect(r.results.every((x) => x.attention[0]?.state === 'warning')).toBe(true)
    const tri = r.actors[0]!
    expect(tri.planted).toBe(LARGE.plantMetres)
    expect(distance(penMiddle, tri.at)).toBeCloseTo(LARGE.plantMetres, 1)
    expect(distance(tri.at, p.at)).toBeCloseTo(TRUCE.blunderMetres - 0.5 - LARGE.plantMetres, 1)
    // Planted: it moves no more while it warns.
    const at2 = r.results[Math.ceil((LARGE.plantMetres / LARGE.plantSpeed) * TICK_HZ) + 2]?.actors[0]?.at
    expect(at2).toEqual(tri.at)
    expect(r.hits).toEqual([])
    // Leave its ground and it lets you go, and the plant goes with the warning.
    const away = run(lvl, { actors: r.actors, attention: r.results.at(-1)!.attention, player: at(corridorPoint(11, 10).x, corridorPoint(11, 10).z) }, 2)
    expect(away.actors[0]?.planted).toBeUndefined()
  })

  it('table 3.5: the stegosaurus swings at you within 1 cell and never chases', () => {
    const lvl = withAnimal('stegosaurus', 'loose')
    const far = run(lvl, { actors: spawnActors(lvl), player: at(penMiddle.x, penMiddle.z - 3 * m) }, 10 * TICK_HZ)
    expect(far.hits).toEqual([])
    expect(far.actors[0]?.at).toEqual(penMiddle)
    const near = run(lvl, { actors: spawnActors(lvl), player: at(penMiddle.x, penMiddle.z - 0.5 * m) }, 2 * TICK_HZ)
    expect(near.hits).toHaveLength(1)
    expect(near.actors[0]?.mode).toBe('rest')
  })

  it.each([
    ['triceratops', 3, 'charge'],
    ['stegosaurus', 0.5, 'swing'],
    ['diplodocus', 0.2, 'stamp'],
  ] as const)('found by look (08:20Z, a stun death with nothing on screen): the %s says where it is before its blow lands', (species, cellsOff, attack) => {
    const lvl = withAnimal(species, 'loose')
    const r = run(lvl, { actors: spawnActors(lvl), player: at(penMiddle.x, penMiddle.z - cellsOff * m) }, 15 * TICK_HZ)
    const firstHit = r.results.findIndex((x) => x.hits.length > 0)
    expect(firstHit).toBeGreaterThan(0)
    const before = r.results.slice(0, firstHit).flatMap((x) => x.events)
    const windup = before.find((e) => e.kind === 'windup')
    expect(windup).toMatchObject({ kind: 'windup', actor: r.actors[0]?.id, attack })
    expect(windup && 'at' in windup ? windup.at : null).not.toBeNull()
  })

  it('R50: the diplodocus is a gentle crowd-pleaser: a large pen, from Series A, more awe than the triceratops, the least menace, held by any fence but wire', () => {
    const d = SPECIES.diplodocus
    expect(d.asset).toBe('animal.diplodocus')
    expect(d.builder).toMatchObject({ side: 5, diet: 'herb', starter: false })
    expect(d.builder.awe).toBeGreaterThan(SPECIES.triceratops.builder.awe)
    expect(Math.min(...SPECIES_IDS.map((s) => SPECIES[s].builder.menace))).toBe(d.builder.menace)
    expect(d.breach.strength).toBeLessThanOrEqual(FENCES[2].holds)
    expect(d.breach.role).toEqual({ kind: 'gentle' })
  })

  it('R50: a loose diplodocus ignores you, loud or quiet, and stamps only on what blunders under it', () => {
    const lvl = withAnimal('diplodocus', 'loose')
    const near = (metres: number) => at(penMiddle.x, penMiddle.z - metres)
    const shot = run(lvl, { actors: spawnActors(lvl), attention: [IGNORING], player: near(3 * m), shotFrom: near(3 * m).at, noises: [{ kind: 'shot', at: near(3 * m).at, cells: 3 }] }, 2 * TICK_HZ)
    expect(shot.results.every((r) => r.attention[0]?.state === 'ignoring')).toBe(true)
    expect(shot.hits).toEqual([])
    const beside = run(lvl, { actors: spawnActors(lvl), attention: [IGNORING], player: near(TRUCE.blunderMetres + 2) }, 2 * TICK_HZ)
    expect(beside.hits).toEqual([])
    // R81: under it, it warns first, then stamps.
    const under = run(lvl, { actors: spawnActors(lvl), attention: [IGNORING], player: near(TRUCE.blunderMetres - 2) }, (TRUCE.warnBeforeAttackSeconds + LARGE.stampSeconds + 0.5) * TICK_HZ)
    expect(under.results[0]?.attention[0]).toMatchObject({ state: 'warning', by: 'ground' })
    expect(under.hits).toHaveLength(1)
    expect(under.hits[0]).toMatchObject({ cause: { kind: 'fence', pen: penId(7) }, large: true })
  })

  it('r70: a held animal stays home and attacks only inside its pen', () => {
    const lvl = withAnimal('tyrannosaurus', 'held')
    const [rex] = spawnActors(lvl)
    // R99: home is the cell of its pen nearest its exhibit's relay (19,13): (20,13), where the walk sees it.
    expect(rex).toMatchObject({ mode: 'home', at: { x: 20.5 * m, z: 13.5 * m } })
    expect(heldHome(lvl, penId(7))).toEqual({ x: 20.5 * m, z: 13.5 * m })
    const outside = run(lvl, { actors: spawnActors(lvl), player: at(penMiddle.x, 11.5 * m) }, 10 * TICK_HZ)
    expect(outside.hits).toEqual([])
    // Inside its pen, a cell from its home (home moved to the exhibit's side with R99).
    const inside = run(lvl, { actors: spawnActors(lvl), player: at(penMiddle.x, penMiddle.z) }, 10 * TICK_HZ)
    expect(inside.hits).toHaveLength(1)
    expect(inside.hits[0]).toMatchObject({ cause: { kind: 'fence', pen: penId(7) }, large: true })
  })

  it('r71: a loose gallimimus flock is harmless', () => {
    const lvl = withAnimal('gallimimus', 'loose')
    const r = run(lvl, { actors: spawnActors(lvl), player: at(penMiddle.x, penMiddle.z) }, 5 * TICK_HZ)
    expect(r.hits).toEqual([])
  })
})

describe('causes (r87, R14)', () => {
  it('R14: every hit carries a cause, and a fodder hit is not large', () => {
    const r = run(level, { actors: spawnActors(level), player: at(corridorPoint(11, 10).x, corridorPoint(11, 10).z) }, 15 * TICK_HZ)
    expect(r.hits.length).toBeGreaterThan(0)
    for (const h of r.hits) expect(h).toMatchObject({ cause: { kind: 'feeding', site: 'lab', view: null }, large: false })
  })
})

describe('hunting round a fence (r91)', () => {
  it('r91: a striking headline walks round a fence it can see through and reaches you', () => {
    const grid = [...level.grid]
    for (let y = 8; y <= 12; y++) grid[cell(7, y)] = 'blocked'
    const fence: Collider = { id: 'f', shape: { kind: 'box', min: { x: 7 * m, z: 8 * m }, max: { x: 8 * m, z: 13 * m } }, blocksMove: true, blocksSight: false }
    const lvl: BreachLevel = { ...level, grid, geometry: { ...level.geometry, colliders: [fence] } }
    const striking: HeadlineState = { strikeIndex: 0, walkedCells: 0, phase: 'striking', at: corridorPoint(9, 10), facing: 0, unseenFor: 0, lure: null }
    const r = run(lvl, { headline: striking }, 60 * TICK_HZ)
    expect(r.hits[0]).toEqual({ by: 'headline', at: expect.any(Object), cause: { kind: 'headline' }, large: true })
  })
})

describe('wandering (r70, r71)', () => {
  it('r70, section 5: a loose large animal wanders its territory, the same way every run', () => {
    const lvl = withAnimal('triceratops', 'loose')
    const away = at(corridorPoint(6, 10).x, corridorPoint(6, 10).z)
    const a = run(lvl, { actors: spawnActors(lvl), player: away }, 60 * TICK_HZ)
    const b = run(lvl, { actors: spawnActors(lvl), player: away }, 60 * TICK_HZ)
    expect(a.actors).toEqual(b.actors)
    const territory = new Set(lvl.territories[0]?.cells)
    const path = a.results.map((r) => r.actors[0]?.at ?? penMiddle)
    expect(path.some((p) => Math.hypot(p.x - penMiddle.x, p.z - penMiddle.z) > m)).toBe(true)
    for (const p of path) expect(territory.has(cell(Math.floor(p.x / m), Math.floor(p.z / m)))).toBe(true)
  })

  it('r71: a gallimimus flock runs from you', () => {
    const lvl = withAnimal('gallimimus', 'loose')
    const p = at(penMiddle.x + 0.5 * m, penMiddle.z)
    const r = run(lvl, { actors: spawnActors(lvl), player: p }, 2 * TICK_HZ)
    const end = r.actors[0]?.at ?? penMiddle
    expect(Math.hypot(end.x - p.at.x, end.z - p.at.z)).toBeGreaterThan(Math.hypot(penMiddle.x - p.at.x, penMiddle.z - p.at.z))
  })
})

describe('the contain walk (r93)', () => {
  const contain: HeadlineState = { ...startHeadline(level), phase: 'contain' }
  const gate = corridorPoint(10, 7)

  it('r93: the headline strikes as you come within 3 cells of its pen, and not before', () => {
    const far = run(level, { headline: contain, player: at(gate.x, gate.z + 4 * m) }, 20 * TICK_HZ)
    expect(far.hits).toEqual([])
    const near = run(level, { headline: contain, player: at(gate.x, gate.z + 2 * m) }, 20 * TICK_HZ)
    expect(near.hits[0]).toEqual({ by: 'headline', at: expect.any(Object), cause: { kind: 'headline' }, large: true })
  })

  it('r82, r93: a flare thrown into the pen draws it, and it leaves you be while the flare burns', () => {
    const flare = { id: flareId(2), at: corridorPoint(10, 4), secondsLeft: FLARE.burnSeconds }
    const r = run(level, { headline: contain, player: at(gate.x, gate.z + m), flareThrown: flare }, 10 * TICK_HZ)
    expect(r.hits).toEqual([])
    expect(r.headline.phase).toBe('contain')
  })
})
