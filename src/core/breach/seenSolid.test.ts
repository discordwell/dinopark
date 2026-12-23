/**
 * 2026-12-23: in the one night what is seen stops you and what stops you is seen, at the places a fresh player found it untrue: a torn
 * fence's bent rail he walked through (one-1, 370 to 372), a door's leaf, a wreck's empty corners that held him (one-4, 260 to 283), and the block a
 * hatch's lid leans back on.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type PlayerState } from '../../contract/breach.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt, moveBody, worldOf } from '../ground/world.ts'
import { oneNight } from '../testing/oneNight.ts'
import { breachScenery, breachView } from '../view/firstPersonView.ts'
import { ART } from '../view/roomPieces.ts'
import { clearBelow, tunnelLegs } from './roomPlace.ts'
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
  // one-2, 588: "Walked through a door leaf".
  it('stands open along the wall and in your way there: you go by its middle, an arm off the steel', () => {
    for (const room of level.rooms!) for (const h of room.hatches) {
      const [a, b] = tunnelLegs(h)[0]!
      const d = distance(a, b)
      const u = { x: (b.x - a.x) / d, z: (b.z - a.z) / d }
      /** `on` metres into the tunnel from the room and `left` of its middle, as you go in. */
      const of = (on: number, left: number): Vec2 => ({ x: a.x + u.x * on + u.z * left, z: a.z + u.z * on - u.x * left })
      const leaf = breachView({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at: of(1.5, 0), underground: h.pen, inside: null } } }, []).entities.find((e) => e.asset === ART.door && distance(e.at, a) < 0.1)!
      expect(leaf.clipTime).toBe(1)
      // Where its hinge is drawn: 1.16 m along its own -X.
      const hinge = { x: leaf.at.x - 1.16 * Math.cos(leaf.facing), z: leaf.at.z + 1.16 * Math.sin(leaf.facing) }
      expect(distance(hinge, of(0, 1.16))).toBeLessThan(0.01)
      for (const on of [0.8, 1.5, 2.3]) {
        expect(clearBelow(room, of(on, 0.8)), `pen ${h.pen}, ${on} m in`).toBe(false)
        expect(clearBelow(room, of(on, 0.5))).toBe(true)
        expect(clearBelow(room, of(on, -0.8))).toBe(true)
      }
      expect(clearBelow(room, of(3.2, 0.8))).toBe(true)
    }
  })
})

describe("a hatch's block", () => {
  it('is walked round and not through', () => {
    for (const h of level.rooms!.flatMap((r) => r.hatches)) {
      const d = distance(h.at, h.gate.at)
      const front = { x: (h.gate.at.x - h.at.x) / d, z: (h.gate.at.z - h.at.z) / d }
      const of = (x: number, z: number): Vec2 => ({ x: h.at.x + front.x * z - front.z * x, z: h.at.z + front.z * z + front.x * x })
      expect(arrives(of(1.3, -3.2), of(1.3, 0.4)), `pen ${h.pen}`).toBe(false)
    }
  })
})
