/** home/world-enclosure, 2026-12-22 (src/contract/world.ts): the ground laid as a real zoo's, what hides you on it, and who gets through what. */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type PlayerState } from '../../contract/breach.ts'
import type { BreachAct, GameState } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceGame } from '../game.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { moveCircle } from '../geom/move.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { levelColliders, walkerColliders } from '../../level/geometry.ts'
import { withWay } from './mapNight.ts'
import { movePlayer } from './player.ts'
import { withRoom } from './room.ts'
import { hunterSees, litAt } from './sight.ts'
import { inWorldRegion, withWorld } from './world.ts'

const act = (park: 'compact' | 'exposed' = 'compact'): BreachAct => {
  const found = referencePark(park)
  return withRoom(withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map'))
}
const laid = withWorld(act(), 'enclosure')
const { level } = laid
const you = (x: number, z: number, stance: PlayerState['stance'] = 'walk'): Pick<PlayerState, 'at' | 'stance'> => ({ at: { x, z }, stance })

/** A night out of the tunnel, the player put at `at` looking along `yaw`, every tick `input`. */
function played(at: Vec2, seconds: number, input: (tick: number) => Partial<typeof IDLE_INPUT>, watch: (s: BreachAct) => void = () => {}, yaw = 0): BreachAct {
  let s: GameState = laid
  while (s.act === 'breach' && s.breach.opening !== null) s = step(s, nextOpeningInput(s))
  const out = s as BreachAct
  s = { ...out, breach: { ...out.breach, player: { ...out.breach.player, at, yaw } } }
  for (let i = 0; i < seconds * TICK_HZ && s.act === 'breach'; i++) {
    s = step(s, { ...IDLE_INPUT, ...input(i) })
    if (s.act === 'breach') watch(s)
  }
  return s as BreachAct
}
function step(s: GameState, input: typeof IDLE_INPUT): GameState {
  const next = advanceGame(s, { act: 'breach', input })
  if (!next.ok) throw new Error(JSON.stringify(next.refusal))
  return next.state
}

describe('the switch', () => {
  it('lays nothing without its name, without the room, or on a park its plan is not drawn for', () => {
    const roomed = act()
    expect(withWorld(roomed, undefined)).toBe(roomed)
    const { room: _none, ...bare } = roomed.level
    const roomless = { ...roomed, level: bare }
    expect(withWorld(roomless, 'enclosure')).toBe(roomless)
    const other = act('exposed')
    expect(withWorld(other, 'enclosure')).toBe(other)
  })

  it('is plain JSON, as every state is', () => {
    expect(JSON.parse(JSON.stringify(level.world))).toEqual(level.world)
  })
})

describe('the edge', () => {
  it('closes the ground by its own walls: everywhere a person can get to from the guard post is ground the world lays', () => {
    const { min, max } = level.geometry.bounds
    const metres = 0.5
    const set = walkerColliders(level, true)
    const cols = Math.floor((max.x - min.x) / metres)
    const seen = new Set<number>()
    const start = { x: 196, z: 108 }
    const queue = [Math.floor(start.z / metres) * cols + Math.floor(start.x / metres)]
    seen.add(queue[0]!)
    const outside: Vec2[] = []
    for (let head = 0; head < queue.length; head++) {
      const [i, j] = [queue[head]! % cols, Math.floor(queue[head]! / cols)]
      const p = { x: (i + 0.5) * metres, z: (j + 0.5) * metres }
      if (!inWorldRegion(level, p, 2)) outside.push(p)
      if (outside.length > 0) break
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const k = (j + dj) * cols + i + di
        if (seen.has(k)) continue
        const to = { x: (i + di + 0.5) * metres, z: (j + dj + 0.5) * metres }
        if (distance(moveCircle(set, p, { x: to.x - p.x, z: to.z - p.z }, 0.35).position, to) > 0.05) continue
        seen.add(k)
        queue.push(k)
      }
    }
    expect(outside).toEqual([])
    // And every pen's hatch is among them.
    for (const h of level.room!.hatches) expect([...seen].some((k) => distance({ x: ((k % cols) + 0.5) * metres, z: (Math.floor(k / cols) + 0.5) * metres }, h.gate.outside) < 1), `pen ${h.pen}`).toBe(true)
  })
})

describe('what hides you', () => {
  // The parapet at the bridge's foot runs along x 205 from z 145 to 151.
  const west = { x: 197, z: 148 }
  it('a parapet hides who crouches behind it, and not who stands', () => {
    expect(hunterSees(level, west, you(206, 148), 'velociraptor')).toBe(true)
    expect(hunterSees(level, west, you(206, 148, 'crouch'), 'velociraptor')).toBe(false)
  })
  it('crouched far behind it you are seen over it, sooner by a taller animal', () => {
    expect(hunterSees(level, west, you(207.4, 148, 'crouch'), 'velociraptor')).toBe(false)
    expect(hunterSees(level, west, you(207.4, 148, 'crouch'), 'dilophosaurus')).toBe(true)
  })
  it('leaves hide who crouches in them, not who stands, and nobody from an animal at their elbow', () => {
    // The bed along the river, x 189 to 203, z 145 to 149.
    const from = { x: 196, z: 156 }
    expect(hunterSees(level, from, you(196, 146.4), 'velociraptor')).toBe(true)
    expect(hunterSees(level, from, you(196, 146.4, 'crouch'), 'velociraptor')).toBe(false)
    expect(hunterSees(level, { x: 196, z: 148.4 }, you(196, 146.4, 'crouch'), 'velociraptor')).toBe(true)
  })
  it('a glass front hides you only against its foot', () => {
    // Pen 6's glass by the town's gate, x 96, z 396 to 408.
    expect(hunterSees(level, { x: 88, z: 402 }, you(98, 402), 'velociraptor')).toBe(true)
    expect(hunterSees(level, { x: 88, z: 402 }, you(97, 402, 'crouch'), 'velociraptor')).toBe(false)
  })
  it('the light you stand in is a lamp’s own pool, and a wall between puts you out of it', () => {
    const lamp = level.world!.lamps[0]!
    expect(litAt(level, { x: lamp.at.x + 2, z: lamp.at.z })).toBe(true)
    expect(litAt(level, { x: lamp.at.x + lamp.radius + 1, z: lamp.at.z })).toBe(false)
    // The amber lamp on the east face of the depot's boards (x 168.6): dark on their west.
    expect(litAt(level, { x: 170, z: 157 })).toBe(true)
    expect(litAt(level, { x: 166.6, z: 157 })).toBe(false)
  })
})

describe('who gets through', () => {
  const walk = (from: Vec2, x: number, crouch: boolean): Vec2 => {
    let p: PlayerState = { ...laid.breach.player, at: from, yaw: x > from.x ? -Math.PI / 2 : Math.PI / 2 }
    for (let i = 0; i < 4 * TICK_HZ; i++) p = movePlayer(level, p, { ...IDLE_INPUT, moveZ: 1, crouch }, 1 / TICK_HZ).player
    return p.at
  }
  it('a person slips between the posts of a keepers’ slip, and no animal does', () => {
    expect(walk({ x: 170, z: 163.5 }, 160, false).x).toBeLessThan(166)
    expect(moveCircle(levelColliders(level), { x: 170, z: 163.5 }, { x: -6, z: 0 }, level.geometry.agentRadius).position.x).toBeGreaterThan(168)
  })
  it('the feed chute lets through who crouches, and cannot be stood up in', () => {
    expect(walk({ x: 94, z: 300 }, 100, false).x).toBeLessThan(96)
    expect(walk({ x: 94, z: 300 }, 100, true).x).toBeGreaterThan(97)
    const inside = movePlayer(level, { ...laid.breach.player, at: { x: 96, z: 300 } }, IDLE_INPUT, 1 / TICK_HZ).player
    expect(inside.stance).toBe('crouch')
  })
})

describe('the pairs that prowl', () => {
  it('walk their rounds whole, stop by stop, again and again', () => {
    const visits = new Map<number, Set<number>>()
    played({ x: 196, z: 108 }, 330, () => ({ crouch: true }), (s) => {
      for (const r of s.level.world!.rounds) {
        const lead = s.breach.actors.find((a) => a.pack === r.pack)!
        r.round.forEach((stop, i) => { if (distance(lead.at, stop.at) < 1) visits.set(r.pack, (visits.get(r.pack) ?? new Set()).add(i)) })
      }
    })
    for (const r of level.world!.rounds) expect([...(visits.get(r.pack) ?? [])].sort((a, b) => a - b), `pack ${r.pack}`).toEqual(r.round.map((_, i) => i))
  }, 60_000)
})

describe('a pair that has found you', () => {
  // Looks at which neither of the two ever crouched: which of them was to strike changed hands every tick.
  it.each([-2.09, 1.57, 2.5, 3.14])('comes for you, and does not stand off until it forgets you (looking along %f)', (yaw) => {
    let found: number | null = null
    let leapt: number | null = null
    const watch = (s: BreachAct): void => {
      const tick = s.breach.tick as number
      const pair = s.breach.actors.filter((a) => (a.pack as number | null) === 7)
      if (found === null && pair.some((a) => s.breach.attention[a.id]?.state === 'hostile')) found = tick
      if (leapt === null && pair.some((a) => a.mode === 'leap')) leapt = tick
    }
    played({ x: 176, z: 196 }, 70, () => ({}), watch, yaw)
    expect(found).not.toBeNull()
    expect(leapt).not.toBeNull()
    expect(leapt! - found!).toBeLessThan(15 * TICK_HZ)
  })
})

describe('bars', () => {
  // Played on 2026-12-22: crouched at pen 2's shut keeper's gate, waiting for the yard to clear, you were bitten by a
  // dilophosaurus on the other side of it: a leap that ended against the gate landed on what stood within its reach beyond.
  it('no bite lands through a shut gate, though what is behind it wants you', () => {
    let wanted = false
    let hurt = false
    played({ x: 131.3, z: 335.45 }, 60, () => ({ crouch: true }), (s) => {
      wanted ||= s.breach.actors.some((a) => a.mode === 'leap')
      hurt ||= s.breach.hurt !== undefined || s.breach.hits.length > 0
    })
    expect(wanted).toBe(true)
    expect(hurt).toBe(false)
  }, 60_000)
})

describe('broken glass', () => {
  it('is heard under a walk, and not under a crouched one', () => {
    const heard = (crouch: boolean): boolean => {
      let any = false
      played({ x: 218, z: 306 }, 2, () => ({ crouch, moveZ: -1 }), (s) => { any ||= (s.breach.noises ?? []).some((n) => n.kind === 'sprint') })
      return any
    }
    expect(heard(false)).toBe(true)
    expect(heard(true)).toBe(false)
  })
})
