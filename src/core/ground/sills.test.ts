/**
 * What looks open is open, or is seen to be shut (555; playtest day-6, 2026-12-27: "a wide open doorway from the kitchen into the dining hall that lets nobody through: a shoulder against a wall 12 times").
 * Every opening of every house that a man could get through and that begins over his knee, walked at from both sides.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput, type PlayerState } from '../../contract/breach.ts'
import type { House } from '../../contract/houses.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { builtColliders, placed } from '../../level/built.ts'
import { corridorBreachState, corridorLevel } from '../../testing/levels.ts'
import { leansOn } from '../breach/leansOn.ts'
import { climbs, movePlayer, stoppedShort } from '../breach/player.ts'
import { PLAYER } from '../data/breach.ts'
import { PLANS } from '../data/houses/plans.ts'
import { HEIGHTS } from '../data/ground.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { feetOf, fitsAt, floorAt, groundAt, worldOf } from './world.ts'

const flat = corridorLevel(), MAN = 0.75
const levelOf = (plan: string): BreachLevel => {
  const house: House = { key: 'house', plan, at: { x: 100, z: 100 }, turn: 0 }, bounds = { min: { x: 0, z: 0 }, max: { x: 400, z: 400 } }
  return { ...flat, heights: true, geometry: { ...flat.geometry, bounds, colliders: builtColliders([house]), safeZones: [], groundSpeed: flat.geometry.groundSpeed.map(() => 1) }, tunnels: [], stations: [], grid: flat.grid.map(() => 'open' as const), houses: { area: [bounds], doors: [], houses: [house], rounds: [], feeds: [], gates: {} } } as BreachLevel
}
interface Went { readonly at: Vec2; readonly feet: number; readonly knocks: number; readonly climbed: number; readonly seconds: number; readonly low: boolean; readonly fell: number; readonly hand: number }
/** He walks from `from` toward `to` for so long, or until he is `past` it; `hand`: ticks a hand of his lay on something. */
function walks(level: BreachLevel, from: Vec2, feet: number, to: Vec2, seconds: number, how: Partial<FirstPersonInput> = {}): Went {
  let p: PlayerState = { ...corridorBreachState(flat).player, at: from, feet, stance: 'walk', stoop: 0, sprintLeft: 6, inside: null, underground: null, yaw: Math.atan2(-(to.x - from.x), -(to.z - from.z)), pitch: 0 }, [knocks, climbed, low, fell, hand, t] = [0, 0, false, 0, 0, 0]
  for (; t < seconds * TICK_HZ && distance(p.at, to) > 0.15; t++) {
    const input = { ...IDLE_INPUT, moveZ: 1, ...how }, next = movePlayer(level, p, input, TICK_SECONDS).player, stop = stoppedShort(level, p, next, input, TICK_SECONDS), { stoppedMetres: _s, ...rest } = next
    if (stop.bump !== null) knocks++
    if (climbs(level, p, next)) climbed++
    fell = Math.max(fell, next.fell ?? 0)
    low ||= next.stance === 'crouch' && how.crouch !== true
    p = { ...rest, ...(stop.stoppedMetres === undefined ? {} : { stoppedMetres: stop.stoppedMetres }) } as PlayerState
    if (leansOn(level, p) !== null) hand++
  }
  return { at: p.at, feet: feetOf(level, p), knocks, climbed, seconds: t / TICK_HZ, low, fell, hand }
}

interface Hole { readonly name: string; readonly at: Vec2; readonly on: Vec2; readonly along: Vec2; readonly width: number; readonly half: number; readonly sill: number }
/** Every opening of a plan's walls that stands open wider than a man, told from each of its two sides: `on` the way through. */
const holesOf = (plan: string): Hole[] => PLANS[plan]!.parts.flatMap((w, i) => (w.k !== 'wall' ? [] : (w.open ?? []).filter((o) => (o.fill === 'open' || o.fill === 'broken') && o.from > HEIGHTS.step && o.width > MAN && o.to - o.from > MAN).flatMap((o) => {
  const long = distance(w.a, w.b), along = scale(sub(w.b, w.a), 1 / long), at = placed({ at: { x: 100, z: 100 }, turn: 0 }, add(w.a, scale(along, o.at)))
  return [1, -1].map((s) => ({ name: `${plan} #${i} at ${(at.x - 100).toFixed(1)}, ${(at.z - 100).toFixed(1)}`, at, on: { x: -along.z * s, z: along.x * s }, along, width: o.width, half: w.thick / 2, sill: w.from + o.from }))
})))

describe('an opening that begins over his knee', () => {
  it('lets whoever walks at it over, without a knock, or his hand lies on what holds him, in every house from both sides', () => {
    const held: string[] = [], knocked: string[] = []
    let [over, seen, walled] = [0, 0, 0]
    for (const plan of Object.keys(PLANS)) {
      const level = levelOf(plan), w = worldOf(level)
      for (const h of holesOf(plan)) for (const off of [-0.5, 0, 0.5]) {
        const line = add(h.at, scale(h.along, off * Math.max(0, h.width - 1))), from = add(line, scale(h.on, -(h.half + 1.3))), feet = floorAt(w, from, h.sill)
        // Before him: no higher than his chest over the floor he stands on, and he stands clear there.
        if (h.sill - feet > 1.55 || h.sill - feet <= HEIGHTS.step || !fitsAt(w, from, feet, PLAYER.radius, HEIGHTS.you.stand)) continue
        const went = walks(level, from, feet, add(line, scale(h.on, h.half + 0.6)), 6), beyond = (went.at.x - h.at.x) * h.on.x + (went.at.z - h.at.z) * h.on.z
        // Where a wall or a stack stands close by the window he may well run his shoulder into that.
        const clear = [1, -1].every((s) => { const p = add(line, scale(h.on, s * (h.half + 0.6))); return fitsAt(w, p, floorAt(w, p, h.sill), PLAYER.radius + 0.1, HEIGHTS.you.stand) })
        if (beyond > h.half + PLAYER.radius) { over++; if (went.knocks > 0 && clear) knocked.push(`${h.name}, ${off}: ${went.knocks}`) }
        else if (went.hand > TICK_HZ) seen++
        // Or he looks straight at it: a wall that meets the window's middle from behind.
        else if (collidersIn(w.set, { min: add(went.at, { x: -0.8, z: -0.8 }), max: add(went.at, { x: 0.8, z: 0.8 }) }, (c) => c.blocksMove && c.band!.from <= went.feet + 0.8 && c.band!.to >= went.feet + 0.8).some((c) => signedDistance(c.shape, add(went.at, scale(h.on, 0.15))).distance < PLAYER.radius)) walled++
        else held.push(`${h.name}, from ${h.on.x.toFixed(0)}, ${h.on.z.toFixed(0)}, ${off}: ${beyond.toFixed(2)}, feet ${went.feet.toFixed(2)}, hand ${went.hand}`)
      }
    }
    expect(walled).toBeLessThan(4)
    expect(held).toEqual([])
    expect(knocked).toEqual([])
    expect(over).toBeGreaterThan(150)
  })
})

describe('the kitchen\'s hatch in the hotel', () => {
  const level = levelOf('hotel'), hatch = { x: 158, z: 123.4 }
  it('is got over from both sides in about the time a man takes, low under its head, heard once, and down without a fall', () => {
    for (const s of [1, -1]) for (const sprint of [false, true]) {
      const went = walks(level, add(hatch, { x: 0.8, z: -0.75 * s }), groundAt(level, hatch), add(hatch, { x: 0.8, z: 1.5 * s }), 6, { sprint })
      expect((went.at.z - hatch.z) * s, `${s}`).toBeGreaterThan(0.9)
      // At a run his shoulder is in it before his hands are.
      expect([went.knocks, went.climbed, went.low, went.fell, went.feet]).toEqual([sprint ? 1 : 0, 1, true, 0, 0])
      expect(went.seconds).toBeGreaterThan(1.2)
      expect(went.seconds).toBeLessThan(3)
      expect(went.hand).toBeGreaterThan(6)
    }
  })
  it('is a wall to whoever stands at an upper floor\'s window, and his hand is on its sill', () => {
    // A bedroom's, open, its sill at his waist: no floor beyond.
    const went = walks(level, { x: 123.3, z: 114.4 }, 3.2, { x: 123.3, z: 110 }, 5)
    expect(went.at.z).toBeGreaterThan(112)
    expect(went.feet).toBeCloseTo(3.2, 1)
  })
  it('hides whoever crouches behind it, and lets nobody through who stays down', () => {
    expect(walks(level, add(hatch, { x: 0, z: -1 }), 0, add(hatch, { x: 0, z: 2 }), 4, { crouch: true }).at.z).toBeLessThan(hatch.z)
  })
})
