/**
 * R396: a jeep goes where he steers. Playtests far-8 (1588 to 1652: "I overshot the turning ... went back and forth twice like a driving test", and its first death by it), day-4 (4086 to 4107) and day-3: three of
 * three who drove went by a turning they saw, and no key brought them to it. By the keys alone, as a hand presses them.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { RoadSpec } from '../../contract/journey.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { bodyOf, wrapAngle } from '../breach/player.ts'
import { JEEP, ROAD_LIES } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { onJeep, signals } from './jeep.ts'
import { waysAt } from './jeepDrive.ts'
import { roadNight } from './road.ts'
import { offLine, pointAlong, yawAlong } from './roadLine.ts'

const from = oneNight('compact')
const roads = [2, 34, 50].map((seed) => roadNight({ seed, zones: ZONES, from: AT.stables, to: [AT.high, AT.hatchery], late: 1, bad: [1, 1], hunters: ['velociraptor'], wild: 'triceratops', strays: [], crossed: true } satisfies RoadSpec, from))
const forkOf = (act: BreachAct): number => offLine(act.level.road!.lines[0]!, act.level.road!.fork!).along

/** He at the wheel, nobody about, so far along an arm at that pace. */
function driving(act: BreachAct, arm: number, along: number, pace: number) {
  const { level, breach: b } = act, q = pointAlong(level.road!.lines[arm]!, along), n = { ...b.jeeps![0]!, at: q.at, yaw: yawAlong(q.along), runs: true, took: true as const, shells: true as const, turned: 9, road: { arm, along, off: 0, pace } }, seat = onJeep(n, JEEP.seat)
  let now: BreachAct = { ...act, breach: { ...b, tick: 6000 as Tick, opening: null, armed: true, phase: 'crossing', jeeps: [n], actors: b.actors.map((a) => ({ ...a, mode: 'dead' as const, at: { x: -400, z: -400 } })), player: { ...b.player, at: seat, feet: groundAt(level, seat), yaw: n.yaw, underground: null, inside: null, jeep: { id: 0, since: 5000 as Tick, door: seat } } } }
  const jeep = () => now.breach.jeeps![0]!
  const keys = (input: Partial<FirstPersonInput>, seconds: number, each?: () => boolean | void): void => {
    for (let i = 0; i < seconds * TICK_HZ; i++) {
      const was = jeep(), r = advanceBreach(now, { ...IDLE_INPUT, ...input })
      if (!r.ok || r.state.act !== 'breach') throw new Error('the night is over')
      now = r.state
      // It rolls: never a jump to another place, and never round at a stroke.
      // At its fastest it rolls 0.31 a tick, and 0.34 while it goes to a side as well; until 2026-12-28 it was thrown a third of a metre over at every joint of its line, 0.67 in one tick.
      expect(distance(jeep().at, was.at), 'metres in a tick').toBeLessThan(0.45)
      expect(Math.abs(wrapAngle(jeep().yaw - was.yaw)), 'radians in a tick').toBeLessThan(0.12)
      if (each?.() === true) return
    }
  }
  const off = (): number => Math.min(...level.road!.lines.map((l) => offLine(l, jeep().at).d))
  const heads = (k: number, back = false): number => { const o = offLine(level.road!.lines[k]!, jeep().at); return Math.abs(wrapAngle(jeep().yaw - yawAlong(pointAlong(level.road!.lines[k]!, o.along).along) - (back ? Math.PI : 0))) }
  return { jeep, keys, off, heads, road: level.road!, fork: forkOf(act), now: () => now, put: (to: BreachAct): void => { now = to } }
}
type Drive = ReturnType<typeof driving>
const on = ({ road, jeep, heads }: Drive, arm: number): boolean => { const o = offLine(road.lines[arm]!, jeep().at); return o.d < 2.2 && heads(arm) < 0.5 && o.along > forkOf({ level: { road } } as BreachAct) + 8 }

describe('the jeep goes where he steers', () => {
  it('as it pulls out of the verge by itself a push the other way does not turn it round', () => {
    for (const act of roads) {
      const d = driving(act, 0, forkOf(act) + 60, 0), { breach: b } = d.now(), n = d.jeep()
      // Parked half on the verge, its nose along the road.
      d.put({ ...d.now(), breach: { ...b, jeeps: [{ ...n, at: onJeep(n, { ahead: 0, right: 2.6 }), road: { ...n.road!, off: 2.6 } }] } })
      for (let k = 0; k < 8; k++) { d.keys({ moveZ: 1, moveX: 1 }, 11 / TICK_HZ); d.keys({ moveZ: 1 }, 3 / TICK_HZ) }
      expect(d.heads(0), 'it goes on the way it stood').toBeLessThan(0.9)
      expect(d.jeep().road!.back).toBeUndefined()
    }
  })

  // 2027-01-02: it went on round the old way for 0.7 s, some 45 degrees, with two raptors coming.
  it.each([-1, 1] as const)('the wheel answers the other hand at once (%i first), and let go of it goes where its nose points', (hand) => {
    for (const act of roads) {
      const d = driving(act, 0, forkOf(act) + 60, 0)
      // Most of the way round: there the old way was kept to.
      d.keys({ moveZ: 1, moveX: hand }, 4, () => d.heads(0) > 2.1)
      expect(d.heads(0)).toBeGreaterThan(2.1)
      // To the right its nose goes down in yaw.
      const was = d.jeep().yaw
      d.keys({ moveZ: 1, moveX: hand === 1 ? -1 : 1 }, 0.3)
      expect(wrapAngle(d.jeep().yaw - was) * hand, 'radians to the other hand in a third of a second').toBeGreaterThan(0.2)
      // A touch is a correction, and not all the way round again.
      d.keys({ moveZ: 1 }, 4)
      expect(Math.min(d.heads(0), d.heads(0, true))).toBeLessThan(0.3)
      expect(d.off()).toBeLessThan(2.2)
    }
  })

  it.each([-1, 1] as const)('from standing, the wheel held over (%i), it comes round within the road and its banks in one go, and goes back the way it came', (hand) => {
    for (const act of roads) {
      const d = driving(act, 0, forkOf(act) + 60, 0)
      let widest = 0, seconds = 0
      d.keys({ moveZ: 1, moveX: hand }, 8, () => { widest = Math.max(widest, d.off()); seconds += 1 / TICK_HZ; return d.heads(0, true) < 0.4 })
      expect(d.heads(0, true)).toBeLessThan(0.4)
      expect(seconds).toBeLessThan(5)
      expect(widest, 'metres its middle came off the middle of the road').toBeLessThan(ROAD_LIES.half + 0.5)
      const was = d.jeep().road!.along
      d.keys({ moveZ: 1 }, 3)
      expect(d.jeep().road!.along).toBeLessThan(was - 8)
      // Held on and on it does not go round and round.
      const held = driving(act, 0, forkOf(act) + 60, 0)
      held.keys({ moveZ: 1, moveX: hand }, 9)
      expect(held.heads(0, true)).toBeLessThan(0.6)
    }
  }, 60_000)

  it('a turning gone by is still taken: at once over the open ground, and from farther down the wrong arm by coming round', () => {
    for (const act of roads) for (const arm of [0, 1]) for (const late of [3, 25]) {
      const fork = forkOf(act), wrong = 1 - arm, d = driving(act, wrong, fork + late, 4)
      // The hand to the arm he wants; let go once it lies before him.
      const hand = wrapAngle(yawAlong({ x: pointAlong(d.road.lines[arm]!, fork + 12).at.x - d.jeep().at.x, z: pointAlong(d.road.lines[arm]!, fork + 12).at.z - d.jeep().at.z }) - d.jeep().yaw) > 0 ? -1 : 1
      if (late < 10) d.keys({ moveZ: 1, moveX: hand }, 2.2, () => on(d, arm))
      else {
        d.keys({ moveZ: 1, moveX: hand }, 7, () => d.heads(wrong, true) < 0.4)
        d.keys({ moveZ: 1 }, 12, () => d.jeep().road!.along < fork + 14)
        // Back at the fork the same turning lies on the other hand or straight on: the key says which, and the arrow shows it.
        const ways = -hand
        d.keys({ moveZ: 1, moveX: ways }, 1)
      }
      let took = 0
      d.keys({ moveZ: 1 }, 8, () => { took += 1 / TICK_HZ; return on(d, arm) })
      if (late < 10) expect(on(d, arm), `arm ${arm}, ${late} m late`).toBe(true)
      else expect(d.jeep().road!.arm === wrong && d.jeep().road!.back !== true, 'it is not on the wrong arm still').toBe(false)
    }
  }, 60_000)

  it('backing, the wheel over to the right brings its nose to the left, as with any car; and ahead with the wheel the other way goes on round', () => {
    for (const act of roads) {
      const d = driving(act, 0, forkOf(act) + 60, 0), was = d.jeep().yaw
      d.keys({ moveZ: -1, moveX: 1 }, 1.6)
      // A yaw grows to the left.
      expect(wrapAngle(d.jeep().yaw - was)).toBeGreaterThan(0.5)
      d.keys({ moveZ: 1, moveX: -1 }, 4, () => d.heads(0, true) < 0.4)
      expect(d.heads(0, true)).toBeLessThan(0.4)
    }
  }, 60_000)

  it('a key pressed as the arrow blinks says which arm, early or late in that time, held or not; and without one it keeps to the road', () => {
    for (const act of roads) for (const hand of [-1, 1] as const) for (const before of [45, 28, 14]) for (const held of [0.2, 2.5]) {
      const d = driving(act, 0, forkOf(act) - before - 4, 9)
      d.keys({ moveZ: 1 }, 4, () => d.fork - d.jeep().road!.along <= before)
      expect(signals(d.road, d.jeep()), `the arrow, ${before} m before the fork`).not.toBeNull()
      d.keys({ moveZ: 1, moveX: hand }, held)
      expect(signals(d.road, d.jeep())).toBe(hand)
      d.keys({ moveZ: 1 }, 14, () => d.jeep().road!.along > d.fork + 12)
      expect(d.jeep().road!.arm).toBe(hand < 0 ? 0 : 1)
      expect(d.off()).toBeLessThan(2.2)
    }
  }, 60_000)

  it('held, it takes the last arm on that hand, of two and of three, and held on past the fork it goes on along that arm and does not come round (2027-01-01)', () => {
    const three = [3, 5, 8].map((seed) => roadNight({ seed, zones: ZONES, from: AT.stables, to: [AT.high, AT.hatchery, AT.aviary], late: 1, bad: [1, 1, 1], hunters: ['velociraptor'], wild: 'triceratops', strays: [] } satisfies RoadSpec, from)).filter((act) => act.level.road!.fork !== null)
    expect(three.length, 'forks of three').toBeGreaterThan(1)
    for (const act of [...roads, ...three]) for (const hand of [-1, 1] as const) for (const [before, pace] of [[45, 9], [12, 4]] as const) {
      const d = driving(act, 0, forkOf(act) - before, pace), { lines } = act.level.road!, last = waysAt(act.level.road!, 0, undefined).at(hand < 0 ? 0 : -1)!.arm, said = `${lines.length} arms, hand ${hand}, from ${before} m before the fork`
      d.keys({ moveZ: 1, moveX: hand }, 9, () => { expect(d.jeep().road!.goes?.back, said).toBeUndefined(); expect(d.jeep().road!.back, said).toBeUndefined() })
      expect(d.jeep().road!.arm, said).toBe(last)
      expect(d.jeep().road!.along, said).toBeGreaterThan(d.fork + 5)
    }
  }, 60_000)

  it('from standing with Shift it is at a pace nothing keeps up with at the door before that has barked and bitten', () => {
    const d = driving(roads[0]!, 0, 40, 0)
    let seconds = 0
    d.keys({ moveZ: 1, sprint: true }, 4, () => { seconds += 1 / TICK_HZ; return d.jeep().road!.pace >= JEEP.sill.fair })
    expect(seconds).toBeLessThan(JEEP.sill.warns * 0.6)
    // And from backing no less than half a second later.
    const b = driving(roads[0]!, 0, 40, -JEEP.pace.back)
    seconds = 0
    b.keys({ moveZ: 1, sprint: true }, 4, () => { seconds += 1 / TICK_HZ; return b.jeep().road!.pace >= JEEP.sill.fair })
    expect(seconds).toBeLessThan(JEEP.sill.warns)
  })

  it('at speed it is a heavy car: a push of the wheel shifts it on its road and no more', () => {
    const d = driving(roads[1]!, 0, 40, JEEP.pace.drives), was = d.jeep().road!.off
    d.keys({ moveZ: 1, moveX: 1 }, 0.35)
    d.keys({ moveZ: 1 }, 1)
    expect(d.jeep().road!.off - was).toBeGreaterThan(0.4)
    expect(d.jeep().road!.back).toBeUndefined()
    expect(d.jeep().road!.pace).toBeGreaterThan(JEEP.pace.drives - 1)
  })
})

// 2027-01-01: a player drove the jeep right through a living triceratops that stood in the road.
describe('a large one in its way', () => {
  const act = roads[0]!, { level } = act, line = level.road!.lines[0]!, d0 = forkOf(act)
  /** It stands so far along the road, across it or along it, and nobody else is about. */
  const before = (along: number, turned: number, aside: number): Drive => {
    const d = driving(act, 0, along - 34, 8), q = pointAlong(line, along), now = d.now(), at = { x: q.at.x - q.along.z * aside, z: q.at.z + q.along.x * aside }, it = now.breach.actors.find((a) => a.kind === 'triceratops')!
    d.put({ ...now, breach: { ...now.breach, actors: now.breach.actors.map((a) => (a.id === it.id ? { ...a, mode: 'rest' as const, timer: 600, at, feet: groundAt(level, at), facing: yawAlong(q.along) + turned } : a)) } })
    return d
  }
  const gap = (d: Drive): number => {
    const a = d.now().breach.actors.find((x) => x.kind === 'triceratops')!, n = d.jeep(), { wide, half } = bodyOf(a.kind)!, [s, c] = [Math.sin(n.yaw), Math.cos(n.yaw)]
    return Math.min(...[-1, -0.5, 0, 0.5, 1].map((k) => { const x = a.at.x - Math.sin(a.facing) * half * k - n.at.x, z = a.at.z - Math.cos(a.facing) * half * k - n.at.z; return Math.max(Math.abs(-s * x - c * z) - JEEP.half.long, Math.abs(c * x - s * z) - JEEP.half.wide) - wide }))
  }
  it.each([[Math.PI / 2, 0], [0.4, 1], [2.6, -1.2]])('is never driven through: the jeep stops short of it, it goes off the road, and he drives on (turned %f, %f metres aside)', (turned, aside) => {
    const d = before(d0 - 40, turned, aside)
    let stood = 0
    d.keys({ moveZ: 1 }, 26, () => { expect(gap(d)).toBeGreaterThan(-0.05); if (d.jeep().road!.pace < 0.1) stood++ })
    expect(stood / TICK_HZ).toBeGreaterThan(1)
    expect(stood / TICK_HZ).toBeLessThan(12)
    expect(d.jeep().road!.along).toBeGreaterThan(d0 - 30)
  })
  it('the horn sends it off sooner', () => {
    const waits = (horn: boolean): number => { const d = before(d0 - 40, Math.PI / 2, 0); let stood = 0; d.keys({ moveZ: 1 }, 14, () => d.jeep().before !== undefined); expect(d.jeep().before).toBeDefined(); d.keys({ moveZ: 1, fire: horn }, 0.1); d.keys({ moveZ: 1 }, 15, () => { stood++; return d.jeep().before === undefined }); return stood }
    expect(waits(true)).toBeLessThan(waits(false) - 20)
  })
})
