/**
 * R59: sneaking is by sight. A hunter that sees you within its range runs a clock: `warning` at the
 * first mark (it faces you, shadows you from its ground and hisses), `hostile` at the second. Out of
 * sight or range the clock runs back. Its range is short in the dark and long in a lamp's light or at
 * a sprint. The small ones and the plant-eaters ignore a quiet player, as R43 has it.
 */
import { describe, expect, test } from 'vitest'
import type { ActorAttention, AnimalTickInput, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel, LevelPack } from '../../contract/level.ts'
import { HUNTER_SIGHT } from '../data/animals.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { tickOf } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { cell } from '../../testing/parks.ts'
import { spawnActors, startHeadline } from './animals/spawn.ts'
import { IGNORING, stepAnimals } from './animals/step.ts'
import { litAt } from './sight.ts'

const corridor = corridorLevel()
const m = corridor.cellWorldMetres
const player = corridorBreachState(corridor).player
/** The corridor with its pack at (12, 10) made a raptor pack (or another species). */
const withPack = (species: LevelPack['species']): BreachLevel => ({ ...corridor, packs: [{ ...(corridor.packs[0] as LevelPack), species, strength: 2 }] })
const raptors = withPack('velociraptor')
const packAt = corridorPoint(12, 10)

function base(lvl: BreachLevel, over: Partial<AnimalTickInput>): AnimalTickInput {
  const actors = over.actors ?? spawnActors(lvl)
  return {
    tick: tickOf(0),
    player,
    shotFrom: null,
    shotHit: null,
    flareThrown: null,
    noises: [],
    actors,
    attention: actors.map(() => IGNORING),
    headline: startHeadline(lvl),
    activeFlares: [],
    walkedCells: 0,
    doorGrace: false,
    lit: false,
    companion: null,
    ...over,
  }
}

/** Ticks the animals with the player wherever `where(t)` puts them; every tick's attention is kept. */
function run(lvl: BreachLevel, ticks: number, where: (t: number) => Partial<PlayerState>, over: Partial<AnimalTickInput> = {}) {
  let i = base(lvl, over)
  const seen: (readonly ActorAttention[])[] = []
  const actors = []
  const hits = []
  for (let t = 0; t < ticks; t++) {
    const r = stepAnimals(lvl, { ...i, tick: tickOf(t), player: { ...player, ...where(t) } })
    seen.push(r.attention)
    actors.push(r.actors)
    hits.push(...r.hits)
    i = { ...i, actors: r.actors, attention: r.attention, headline: r.headline }
  }
  return { seen, actors, hits, last: i }
}

/** A walk east along row `y` from x 10 to x 14 at 3 m/s: through the pack's cell on row 10, a cell off it on row 11. */
const walkPast = (y: number, speed = 3) => (t: number): Partial<PlayerState> => ({ at: { x: corridorPoint(10, y).x + (t / TICK_HZ) * speed, z: corridorPoint(10, y).z } })
const WALK_TICKS = Math.round(((4 * m) / 3) * TICK_HZ)
const states = (seen: readonly (readonly ActorAttention[])[]) => new Set(seen.flatMap((a) => a.map((x) => x.state)))

describe('R59: a hunter notices you by sight', () => {
  test('walking straight through a raptor pack in the dark: it warns, then turns hostile, by its own sight', () => {
    const r = run(raptors, WALK_TICKS, walkPast(10))
    const first = (state: ActorAttention['state']) => r.seen.findIndex((a) => a[0]?.state === state)
    const warned = first('warning')
    const hostile = first('hostile')
    expect(warned).toBeGreaterThan(0)
    expect(hostile).toBeGreaterThan(warned)
    // The clock started as you came within the dark range, and the marks are the table's.
    const entered = r.seen.findIndex((a) => (a[0]?.noticed ?? 0) > 0)
    expect((warned - entered + 1) * TICK_SECONDS).toBeCloseTo(HUNTER_SIGHT.warnSeconds, 1)
    expect((hostile - entered + 1) * TICK_SECONDS).toBeCloseTo(HUNTER_SIGHT.hostileSeconds, 1)
    expect(r.seen[hostile]?.[0]?.by).toBe('sight')
    // The pack goes as one.
    expect(r.seen[hostile]?.every((a) => a.state === 'hostile')).toBe(true)
  })

  test('the same walk a cell off the pack, in the dark, goes unseen', () => {
    const r = run(raptors, WALK_TICKS, walkPast(11))
    expect(r.seen.every((a) => a.every((x) => x.noticed === 0 && x.state === 'ignoring'))).toBe(true)
  })

  test('a cell off the pack in a lamp\'s light, or at a sprint, it sees you and warns', () => {
    const lit = run(raptors, WALK_TICKS, walkPast(11), { lit: true })
    expect(states(lit.seen).has('warning')).toBe(true)
    const sprint = run(raptors, Math.round(((4 * m) / 6) * TICK_HZ), (t) => ({ ...walkPast(11, 6)(t), stance: 'sprint' }))
    expect(Math.max(...sprint.seen.map((a) => a[0]?.noticed ?? 0))).toBeGreaterThan(0)
  })

  test('crouched in the dark you can pass closer than walking', () => {
    // Between the crouching range and the walking range off the pack's centre.
    const off = { x: packAt.x, z: packAt.z + (HUNTER_SIGHT.darkMetres * (1 + HUNTER_SIGHT.crouchShare)) / 2 }
    const walking = run(raptors, 30, () => ({ at: off }))
    const crouched = run(raptors, 30, () => ({ at: off, stance: 'crouch' }))
    expect(walking.seen.at(-1)?.[0]?.noticed).toBeGreaterThan(0)
    expect(crouched.seen.at(-1)?.[0]?.noticed).toBe(0)
  })

  test('breaking sight runs the clock back: a warned pack goes back to ignoring and feeding', () => {
    const near = { x: packAt.x, z: packAt.z + 9 }
    // Stand in its sight past the first mark, then step behind a wall.
    const wall = { id: 'wall', shape: { kind: 'box' as const, min: { x: packAt.x - 10, z: packAt.z + 10 }, max: { x: packAt.x + 10, z: packAt.z + 11 } }, blocksMove: true, blocksSight: true }
    const walled: BreachLevel = { ...raptors, geometry: { ...raptors.geometry, colliders: [wall] } }
    const warnTicks = Math.ceil((HUNTER_SIGHT.warnSeconds + 0.5) * TICK_HZ)
    const back = Math.ceil(((HUNTER_SIGHT.warnSeconds + 0.5) / HUNTER_SIGHT.backRate) * TICK_HZ) + 2
    const r = run(walled, warnTicks + back, (t) => ({ at: t < warnTicks ? near : { x: packAt.x, z: packAt.z + 14 } }))
    expect(r.seen[warnTicks - 1]?.[0]?.state).toBe('warning')
    expect(r.seen.at(-1)?.every((a) => a.state === 'ignoring' && a.noticed === 0)).toBe(true)
    expect(r.actors.at(-1)?.every((a) => a.mode === 'feeding')).toBe(true)
    expect(r.hits).toEqual([])
  })

  test('noticing, it looks up and faces you; warned, it shadows you no farther than its ground', () => {
    // Stand 10 m south of the pack: inside the dark range.
    const spot = { x: packAt.x, z: packAt.z + 10 }
    const r = run(raptors, Math.ceil((HUNTER_SIGHT.warnSeconds + 1) * TICK_HZ), () => ({ at: spot }))
    const looking = r.actors[5]
    // Facing south (yaw pi or -pi faces +z).
    for (const a of looking ?? []) expect(Math.abs(Math.cos(a.facing))).toBeGreaterThan(0.9)
    for (const a of r.actors.at(-1) ?? []) {
      expect(a.mode).toBe('stalk')
      expect(distance(a.at, packAt)).toBeLessThanOrEqual(HUNTER_SIGHT.tetherMetres + 0.5)
    }
    expect(r.hits).toEqual([])
  })

  test('the small ones and a quiet walk: compies at one metre never notice', () => {
    const r = run(withPack('compy'), WALK_TICKS, walkPast(10))
    expect(r.seen.every((a) => a.every((x) => x.noticed === 0 && x.state === 'ignoring'))).toBe(true)
  })

  test('nothing sees you inside a station or in the door\'s grace', () => {
    const near = { at: { x: packAt.x, z: packAt.z + 4 } }
    expect(run(raptors, 90, () => ({ ...near, inside: cell(10, 10) })).seen.at(-1)?.[0]?.noticed).toBe(0)
    expect(run(raptors, 90, () => near, { doorGrace: true }).seen.at(-1)?.[0]?.noticed).toBe(0)
  })
})

describe('R57, R59: where the light is', () => {
  test('a walk cell is lit only while the relay that powers its lamp is on', () => {
    const on = corridor.relays.map(() => true)
    const off = corridor.relays.map(() => false)
    expect(litAt(corridor, on, corridorPoint(8, 10))).toBe(true)
    expect(litAt(corridor, off, corridorPoint(8, 10))).toBe(false)
    // Open ground has no lamp.
    expect(litAt(corridor, on, corridorPoint(8, 12))).toBe(false)
  })
})
