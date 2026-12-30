/**
 * 540 and 542 (playtest far-11, 2026-12-27, who mends lifts): "TOO SHORT: I wanted to look down that shaft with wet palms, and was at the bottom before I had looked"; the lid "went over in half a second and weighs
 * nothing; one hand does it".
 */
import { onFoot } from '../breach/roomPlace.ts'
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { HallWay } from '../../contract/room.ts'
import { FIRST_DOWN, ROOM_MOVES } from '../data/room.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import { TICK_HZ } from '../data/scale.ts'
import { fromCheckpoint, press, tick, using, walkTo, hold, type Played } from '../scripted/roomBot.ts'
import { oneNight } from '../testing/oneNight.ts'
import { breachView } from './firstPersonView.ts'
import { ownHandsOf } from './ownHands.ts'
import { lidUp } from './roomView.ts'

const act = oneNight('compact'), L = ROOM_ART.lid
const [zone, i, h] = act.level.rooms!.flatMap((r, z) => r.ways.map((x, k): [number, number, HallWay] => [z, k, x])).find(([, , x]) => x.hold === 'out' && x.own === undefined)!
/** At the hatch of an empty pen, its wheel turned and its lid ajar, every animal dead. */
function atLid(): Played {
  const p = fromCheckpoint(act), { feet: _f, fell: _d, ...you } = p.act.breach.player
  const alone = { ...p, act: { ...p.act, breach: { ...p.act.breach, actors: p.act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...you, at: onFoot(h).outside, inside: null } } } }
  let s = walkTo(walkTo(alone, h.gate.inside, { straight: true, seconds: 10 }), h.at, { straight: true, within: 2, seconds: 15 })
  for (let k = 0; k < 6 * TICK_HZ && s.act.breach.rooms!.zones[zone]!.ways[i]!.state !== 'ajar'; k++) s = tick(s, using(s))
  return tick(s, IDLE_INPUT)
}
const eye = (p: Played): number => breachView(p.act, []).camera.at.y
interface Way { readonly end: Played; readonly eyes: readonly number[]; readonly yaws: readonly number[]; readonly hands: readonly (number | null)[] }
/** E pressed there, and all the way down, his eye a tick. */
function down(p: Played, look = 0): Way {
  let s = press(p)
  const eyes = [eye(s)], yaws = [s.act.breach.player.yaw], hands: (number | null)[] = []
  for (let k = 0; k < 8 * TICK_HZ && s.act.breach.rooms!.move !== undefined; k++) {
    s = tick(s, { ...IDLE_INPUT, yawDelta: look })
    eyes.push(eye(s))
    yaws.push(s.act.breach.player.yaw)
    hands.push(ownHandsOf(s.act, breachView(s.act, []))?.reach?.at.y ?? null)
  }
  return { end: s, eyes, yaws, hands }
}

describe('the way down a hatch', () => {
  it('the first time tonight: the lid, the rim, and three seconds hand under hand, his look his own; later as short as ever', () => {
    const at = atLid(), first = down(at), floor = first.eyes.at(-1)!, top = first.eyes[0]!
    const whole = FIRST_DOWN.lid + FIRST_DOWN.rim + FIRST_DOWN.ladder
    expect(first.end.act.breach.player.underground).toBe(h.id)
    expect(first.eyes.length / TICK_HZ).toBeCloseTo(whole, 0)
    // Between the rim and the floor.
    const ladder = first.eyes.slice(Math.round((FIRST_DOWN.lid + FIRST_DOWN.rim) * TICK_HZ))
    expect(ladder.length / TICK_HZ).toBeGreaterThan(2.7)
    for (let k = 1; k < ladder.length; k++) expect(ladder[k]!).toBeLessThanOrEqual(ladder[k - 1]! + 1e-9)
    // It stands still on every rung, and between two of them it sinks.
    let rests = 0
    for (let k = 1; k < ladder.length; k++) if (ladder[k - 1]! - ladder[k]! < 1e-6 && (k === 1 || ladder[k - 2]! - ladder[k - 1]! >= 1e-6)) rests++
    expect(rests).toBeGreaterThanOrEqual(FIRST_DOWN.rungs - 1)
    expect(top - floor).toBeGreaterThan(2.5)
    // Up again and down once more.
    let s = hold(first.end, 0.5)
    expect(s.act.breach.rooms!.went).toBe(true)
    s = { ...s, act: { ...s.act, breach: { ...at.act.breach, tick: s.act.breach.tick, rooms: { ...at.act.breach.rooms!, went: true } } } }
    expect(down(s).eyes.length / TICK_HZ).toBeCloseTo(ROOM_MOVES.down, 0)
  })

  it('he may look about him on it: his head is not turned for him till the last of it, and he comes off it facing along its tunnel', () => {
    const at = atLid(), { yaws, end } = down(at), free = Math.round((FIRST_DOWN.lid + FIRST_DOWN.rim + FIRST_DOWN.ladder - FIRST_DOWN.turns) * TICK_HZ) - 2
    for (const y of yaws.slice(0, free)) expect(y).toBeCloseTo(yaws[0]!, 9)
    const other = down(at, 0.01)
    expect(other.yaws[free]! - yaws[free]!).toBeGreaterThan(0.5)
    expect(Math.cos(end.act.breach.player.yaw - down(at, 0.004).end.act.breach.player.yaw)).toBeGreaterThan(0.99)
  })

  it('his hand is under the lid till it goes by itself, and on the ladder after, where he looks at it', () => {
    const at = atLid(), rungs = new Set<number>()
    let under = 0
    for (const look of [0, 0.02, 0.04, -0.03]) {
      const { hands } = down(at, look)
      under = Math.max(under, hands.slice(0, Math.round(L.up * TICK_HZ)).filter((y) => y !== null).length)
      for (const y of hands.slice(Math.round((FIRST_DOWN.lid + FIRST_DOWN.rim) * TICK_HZ))) if (y !== null) rungs.add(Math.round(y * 50))
    }
    expect(under).toBeGreaterThan(3)
    expect(under).toBeLessThan(L.up * TICK_HZ)
    expect(rungs.size).toBeGreaterThan(3)
  })
})

describe('a hatch\'s lid', () => {
  const step = 1 / TICK_HZ
  it('comes up slowly, all but stands at its height, and falls over from there faster and faster', () => {
    const pace = (t: number): number => (lidUp(t + step, L.ajar) - lidUp(t, L.ajar)) / step
    expect(lidUp(0, L.ajar)).toBe(L.ajar)
    expect(lidUp(0.2, L.ajar)).toBeLessThan(0.4)
    expect(lidUp(L.up, L.ajar)).toBeCloseTo(L.height, 6)
    const fastest = Math.max(...Array.from({ length: 18 }, (_, k) => pace(k * step)))
    expect(pace(L.up - 1.5 * step)).toBeLessThan(0.25 * fastest)
    expect(pace(L.up + 0.2)).toBeGreaterThan(pace(L.up + 0.05))
    expect(lidUp(L.up + L.falls, L.ajar)).toBeCloseTo(L.over, 6)
    expect(lidUp(3, L.ajar)).toBe(L.over)
  })
})
