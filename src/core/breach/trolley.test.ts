/** R384: the keepers' trolley in a long tunnel: where it stands, how it goes and stops, what lies before it, and that it is where he left it. */
import { describe, expect, it } from 'vitest'
import type { BreachState, FirstPersonInput } from '../../contract/breach.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { TrolleyNight, ZoneHatch, ZoneRoom } from '../../contract/room.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { PLAYER } from '../data/breach.ts'
import { TROLLEY as T } from '../data/trolley.ts'
import { TROLLEY_BODY } from '../data/trolleyBody.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { penId, tickOf } from '../ids.ts'
import { railPieces } from '../view/trolleyView.ts'
import { railAt, railEnds, rideInput, ridden, trolleyAt, trolleyOf } from './rails.ts'
import { layTrolley, roundTrolley, stepTrolleys, trolleyStep } from './trolley.ts'
import { alongTunnel, stepTunnels, tunnelMetres } from './tunnelHappens.ts'
import { usableOf } from './usable.ts'

/** A hall at the origin, 24 by 20, and three tunnels out of it: a straight long one north, one with a corner east, and a short one. */
const hatch = (pen: number, mouth: Vec2, at: Vec2, bend?: Vec2): ZoneHatch => ({ pen: penId(pen), hold: 'out', at, facing: 0, mouth, ...(bend === undefined ? {} : { bend }), gate: { at, facing: 0, inside: at, outside: at }, fence: 'whole' }) as unknown as ZoneHatch
const LONG = hatch(1, { x: 0, z: -10 }, { x: 0, z: -290 }), BENT = hatch(2, { x: 12, z: 0 }, { x: 112, z: 100 }, { x: 112, z: 0 }), LEFT = hatch(4, { x: 12, z: 4 }, { x: 112, z: -100 }, { x: 112, z: 4 }), SHORT = hatch(3, { x: -12, z: 0 }, { x: -72, z: 0 })
const room = { zone: { min: { x: -400, z: -400 }, max: { x: 400, z: 400 } }, room: { at: { x: 0, z: 0 }, half: { x: 12, z: 10 } }, mast: { at: { x: 0, z: 0 }, cell: 0 }, lever: { at: { x: 0, z: 8 }, facing: Math.PI }, hatches: [LONG, BENT, SHORT, LEFT], hall: 'hatchery', silence: 'nobody' } as unknown as ZoneRoom
const level = { rooms: [room], seed: 5, animals: [], cellWorldMetres: 16 } as unknown as BreachLevel
const toward = (from: Vec2, to: Vec2): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

interface Night { b: BreachState; events: GameEvent[] }
/** Him in a tunnel, `metres` from its door, looking at the ladder's end or (`to` -1) at the door's; with no sensor seen to yet, or the last of them, when nothing happens on a ride. */
function night(h: ZoneHatch, metres: number, to: 1 | -1 = 1, quiet = true): Night {
  const { at } = alongTunnel(h, metres), b = {
    tick: tickOf(100), actors: [], player: { at, yaw: toward(at, alongTunnel(h, metres + to * 2).at), pitch: 0, stance: 'walk', sprintLeft: 6, underground: h.pen, inside: null, walkedMetres: 0, cooldown: 0 },
    rooms: { zones: [{ wheels: [], hatches: [], lever: 0, gates: [], stirred: [], risen: [], ...(quiet ? { thrownAt: tickOf(1) } : {}) }] },
  } as unknown as BreachState
  return go({ b, events: [] }, {}, 1)
}
/** `ticks` of the night with these keys, as acts/breach.ts has them follow one another; `press`: E goes down on the first. */
function go(n: Night, keys: Partial<FirstPersonInput>, ticks: number, press = false, each: (b: BreachState) => void = () => {}): Night {
  let { b } = n
  const events = [...n.events]
  for (let i = 0; i < ticks; i++) {
    b = { ...b, tick: tickOf(b.tick + 1) }
    const input = rideInput(b, { ...IDLE_INPUT, ...keys })
    b = stepTrolleys(level, b, input, press && i === 0 && trolleyAt(level, b) !== null, events)
    const carried = trolleyStep(level, b, input, TICK_SECONDS)
    if (carried !== null) b = { ...b, player: carried.player }
    b = layTrolley(level, stepTunnels(level, b, 1, events))
    each(b)
  }
  return { b, events }
}
const secs = (s: number): number => Math.round(s * TICK_HZ)
const car = (n: Night, h: ZoneHatch): TrolleyNight => trolleyOf(n.b, h.pen)!
const said = (n: Night): string[] => n.events.flatMap((e) => (e.kind === 'trolley' ? [e.what] : []))
/** On its board, from the door. */
const aboard = (h: ZoneHatch, quiet = true): Night => go(night(h, 1.9, 1, quiet), {}, secs(T.onSeconds) + 2, true)
const LAID: TrolleyNight = { pen: LONG.pen, metres: 200, pace: 0, way: 1, rolled: 0 }

/** 441 (three players into the stop at full speed: "the striped board shows only 3 s before"). */
it('before either end of the rails three boards count down to the stop, on ground where he can still brake, and none hangs in the turn', () => {
  for (const h of [LONG, BENT]) {
    const ends = railEnds(h), boards = railPieces(room as unknown as ZoneRoom, h, 'k').filter((e) => e.key.includes(':counts:'))
    const before = (end: number): number[] => boards.map((e) => distance({ x: e.at.x, z: e.at.z }, alongTunnel(h, end).at))
    expect(boards.length, 'boards').toBeGreaterThanOrEqual(h === LONG ? 6 : 4)
    // The first is so far off that from full speed he stands well before the stop.
    expect(Math.min(...T.counts)).toBeGreaterThan((T.pace.top * T.pace.top) / (2 * T.pace.brakes) + 4)
    if (h === LONG) for (const end of ends) for (const c of T.counts) expect(Math.min(...before(end).map((d) => Math.abs(d - c))), 'metres, but for half the trolley').toBeLessThan(1)
    for (const e of boards) expect(e.variant).toBeGreaterThan(3)
  }
})

describe('R384: where the trolley stands', () => {
  it('in a long tunnel, on its rails by the end he comes in at, its bar toward him; in a short one there is none', () => {
    const byDoor = night(LONG, 1.9), byLadder = night(LONG, tunnelMetres(LONG) - 1, -1)
    expect(car(byDoor, LONG)).toMatchObject({ way: 1, pace: 0 })
    expect(car(byDoor, LONG).metres).toBeLessThan(5)
    expect(car(byLadder, LONG)).toMatchObject({ way: -1 })
    expect(tunnelMetres(LONG) - car(byLadder, LONG).metres).toBeLessThan(6)
    expect(trolleyOf(night(SHORT, 1).b, SHORT.pen)).toBeUndefined()
    expect(trolleyAt(level, byDoor.b)?.does).toBe('takes')
  })
  it('left where it stood, it stands there when he comes again, by whichever end', () => {
    let n = go(aboard(LONG), { moveZ: 1 }, secs(9))
    n = go(n, { moveZ: -1 }, secs(6))
    n = go(n, {}, 1, true)
    const left = car(n, LONG)
    expect(ridden(n.b)).toBeUndefined()
    expect(left.metres).toBeGreaterThan(40)
    // Up, and down again by its ladder.
    const again = go({ b: { ...n.b, player: { ...n.b.player, at: alongTunnel(LONG, tunnelMetres(LONG) - 1).at }, rooms: { ...n.b.rooms!, below: { met: [], stood: [], things: [] } } }, events: [] }, {}, 5)
    expect(car(again, LONG).metres).toBe(left.metres)
    expect(again.b.rooms!.trolleys).toHaveLength(1)
  })
})

/** 619 (playtest far-11, 2026-12-27: "22 s and four tries to get hold: only from behind or beside with the hand up on the bar; a second E took me off again"). */
describe('619: he gets hold of it from wherever he stands by it and looks at it', () => {
  const t = car(night(LONG, 1.9), LONG).metres, { long } = TROLLEY_BODY, at = (n: Night): Vec2 => n.b.player.at
  /** Him `metres` along the tunnel, `side` off its middle, looking at the trolley's middle, or `off` radians from that. */
  const by = (metres: number, side = 0, off = 0): Night => {
    const n = night(LONG, metres), { at: mid, dir } = alongTunnel(LONG, metres), here = { x: mid.x - dir.z * side, z: mid.z + dir.x * side }
    return { ...n, b: { ...n.b, holding: null, relaysOn: [], hands: { taken: [], open: 0 } as never, player: { ...n.b.player, at: here, yaw: toward(here, railAt(LONG, t).at) + off } } }
  }
  const whole = { ...level, opening: { door: { x: 900, z: 900 }, outward: 0 }, stations: [], relays: [], geometry: { colliders: [] } } as unknown as BreachLevel
  const hand = (n: Night): string | undefined => usableOf(whole, n.b as BreachState)?.kind
  it('from behind it two metres off, from beside it, from in front of it: his hand goes out to it, and not with his back to it', () => {
    for (const [metres, side] of [[t - long / 2 - 2.1, 0], [t - 0.4, 0.9], [t, 0.9], [t + 0.5, 0.9], [t + long / 2 + 2, 0]] as const) {
      expect(hand(by(metres, side)), `${metres - t} along, ${side} aside`).toBe('trolley')
      expect(hand(by(metres, side, Math.PI))).not.toBe('trolley')
    }
    expect(hand(by(t - long / 2 - 3))).not.toBe('trolley')
  })
  it('and E has him go round it to its board by himself, never through it, and on from there it is ridden', () => {
    for (const [metres, side] of [[t - long / 2 - 2.1, 0], [t, 0.9], [t + long / 2 + 2, 0]] as const) {
      let through = false, far = 0, was = at(by(metres, side))
      const n = go(by(metres, side), {}, secs(2.4), true, (b) => {
        const d = { x: b.player.at.x - railAt(LONG, t).at.x, z: b.player.at.z - railAt(LONG, t).at.z }
        if (Math.abs(d.z) < long / 2 - 0.1 && Math.abs(d.x) < TROLLEY_BODY.wide / 2) through = true
        far = Math.max(far, distance(b.player.at, was)); was = b.player.at
      })
      expect(through, `from ${metres - t}`).toBe(false)
      expect(far / TICK_SECONDS).toBeLessThan(8)
      expect(ridden(n.b)?.way).toBe(1)
      expect(distance(at(n), railAt(LONG, t + TROLLEY_BODY.board.x).at)).toBeLessThan(0.05)
      expect(car(go(n, { moveZ: 1 }, secs(2)), LONG).pace).toBeGreaterThan(2)
    }
  })
  it('a second press in the first two seconds does not have him off again; a later one does', () => {
    const on = go(go(by(t - long / 2 - 1), {}, secs(0.9), true), {}, 1, true)
    expect(ridden(on.b)).toBeDefined()
    expect(said(on)).not.toContain('leaves')
    const off = go(go(on, {}, secs(T.holds + 1)), {}, 1, true)
    expect(ridden(off.b)).toBeUndefined()
    expect(said(off)).toContain('leaves')
  })
})

describe('R384: how it goes', () => {
  it('three times as fast as he walks, from a slow beginning; let go it rolls on, and braked it is not stopped at once', () => {
    const start = aboard(LONG), first = car(start, LONG).metres
    expect(car(go(start, { moveZ: 1 }, secs(1)), LONG).pace).toBeLessThan(3)
    const fast = go(start, { moveZ: 1 }, secs(9)), t = car(fast, LONG)
    expect(t.pace).toBeGreaterThan(8.4)
    expect(t.pace).toBeLessThanOrEqual(T.pace.middle.most)
    expect(t.metres - first).toBeGreaterThan(45)
    expect(car(go(fast, {}, secs(5)), LONG).pace).toBeGreaterThan(5)
    const braked = go(fast, { moveZ: -1 }, secs(5))
    expect(car(braked, LONG).pace).toBe(0)
    expect(car(braked, LONG).metres - t.metres).toBeGreaterThan(9)
    expect(said(braked)).toContain('brakes')
  })
  it('round a corner either way it carries him in one piece and turns him with it, slower', () => {
    for (const h of [BENT, LEFT]) {
      const n = aboard(h), corner = 100, yaw0 = n.b.player.yaw
      let was = n.b.player.at, most = 0, slow = Infinity
      const over = go(n, { moveZ: 1 }, secs(22), false, (b) => {
        const t = trolleyOf(b, h.pen)!
        most = Math.max(most, distance(b.player.at, was) / TICK_SECONDS)
        if (Math.abs(t.metres - corner) < 1) slow = Math.min(slow, t.pace)
        was = b.player.at
      })
      expect(car(over, h).metres).toBeGreaterThan(corner + 20)
      expect(most).toBeLessThan(T.pace.middle.most * 1.15)
      expect(slow).toBeLessThan(T.pace.corner.most + 0.2)
      expect(Math.abs(Math.atan2(Math.sin(over.b.player.yaw - yaw0), Math.cos(over.b.player.yaw - yaw0)))).toBeCloseTo(Math.PI / 2, 1)
      expect(said(over)).toContain('corner')
    }
  })
  it('the rails lie in the tunnel all the way, one smooth line', () => {
    for (const h of [LONG, BENT, LEFT]) {
      const [a, z] = railEnds(h)
      for (let m = a; m < z; m += 0.1) {
        expect(distance(railAt(h, m).at, railAt(h, m + 0.1).at)).toBeLessThan(0.14)
        expect(distance(railAt(h, m).at, alongTunnel(h, m).at)).toBeLessThan(0.95)
      }
    }
  })
  it('run against its stop it is heard and throws him; braked in time it is neither', () => {
    const hard = go(aboard(LONG), { moveZ: 1 }, secs(45))
    expect(said(hard)).toContain('bangs')
    expect(hard.b.player.winded).toBe(true)
    expect(car(hard, LONG).metres).toBeCloseTo(railEnds(LONG)[1], 5)
    let n = aboard(LONG)
    for (let i = 0; i < secs(60) && (car(n, LONG).pace > 0 || i < 9); i++) n = go(n, { moveZ: railEnds(LONG)[1] - car(n, LONG).metres < 17 ? -1 : 1 }, 1)
    expect(said(n)).not.toContain('bangs')
    expect(n.b.player.winded).toBeUndefined()
  })
  it('his hands are on the bar: no gun, no paper', () => {
    expect(rideInput(aboard(LONG).b, { ...IDLE_INPUT, fire: true, aim: true, map: true, sprint: true })).toMatchObject({ fire: false, aim: false, map: false, sprint: false })
  })
  it('he may jump: it rolls on without him, and nobody gets on it till it stands', () => {
    const fast = go(aboard(LONG), { moveZ: 1 }, secs(7)), off = go(fast, {}, 1, true), at = off.b.player.at
    expect(said(off)).toContain('jumps')
    expect(ridden(off.b)).toBeUndefined()
    const later = go(off, {}, secs(4))
    expect(car(later, LONG).metres).toBeGreaterThan(car(off, LONG).metres + 15)
    expect(later.b.player.at).toEqual(at)
    expect(trolleyAt(level, off.b)).toBeNull()
  })
  it('from its other end he swings the bar over and rides it back', () => {
    const n = night(LONG, 206, -1), b = { ...n.b, rooms: { ...n.b.rooms!, trolleys: [{ ...LAID, rolled: 190 }] }, player: { ...n.b.player, at: railAt(LONG, 201.7).at } }
    const back = go({ b, events: [] }, {}, secs(T.swingSeconds + T.onSeconds) + 3, true)
    expect(said(back)).toEqual(['swings'])
    expect(car(back, LONG).way).toBe(-1)
    expect(car(go(back, { moveZ: 1 }, secs(5)), LONG).metres).toBeLessThan(190)
  })
  // 462 (far-10, 2026-12-27): "overshot the trolley, took it from the wrong side ... I nearly rode back. 25 s of fumbling round it: cut."
  it('one he has walked by and nobody has ridden yet goes on all the same, from whichever side he takes it', () => {
    const n = night(LONG, 1.9), t = car(n, LONG), by = { ...n, b: { ...n.b, player: { ...n.b.player, at: railAt(LONG, t.metres + TROLLEY_BODY.long / 2 + 0.6).at, yaw: Math.PI } } }
    const on = go(by, {}, secs(T.onSeconds) + 8, true)
    expect(said(on)).toEqual(['takes'])
    expect(car(on, LONG).way).toBe(1)
    const rolls = go(on, { moveZ: 1 }, secs(5))
    expect(car(rolls, LONG).metres).toBeGreaterThan(t.metres + 20)
    // And he looks the way it goes.
    expect(Math.cos(rolls.b.player.yaw)).toBeGreaterThan(0.7)
  })
  // 463 (far-10, 2026-12-27): 280 metres took 36 seconds, and with nothing new in them: "15 s too long".
  it('a long ride is over in twenty-odd seconds, and slows for what there is to see on it; it never checks but at a corner', () => {
    const ride = (h: ZoneHatch, happens?: TrolleyNight['happens'], again?: true): { readonly seconds: number; readonly at: number } => {
      let n = aboard(h), seconds = 0, at = 0
      if (happens !== undefined) n = { ...n, b: { ...n.b, rooms: { ...n.b.rooms!, trolleys: [{ ...car(n, h), happens, ...(again === undefined ? {} : { again }) }] } } }
      const [, last] = railEnds(h), corner = h === LONG ? Infinity : 100
      for (; seconds < 60 && last - car(n, h).metres > 1; seconds += 1 / TICK_HZ) {
        const t = car(n, h), left = last - t.metres
        n = go(n, { moveZ: left < (t.pace * t.pace) / (2 * T.pace.brakes) + 1 && t.pace > 1 ? -1 : 1 }, 1)
        const now = car(n, h)
        if (left > 30 && Math.abs(now.metres - corner) > 9) expect(t.pace - now.pace, `at ${now.metres}`).toBeLessThan(0.2)
        if (happens !== undefined && Math.abs(now.metres - happens.metres) < 2) at = Math.max(at, now.pace)
      }
      return { seconds, at }
    }
    expect(ride(LONG).seconds).toBeLessThan(23)
    expect(ride(BENT).seconds).toBeLessThan(22)
    const met = ride(LONG, { what: 'steam', metres: 130 })
    expect(met.seconds).toBeLessThan(27)
    expect(met.at).toBeLessThan(T.pace.middle.meets + 0.5)
    // R415: a later ride of the night, with a thing in it as well.
    const later = ride(LONG, { what: 'steam', metres: 130 }, true)
    expect(later.seconds).toBeLessThan(20)
    // It is one from the second on, and the one he has begun stays what it was.
    const rode = (n: Night, of: readonly string[]): Night => ({ ...n, b: { ...n.b, rooms: { ...n.b.rooms!, below: { ...n.b.rooms!.below!, rode: of as never } } } }), on = (of: readonly string[]): TrolleyNight => car(go(rode(night(LONG, 1.9), of), {}, 2, true), LONG)
    expect([on([]).again, on(['steam']).again]).toEqual([undefined, true])
  })
})

describe('R384: what lies across the rails', () => {
  const lies = (n: Night): Night => ({ ...n, b: { ...n.b, rooms: { ...n.b.rooms!, trolleys: [{ ...car(n, LONG), happens: { what: 'sacks', metres: 150 } }] } } })
  it('run down at speed it stops him where it lies, and is out of the way', () => {
    const n = go(lies(aboard(LONG)), { moveZ: 1 }, secs(19)), t = car(n, LONG)
    expect(said(n)).toContain('strikes')
    expect(t.happens?.over).toBeDefined()
    // From there he goes on.
    expect(car(go(n, { moveZ: 1 }, secs(6)), LONG).metres).toBeGreaterThan(155)
  })
  it('come to slowly it is pushed aside, and throws nobody', () => {
    let n = lies(aboard(LONG))
    for (let i = 0; i < secs(60) && !said(n).some((w) => w === 'aside' || w === 'strikes'); i++) { const t = car(n, LONG); n = go(n, { moveZ: t.metres > 128 && t.pace > 1.6 ? -1 : 1 }, 1) }
    expect(said(n)).toContain('aside')
    expect(n.b.player.winded).toBeUndefined()
  })
})

describe('R384: never the same twice in a night', () => {
  it('each ride has another thing happen on it, till there is none left', () => {
    const had: string[] = []
    let rode: readonly string[] = []
    for (let i = 0; i < 9; i++) {
      let n = night(LONG, 1.9, 1, false)
      n = go({ b: { ...n.b, rooms: { ...n.b.rooms!, below: { ...n.b.rooms!.below!, rode: rode as never } } }, events: [] }, {}, secs(T.onSeconds) + 2, true)
      n = go(n, { moveZ: 1 }, secs(26))
      const of = n.events.flatMap((e) => (e.kind === 'trolley' && e.what === 'happens' ? [e.of!] : []))
      expect(of.length).toBeLessThanOrEqual(1)
      had.push(...of)
      rode = n.b.rooms!.below!.rode ?? []
    }
    expect(new Set(had).size).toBe(had.length)
    // With no hunter in this night nothing runs ahead of him.
    expect([...had].sort()).toEqual(['dark', 'heavy', 'phone', 'sacks', 'small', 'steam'])
  })
})

// Found by a scripted night (2026-12-26, seed 2, 1,037 s): the hatchery's door is in the side of the tunnel's end, the trolley he had left stood across the way in, and he pressed against it for a minute.
describe('R384: a door in the side of the tunnel', () => {
  const ASIDE = hatch(5, { x: 0, z: 1.5 }, { x: -172, z: 0 }, { x: 0, z: 0 })
  it('has the rails begin past its corner, with room to walk in and out', () => {
    const [door] = railEnds(ASIDE)
    // The tunnel is 2.9 wide: the trolley's near end stands clear of the door's own width, and a person goes by.
    expect(-railAt(ASIDE, door).at.x - TROLLEY_BODY.long / 2).toBeGreaterThan(1.45 + 2 * PLAYER.radius)
  })
  it('is reached by one who comes along the trolley and turns to it too soon', () => {
    for (const along of [0.2, 0.5, 0.8]) for (const s of [-1, 1]) {
      const n = night(LONG, 60), { at } = railAt(LONG, 70), b = { ...n.b, rooms: { ...n.b.rooms!, trolleys: [{ ...LAID, metres: 70 }] } }
      let player = { ...b.player, at: { x: at.x + s * 0.75, z: at.z + along } }
      for (let i = 0; i < secs(3); i++) player = roundTrolley(level, b, player.at, { ...player, at: { x: player.at.x - s * 3 * TICK_SECONDS, z: player.at.z } })
      // 0.8 m from its middle is at its end: round that. At its middle it is as good as a wall.
      if (along > 0.4) expect(Math.sign(player.at.x - at.x), `${along} ${s}`).toBe(-s)
    }
  })
})
it('R384: on foot he goes round it, by its open side', () => {
  const n = night(LONG, 60), b = { ...n.b, rooms: { ...n.b.rooms!, trolleys: [{ ...LAID, metres: 70 }] } }
  let player = { ...b.player, at: alongTunnel(LONG, 66).at }
  for (let i = 0; i < secs(5); i++) player = roundTrolley(level, b, player.at, { ...player, at: { x: player.at.x, z: player.at.z - 3 * TICK_SECONDS } })
  expect(-10 - player.at.z).toBeGreaterThan(73)
  expect(Math.abs(player.at.x)).toBeLessThan(1.1)
})
