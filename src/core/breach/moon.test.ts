/** R424: the one tear in the cloud of a night: when it comes, that it comes once, and that whoever the picture shows in its light the rules have in it. */
import { describe, expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { Tick } from '../../contract/ids.ts'
import type { Journey, RoadSpec } from '../../contract/journey.ts'
import { MOON } from '../data/moon.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, forward, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { roadNight } from '../journey/road.ts'
import { pointAlong } from '../journey/roadLine.ts'
import { groundOf, surfaceAt } from '../land/ground.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { coverBy, inMoon, moonNow, stepMoon, topsOf, worthAMoon } from './moon.ts'

const spec: RoadSpec = { seed: 17, zones: ZONES, from: 'landing', to: [AT.hatchery, AT.stables], late: 0, bad: [1, 1], hunters: ['velociraptor'], wild: 'triceratops', strays: [] }
const act = roadNight(spec, oneNight('compact')), { level } = act, land = level.land!, line = level.road!.lines[0]!
const journey = { seen: ['landing'] } as unknown as Journey
/** Along the road, he looks where it goes. */
const place = (s: number): { readonly at: Vec2; readonly yaw: number } => { const q = pointAlong(line, s); return { at: q.at, yaw: Math.atan2(-q.along.x, -q.along.z) } }
const places = Array.from({ length: 200 }, (_, i) => place(20 + 2 * i))
const watered = places.find((p) => worthAMoon(land, p.at, p.yaw, 1))!, dry = places.find((p) => !worthAMoon(land, p.at, p.yaw, 9))!
const him = (p: { readonly at: Vec2; readonly yaw: number }, seconds = 60): BreachState => ({ ...act.breach, tick: (seconds * TICK_HZ) as Tick, opening: null, hands: act.breach.hands ?? ({} as NonNullable<BreachState['hands']>), actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...act.breach.player, ...p, underground: null } })

describe('the tear in the cloud', () => {
  it('comes before water with nothing after him, and once', () => {
    const b = stepMoon(level, him(watered), journey)
    expect(b.moon).toBeDefined()
    expect(distance(b.moon!.at, watered.at)).toBeCloseTo(MOON.ahead, 5)
    const after = { ...b, tick: (b.tick + (MOON.seconds + 60) * TICK_HZ) as Tick }
    expect(moonNow(after)).toBeNull()
    expect(stepMoon(level, after, journey).moon).toEqual(b.moon)
    // On a leg before.
    expect(moonNow({ ...b, moon: { ...b.moon!, from: -1 } })).toBeNull()
  })
  it('does not come where nothing lies before him, in an area, as he sets out, or with something by him', () => {
    expect(stepMoon(level, him(dry), journey).moon).toBeUndefined()
    const { road: _road, ...area } = level
    expect(stepMoon(area, him(watered), journey).moon).toBeUndefined()
    expect(stepMoon(level, him(watered, 5), journey).moon).toBeUndefined()
    const b = him(watered), near = b.actors.findIndex((a) => a.pack !== null)
    expect(near).toBeGreaterThanOrEqual(0)
    expect(stepMoon(level, { ...b, actors: b.actors.map((a, i) => (i === near ? { ...a, mode: 'prowl' as unknown as typeof a.mode, at: { x: watered.at.x + 8, z: watered.at.z } } : a)) }, journey).moon).toBeUndefined()
  })
  it('opens and shuts slowly enough to stop or to run, and is gone within half a minute', () => {
    const b = stepMoon(level, him(watered), journey), open = (t: number): number => moonNow({ ...b, tick: (b.tick + t * TICK_HZ) as Tick })?.open ?? 0
    for (const t of [0, 1, 2, 3, MOON.seconds - 3, MOON.seconds - 1]) expect(open(t), `${t} s`).toBeLessThan(0.5)
    expect(open(MOON.seconds / 2)).toBe(1)
    expect(MOON.seconds).toBeLessThanOrEqual(30)
    expect(open(MOON.seconds)).toBe(0)
  })
  it('does not come where there is nothing to go behind', () => {
    const bare = { ...land, stands: [], runs: [] }, flat = { ...level, land: bare }
    const open = places.filter((p) => worthAMoon(bare, p.at, p.yaw, 1) && !coverBy(bare, p.at, p.yaw))
    expect(open.length).toBeGreaterThan(0)
    for (const p of open) expect(stepMoon(flat, him(p), journey).moon).toBeUndefined()
  })
})

describe('who stands in its light', () => {
  const b0 = stepMoon(level, him(watered), journey), b = { ...b0, tick: (b0.tick + (MOON.seconds / 2) * TICK_HZ) as Tick }, { at: middle, yaw } = moonNow(b)!
  const breast = (p: Vec2): { readonly x: number; readonly y: number; readonly z: number } => ({ ...p, y: groundAt(level, p) + 1.2 })
  const about = Array.from({ length: 400 }, (_, i) => ({ x: middle.x + ((i % 20) - 9.5) * 5, z: middle.z + (Math.floor(i / 20) - 9.5) * 5 }))
  it('is whoever is within its reach and in no shadow, while it is open', () => {
    const inside = about.filter((p) => distance(p, middle) < MOON.radius), lit = inside.filter((p) => inMoon(level, b, breast(p)))
    expect(lit.length).toBeGreaterThan(inside.length * 0.5)
    expect(about.filter((p) => distance(p, middle) >= MOON.radius).some((p) => inMoon(level, b, breast(p)))).toBe(false)
    expect(lit.some((p) => inMoon(level, b0, breast(p)))).toBe(false)
  })
  it('is not one behind a tree that stands between him and the moon', () => {
    const to = forward(yaw), g = groundOf(land), tops = topsOf(land), { min } = land.bounds
    const behind = land.stands.filter((s) => s.kind === 'tree').map((s) => ({ x: s.at.x - to.x * 4.5, z: s.at.z - to.z * 4.5 })).filter((p) => tops.high[Math.round(p.z - min.z) * tops.cols + Math.round(p.x - min.x)] === 0 && surfaceAt(g, p.x, p.z) > -1)
    expect(behind.length).toBeGreaterThan(3)
    // The light lies on each of them as on the first.
    for (const p of behind) expect(inMoon(level, { ...b, moon: { ...b.moon!, at: p } }, breast(p))).toBe(false)
  })
})
