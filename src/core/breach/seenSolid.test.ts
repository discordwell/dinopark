/**
 * 2026-12-23: in the one night what is seen stops you and what stops you is seen, at the places a fresh player found it untrue: a torn
 * fence's bent rail he walked through (one-1, 370 to 372), a door's leaf, a wreck's empty corners that held him (one-4, 260 to 283), and the block a
 * hatch's lid leans back on.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type PlayerState } from '../../contract/breach.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { signedDistance } from '../geom/shapes.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { fitsAt, groundAt, moveBody, worldOf } from '../ground/world.ts'
import { groundOf, intoTheCut } from '../land/ground.ts'
import { oneNight, stepNight } from '../testing/oneNight.ts'
import { breachScenery } from '../view/firstPersonView.ts'
import { clearBelow, tunnelLegs, walkBelow } from './roomPlace.ts'
import { movePlayer } from './player.ts'
import { onThing } from './wayBodies.ts'

const act = oneNight('compact')
const { level } = act

/** Where you stand after walking straight at `to` for as long as it takes and a second more. */
function walked(from: Vec2, to: Vec2): Vec2 {
  let p: PlayerState = { ...act.breach.player, at: from, feet: groundAt(level, from), inside: null, underground: null, stance: 'walk', stoop: 0 }
  for (let t = 0; t < distance(from, to) / 2 + 1 && distance(p.at, to) > 0.15; t += TICK_SECONDS) {
    p = movePlayer(level, p, { ...IDLE_INPUT, moveZ: 1, yawDelta: Math.atan2(-(to.x - p.at.x), -(to.z - p.at.z)) - p.yaw }, TICK_SECONDS).player
  }
  return p.at
}
const arrives = (from: Vec2, to: Vec2): boolean => distance(walked(from, to), to) < 0.3

describe('a torn fence', () => {
  const bay = breachScenery(level, act.park).entities.find((e) => e.key.startsWith('pen:3:broken:west:0'))!
  /** A point of the bay's own frame, +Z out of the pen. */
  const of = (x: number, z: number): Vec2 => ({ x: bay.at.x + x * Math.cos(bay.facing) + z * Math.sin(bay.facing), z: bay.at.z - x * Math.sin(bay.facing) + z * Math.cos(bay.facing) })

  it('stops you at its bent rails and its posts, and lets you through its middle', () => {
    expect(arrives(of(-2.3, 3), of(-2.3, -1.5))).toBe(false)
    expect(arrives(of(2.2, 3), of(2.2, -1.5))).toBe(false)
    expect(arrives(of(-0.4, 3), of(-0.4, -1.5))).toBe(true)
  })

  it('stops nothing that tore it', () => {
    const w = worldOf(level)
    let at = of(2.2, 3)
    const to = of(2.2, -1.5)
    for (let i = 0; i < 60; i++) at = moveBody(w, at, groundAt(level, at), { x: (to.x - of(2.2, 3).x) / 60, z: (to.z - of(2.2, 3).z) / 60 }, 0.4, 1.55, TICK_SECONDS, true).at
    expect(distance(at, to)).toBeLessThan(0.1)
  })
})

describe('a wrecked helicopter', () => {
  it('stops you at its cabin, and not where nothing of it is', () => {
    const wreck = level.way!.airfield.wrecks[0]!
    const of = (x: number, z: number): Vec2 => onThing(wreck.at, wreck.yaw, [x, z])
    // Its nose is narrower than its skids: beside it the ground is free.
    expect(arrives(of(-1.6, 6), of(-1.6, 3.1))).toBe(true)
    expect(arrives(of(0.4, 6), of(0.4, 0))).toBe(false)
  })
})

describe("a tunnel's pressure door", () => {
  // two-1, 986 to 1001 and two-4, 1629: the open leaf stood in the tunnel, in the way of whoever walked by the wall it hung along; two-3, 1543 to 1578: one slid to and fro
  // along its frame for 35 seconds, the way through a hand's width aside.
  it('is a way as wide as it is drawn, with nothing standing in the tunnel behind it, and one who pushes at its frame comes to it', () => {
    for (const room of level.rooms!) for (const h of room.hatches) {
      const [a, b] = tunnelLegs(h)[0]!
      const d = distance(a, b)
      const u = { x: (b.x - a.x) / d, z: (b.z - a.z) / d }
      /** `on` metres into the tunnel from the room and `left` of its middle, as you go in. */
      const of = (on: number, left: number): Vec2 => ({ x: a.x + u.x * on + u.z * left, z: a.z + u.z * on - u.x * left })
      for (const side of [-1, 1]) {
        expect(clearBelow(room, of(0, side * 0.75))).toBe(true)
        expect(clearBelow(room, of(0, side * 1.1))).toBe(false)
        for (const on of [0.9, 1.5, 2.3]) expect(clearBelow(room, of(on, side * 1.05)), `pen ${h.pen}, ${on} m in`).toBe(true)
        // Straight at the frame from the room, and from the tunnel along its wall.
        for (const [from, way] of [[of(-1, side * 1.35), 1], [of(3, side * 1.05), -1]] as const) {
          let at = from
          for (let t = 0; t < 2.5; t += TICK_SECONDS) at = walkBelow(room, at, { x: u.x * way * 3 * TICK_SECONDS, z: u.z * way * 3 * TICK_SECONDS })
          expect(((at.x - a.x) * u.x + (at.z - a.z) * u.z) * way, `pen ${h.pen}, ${side}, ${way}`).toBeGreaterThan(1)
        }
      }
    }
  })
})

describe('where nothing stops you', () => {
  /** You, set down and walking ahead with W held, upright, for so many seconds: how far you got, and the knocks that were heard. */
  function ahead(from: Vec2, to: Vec2, seconds: number, feet = groundAt(level, from)): { readonly metres: number; readonly knocks: number } {
    let now = act
    now = { ...now, breach: { ...now.breach, opening: null, actors: [], attention: [], player: { ...now.breach.player, at: from, feet, yaw: Math.atan2(-(to.x - from.x), -(to.z - from.z)), pitch: 0, inside: null, underground: null, stance: 'walk', stoop: 0 } } }
    let knocks = 0
    for (let t = 0; t < seconds; t += TICK_SECONDS) {
      const r = stepNight(now, { ...IDLE_INPUT, moveZ: 1 })
      now = r.act
      knocks += r.events.filter((e) => e.kind === 'blocked').length
    }
    return { metres: distance(now.breach.player.at, from), knocks }
  }
  // two-4, 133 to 139 and 2831: "Grass banks that look walkable: some are, some are a wall. I never learned which."
  it('a cut’s edge no higher than your waist is got up on, and one that is higher is not', () => {
    const w = worldOf(level)
    const g = groundOf(level.land!)
    const tried = { low: 0, high: 0 }
    for (const e of g.edges) {
      const tall = e.high - e.low
      const kind = tall > 0.55 && tall < 0.85 ? 'low' : tall > 1.3 ? 'high' : null
      if (kind === null || tried[kind] >= 8) continue
      const n = intoTheCut(g, e)
      const on = (m: number): Vec2 => ({ x: (e.a.x + e.b.x) / 2 + n.x * m, z: (e.a.z + e.b.z) / 2 + n.z * m })
      if (![1.4, 0.9, -0.9, -1.4].every((m) => fitsAt(w, on(m), groundAt(level, on(m)), 0.45, 1.72))) continue
      // Where the length beside it is a higher one, that stops you.
      if (kind === 'low' && !fitsAt(w, on(0), e.low, 0.45, 1.72)) continue
      tried[kind]++
      const { metres } = ahead(on(1.4), on(-1.4), 2.5)
      if (kind === 'low') expect(metres, `${e.a.x},${e.a.z}`).toBeGreaterThan(2)
      else expect(metres, `${e.a.x},${e.a.z}`).toBeLessThan(1.6)
    }
    expect(tried.low).toBeGreaterThan(0)
    expect(tried.high).toBe(8)
  })
  // two-4, 047 to 057 and 116 to 125: a shoulder at every step.
  it('a culvert is crept through without a knock, by one who walked into it upright too', () => {
    const pipes = level.land!.crossings.filter((c) => c.kind === 'pipe' && distance(c.a, c.b) > 8)
    expect(pipes.length).toBeGreaterThan(1)
    for (const c of pipes) {
      const l = distance(c.a, c.b)
      const on = (m: number): Vec2 => ({ x: c.a.x + ((c.b.x - c.a.x) * m) / l, z: c.a.z + ((c.b.z - c.a.z) * m) / l })
      const { metres, knocks } = ahead(on(1), on(l - 1), 4, c.lower)
      expect(metres, c.id).toBeGreaterThan(3.5)
      expect(knocks, c.id).toBe(0)
    }
  })
  it('a bank as steep as one is climbed without a knock', () => {
    const w = worldOf(level)
    const climbs: [Vec2, Vec2][] = []
    for (let x = 30; x < 690 && climbs.length < 12; x += 7) for (let z = 20; z < 460 && climbs.length < 12; z += 7) for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const at = [0, 0.5, 1, 1.5, 2, 2.5, 3].map((m) => ({ x: x + dx * m, z: z + dz * m }))
      const y = at.map((p) => groundAt(level, p))
      if (at.every((p, i) => fitsAt(w, p, y[i]!, 0.5, 1.72) && (i === 0 || (y[i]! - y[i - 1]! > 0.32 && y[i]! - y[i - 1]! < 0.42)))) climbs.push([at[0]!, at[6]!])
    }
    expect(climbs.length).toBeGreaterThan(5)
    for (const [a, b] of climbs) {
      const { metres, knocks } = ahead(a, b, 1.6)
      expect(metres, `${a.x},${a.z}`).toBeGreaterThan(1.8)
      expect(knocks, `${a.x},${a.z}`).toBe(0)
    }
  })
})

describe("a hatch's block", () => {
  it('is walked round and not through', () => {
    for (const h of level.rooms!.flatMap((r) => r.hatches)) {
      const d = distance(h.at, h.gate.at)
      const front = { x: (h.gate.at.x - h.at.x) / d, z: (h.gate.at.z - h.at.z) / d }
      const of = (x: number, z: number): Vec2 => ({ x: h.at.x + front.x * z - front.z * x, z: h.at.z + front.z * z + front.x * x })
      // Since 2026-12-24 he is led round its end (pastThings.ts), and no part of the way lies in it.
      const block = worldOf(level).set.colliders.filter((c) => c.blocksMove && /^hatch:.*block/.test(c.id)), [from, to] = [of(1.3, -3.2), of(1.3, 0.4)]
      let p: PlayerState = { ...act.breach.player, at: from, feet: groundAt(level, from), yaw: Math.atan2(from.x - to.x, from.z - to.z), underground: null, inside: null }, nearest = 9
      for (let t = 0; t < 4 / TICK_SECONDS; t++) { p = movePlayer(level, p, { ...IDLE_INPUT, moveZ: 1 }, TICK_SECONDS).player; nearest = Math.min(nearest, ...block.map((c) => signedDistance(c.shape, p.at).distance)) }
      expect(nearest, `pen ${h.pen}`).toBeGreaterThan(0.18)
    }
  })
})
