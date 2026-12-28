/**
 * Regression (2026-12-26, a scripted night, island 16, 34 minutes on; the coordinator asked whether a person can meet it, and he can): in the hatchery's tunnel, whose door stands half a metre from its
 * corner, the door's steel frame was asked after along that half metre alone, and so stood in the way down the whole tunnel, a strip through its middle for 290 m. Walked beside it is not noticed; the
 * barrow that rolls out of the dark put him into it, and from there no step was taken any more, for the rest of the night. In 24 islands two of 579 tunnels are so.
 */
import { describe, expect, it } from 'vitest'
import type { ZoneHatch, ZoneRoom } from '../../contract/room.ts'
import { PLAYER } from '../data/breach.ts'
import { ROOM } from '../data/room.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { penId } from '../ids.ts'
import { HALL_IDS, HALLS } from '../data/halls.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { clearBelow, hallBoxes, inTheRoom, walkBelow } from './roomPlace.ts'
import { alongTunnel, tunnelMetres } from './tunnelHappens.ts'

const hatch = (pen: number, mouth: Vec2, at: Vec2, bend?: Vec2): ZoneHatch => ({ pen: penId(pen), hold: 'out', at, facing: 0, mouth, ...(bend === undefined ? {} : { bend }), gate: { at, facing: 0, inside: at, outside: at }, fence: 'whole' }) as unknown as ZoneHatch
/** A hall at the origin, 24 by 20: a tunnel out of its south wall that turns half a metre behind its door, as island 16's does; one that turns after 1.5 m; and a straight one. */
const NEAR = hatch(1, { x: 4, z: 10 }, { x: -240, z: 10.5 }, { x: 4, z: 10.5 }), LATER = hatch(2, { x: 4, z: -10 }, { x: -240, z: -11.5 }, { x: 4, z: -11.5 }), STRAIGHT = hatch(3, { x: 12, z: 0 }, { x: 200, z: 0 })
const room = { zone: { min: { x: -400, z: -400 }, max: { x: 400, z: 400 } }, room: { at: { x: 0, z: 0 }, half: { x: 12, z: 10 } }, mast: { at: { x: 0, z: 0 }, cell: 0 }, lever: { at: { x: -10, z: 0 }, facing: Math.PI / 2 }, hatches: [NEAR, LATER, STRAIGHT], hall: 'hatchery', silence: 'nobody' } as unknown as ZoneRoom
const free = ROOM.tunnelWidthMetres / 2 - PLAYER.radius - 0.02

describe('a tunnel is clear from wall to wall', () => {
  it.each([['turns half a metre behind its door', NEAR], ['turns after a metre and a half', LATER], ['runs straight', STRAIGHT]] as const)('the one that %s', (_name, h) => {
    for (let m = 20; m < tunnelMetres(h) - 5; m += 7) for (const s of [-free, -0.5, 0, 0.5, free]) {
      const { at, dir } = alongTunnel(h, m)
      expect(clearBelow(room, { x: at.x + dir.z * s, z: at.z - dir.x * s }), `${m} m along, ${s} off its middle`).toBe(true)
    }
  })
  it('and is walked down its middle straight at its door, and out into the hall', () => {
    for (const h of [NEAR, LATER, STRAIGHT]) {
      const mouth = h.mouth, bend = h.bend ?? mouth, into = { x: h === STRAIGHT ? -1 : 0, z: h === NEAR ? -1 : h === LATER ? 1 : 0 }
      let p = alongTunnel(h, 30).at
      for (const to of [bend, { x: mouth.x + into.x * 2, z: mouth.z + into.z * 2 }]) for (let i = 0; i < 600 && distance(p, to) > 0.12; i++) {
        const d = distance(p, to)
        p = walkBelow(room, p, { x: ((to.x - p.x) / d) * 0.1, z: ((to.z - p.z) / d) * 0.1 })
      }
      expect(inTheRoom(room, p), `pen ${h.pen}: he is in the hall`).toBe(true)
    }
  })
  it('and its door\'s frame stands where it is drawn: through the middle of it one goes, and by its sides not', () => {
    const inFrame = ROOM_ART.door.deep / 2
    expect(clearBelow(room, { x: 12 + inFrame, z: 0 })).toBe(true)
    expect(clearBelow(room, { x: 12 + inFrame, z: ROOM_ART.door.half })).toBe(false)
    expect(clearBelow(room, { x: 4, z: 10 + inFrame })).toBe(true)
  })
})

describe('nobody is held below', () => {
  // 601 (playtest far-11, 2026-12-27, in the town road's hall): "stuck 5 s on the locker's side in the dark".
  it('whoever walks square at the narrow side of something in a hall, along its length, is by it soon', () => {
    let tried = 0
    const held: string[] = []
    for (const id of HALL_IDS) {
      const { half } = HALLS[id], of = { ...room, hall: id, hatches: [], room: { at: { x: 0, z: 0 }, half: { x: half.long, z: half.wide } }, lever: { at: { x: -half.long + 1, z: 0 }, facing: Math.PI / 2 } } as unknown as ZoneRoom
      for (const b of hallBoxes(of)) for (const alongX of [true, false]) {
        const [wide, long] = alongX ? [b.max.z - b.min.z, b.max.x - b.min.x] : [b.max.x - b.min.x, b.max.z - b.min.z]
        if (wide > 1.1 || long < wide) continue
        for (const way of [1, -1]) for (const off of [-0.3, 0, 0.3]) {
          const mid = { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 }, u = alongX ? { x: way, z: 0 } : { x: 0, z: way }, side = { x: -u.z, z: u.x }
          const at = (on: number, aside: number): Vec2 => ({ x: mid.x + u.x * on + side.x * aside, z: mid.z + u.z * on + side.z * aside }), start = at(-long / 2 - 0.9, off * wide)
          // Where there is a way by it at all: some strip beside it, from before it to well along it.
          const by = [1, -1].some((s) => Array.from({ length: 12 }, (_, k) => -long / 2 - 0.9 + k * 0.25).every((on) => clearBelow(of, at(on, s * (wide / 2 + PLAYER.radius + 0.05)))))
          if (!by || !clearBelow(of, start)) continue
          tried++
          let p = start
          for (let t = 0; t < 2.5; t += TICK_SECONDS) p = walkBelow(of, p, { x: u.x * PLAYER.walk * TICK_SECONDS, z: u.z * PLAYER.walk * TICK_SECONDS })
          if ((p.x - start.x) * u.x + (p.z - start.z) * u.z < 1.8) held.push(`${id} at ${mid.x.toFixed(1)}, ${mid.z.toFixed(1)}, ${wide.toFixed(1)} by ${long.toFixed(1)}, going ${u.x},${u.z}`)
        }
      }
    }
    expect(tried).toBeGreaterThan(40)
    expect(held).toEqual([])
  })
  it('whoever stands where one cannot stand comes out of it by walking, whichever way he goes', () => {
    // Against the tunnel's wall, and half a metre into it; and behind the steel of the door's frame.
    const { at, dir } = alongTunnel(STRAIGHT, 60)
    const places: readonly Vec2[] = [1.2, 1.6, -1.6].map((s) => ({ x: at.x + dir.z * s, z: at.z - dir.x * s })).concat([{ x: 12.3, z: 1.1 }, { x: 12.3, z: -1.1 }])
    for (const from of places) for (let k = 0; k < 8; k++) {
      expect(clearBelow(room, from)).toBe(false)
      let p = from
      for (let i = 0; i < 60; i++) p = walkBelow(room, p, { x: Math.cos((k * Math.PI) / 4) * 0.1, z: Math.sin((k * Math.PI) / 4) * 0.1 })
      expect(clearBelow(room, p), `from ${from.x},${from.z} going ${k * 45} degrees`).toBe(true)
      expect(distance(p, from)).toBeGreaterThan(0)
    }
  })
})
