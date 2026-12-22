/**
 * The land by rule (src/contract/land.ts; docs/design/round-13/land-by-rule.md) on the three test parks as the test door lays
 * it: where feet stand and what stops them, what is seen over the ground, that everywhere the night sends a player can be
 * got to and out of again, and that each zone's ways across it can be walked.
 */
import { describe, expect, it } from 'vitest'
import type { Actor, PlayerState } from '../../contract/breach.ts'
import type { LandLevel } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { eventsOf, fromCheckpoint, hold, tick, toward, walkTo, type Played } from '../scripted/roomBot.ts'
import { flatNight, landNightOf } from '../testing/landNight.ts'
import { reachOf, unreached } from '../testing/landReach.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { LAND } from '../data/land.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { footingAt, groundOf, placedAt, sampleAt } from './ground.ts'
import { withLand } from './lay.ts'
import { along } from './place/cuts.ts'
import { landOf } from './place/place.ts'
import { SIDES } from './place/site.ts'
import { animalSees, lampLights } from './sight.ts'

type Landed = BreachLevel & { readonly land: LandLevel }
const nights = REFERENCE_PARK_NAMES.map((name) => ({ name, act: landNightOf(name) }))
const act = nights[0]!.act
const level = act.level as Landed
const { land } = level
const g = groundOf(land)
const door = fromCheckpoint(act)
/** A night from its checkpoint with nothing alive in it. */
const emptied = (p: Played): Played => ({ ...p, act: { ...p.act, breach: { ...p.act.breach, actors: p.act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } } })
const empty = emptied(door)

const stood = (p: Played, at: Vec2, stance: PlayerState['stance'] = 'walk', y = placedAt(groundOf(p.act.level.land!), at)): PlayerState => ({ ...p.act.breach.player, at, stance, inside: null, underground: null, land: { y, eye: stance === 'crouch' ? LAND.eye.crouch : LAND.eye.stand } })
const placed = (p: Played, at: Vec2, y?: number): Played => ({ ...p, act: { ...p.act, breach: { ...p.act.breach, player: stood(p, at, 'walk', y) } } })
const hunter = (at: Vec2): Actor => ({ ...door.act.breach.actors.find((a) => a.kind === 'velociraptor')!, at, foot: placedAt(g, at), facing: 0 })
const feet = (p: Played): number => p.act.breach.player.land!.y
const seconds = (p: Played, n: number, to: Vec2): Played => {
  let s = p
  for (let i = 0; i < n * 30; i++) s = tick(s, toward(s, to))
  return s
}

describe('the switch off', () => {
  const flat = flatNight('compact')
  it('a night without the land has none, and its people and animals stand at no height', () => {
    expect(flat.level.land).toBeUndefined()
    expect(flat.breach.player.land).toBeUndefined()
    expect(flat.breach.actors.every((a) => a.foot === undefined)).toBe(true)
  })
  it('a night without the map is left as it is', () => {
    const { way: _w, ...bare } = flat.level
    const plain = { ...flat, level: bare }
    expect(withLand(plain)).toBe(plain)
  })
  it('the same park gives the same land', () => {
    expect(JSON.stringify(landOf(flat.level, flat.park))).toBe(JSON.stringify(land))
  })
})

describe('feet and edges', () => {
  // A side guests look in from, at a place on it with nothing standing there.
  const { pen, sides } = land.haha.find((h) => land.zones[0]!.pens.includes(h.pen))!
  const box = land.pits.find((p) => p.pen === pen)!.box
  const { out } = SIDES.find((s) => s.side === sides[0])!
  const reach = reachOf(level)
  const wall = [0.3, 0.4, 0.5, 0.6, 0.7].map((t) => along(box, sides[0]!, t, out, 0)).find((p) => [-4, -3, -2, 1.6, 2.6].every((d) => reach.at(add(p, scale(out, d))) !== undefined))!
  const over = add(wall, scale(out, 1.6))
  const floor = add(wall, scale(out, -4))
  it('a pen is dropped into from its guests’ wall, heard as a run is, and not climbed out of', () => {
    const top = placed(empty, over)
    expect(feet(top)).toBeGreaterThan(-0.3)
    const down = seconds(top, 2.2, floor)
    expect(feet(down)).toBeLessThan(-1.3)
    expect(eventsOf(down, 'noise').some((e) => e.noise.kind === 'sprint')).toBe(true)
    const back = seconds(down, 3, add(wall, scale(out, 5)))
    expect(feet(back)).toBeLessThan(-1.3)
  })
  it('a footbridge is walked over, and what it crosses walked under it', () => {
    const c = land.crossings.find((x) => x.kind === 'deck')!
    const middle = scale(add(c.a, c.b), 0.5)
    expect(footingAt(g, middle, c.upper)).toBe(c.upper)
    expect(footingAt(g, middle, c.lower)).toBeLessThan(-1.5)
    const across = walkTo(placed(empty, c.a), c.b, { straight: true, seconds: 20 })
    expect(distance(across.act.breach.player.at, c.b)).toBeLessThan(0.7)
    expect(feet(across)).toBeGreaterThan(-0.6)
  })
  it('a drain is crept through bent double into its pen', () => {
    const c = land.crossings.find((x) => x.id.startsWith('drain:'))!
    const through = walkTo(placed(empty, c.a, c.lower), scale(add(c.a, c.b), 0.5), { straight: true, seconds: 40 })
    expect(through.act.breach.player.land!.pipe).toBe(true)
    expect(through.act.breach.player.stance).toBe('crouch')
    const inside = walkTo(through, add(c.b, scale({ x: c.b.x - c.a.x, z: c.b.z - c.a.z }, 2 / distance(c.a, c.b))), { straight: true, seconds: 40 })
    expect(sampleAt(g, inside.act.breach.player.at.x, inside.act.breach.player.at.z).out).toBeLessThan(0)
  })
  it('a crouch brings the eye down', () => {
    expect(hold(empty, 1, { crouch: true }).act.breach.player.land!.eye).toBeCloseTo(LAND.eye.crouch)
    expect(hold(empty, 1).act.breach.player.land!.eye).toBeCloseTo(LAND.eye.stand)
  })
})

describe('what is seen over the ground', () => {
  it('a bank between hides you from what stands at its other foot', () => {
    // Across the nearest bank higher than a man: level ground on both sides of it.
    const reach = reachOf(level)
    for (let z = 200; z < 440; z += 3) for (let x = 24; x < 690; x += 3) {
      const [a, b, top] = [{ x: x - 9, z }, { x: x + 9, z }, sampleAt(g, x, z)]
      if (top.out < 1 || top.top < 2.4 || Math.abs(placedAt(g, a)) > 0.3 || Math.abs(placedAt(g, b)) > 0.3 || reach.at(a) === undefined || reach.at(b) === undefined) continue
      expect(animalSees(level, hunter(b), stood(door, a))).toBe(false)
      return
    }
    throw new Error('no bank to stand behind')
  })
  it('a lamp lights who stands by it and not who stands in a cut beside it', () => {
    const [lit] = land.lamps.filter((l) => l.on && sampleAt(g, l.at.x, l.at.z).out > 1)
    expect(lampLights(level, stood(door, { x: lit!.at.x + 1, z: lit!.at.z }))).toBe(true)
    expect(lampLights(level, stood(door, { x: lit!.at.x + 30, z: lit!.at.z }))).toBe(false)
  })
})

describe.each(nights)('$name', ({ act: night }) => {
  const at = night.level as Landed
  const reach = reachOf(at)
  it('everywhere the night sends a player can be got to', () => {
    expect(unreached(at, reach)).toEqual([])
  })
  it('nothing holds a player: from everywhere reached there is a way back', () => {
    expect(reach.held.map((p) => `${p.x},${p.z}`)).toEqual([])
  })
  it('no two zones are made alike', () => {
    const makes = at.land.zones.map((z) => z.character)
    expect(new Set(makes).size).toBe(makes.length)
  })
  it('its zone with a room is crossed three ways that differ in kind, each walked to its end', () => {
    const zone = at.land.zones[0]!
    expect(zone.ways.map((w) => w.kind)).toEqual(['quick', 'hidden', 'risk'])
    for (const w of zone.ways) {
      let p = placed(emptied(fromCheckpoint(night)), w.at[0]!)
      for (const q of w.at) p = walkTo(p, q, { straight: true, within: 0.9, seconds: 40 })
      expect(distance(p.act.breach.player.at, w.at.at(-1)!), w.kind).toBeLessThan(1.6)
    }
  })
})
