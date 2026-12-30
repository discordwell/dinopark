/**
 * 540 (playtest far-11, 2026-12-27, who mends lifts): "TOO SHORT: I wanted to look down that shaft with wet palms, and was at the bottom before I had looked". Since 2026-12-30 the way down is a door and a stair behind it: the first time
 * tonight it is walked slowly, later as short as ever.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { HallWay } from '../../contract/room.ts'
import { ROOM_MOVES } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { forward } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { tunnelWay, wayOf } from '../breach/roomPlace.ts'
import { fromCheckpoint, press, tick, type Played } from '../scripted/roomBot.ts'
import { oneNight } from '../testing/oneNight.ts'
import { breachView } from './firstPersonView.ts'

const act = oneNight('compact'), [, w] = act.level.rooms!.flatMap((r, z) => r.ways.map((x): [number, HallWay] => [z, x])).find(([, x]) => x.own === undefined)!
/** Before the door, his face to it, every animal dead. */
function atDoor(): Played {
  const p = fromCheckpoint(act), { feet: _f, fell: _d, ...you } = p.act.breach.player
  return { ...p, act: { ...p.act, breach: { ...p.act.breach, actors: p.act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...you, at: w.door.before, feet: groundAt(act.level, w.door.before), yaw: w.door.facing, pitch: 0, inside: null, underground: null } } } }
}
/** E pressed there, and all the way, his eye a tick. */
function goes(p: Played, look = 0): { readonly end: Played; readonly eyes: readonly number[]; readonly yaws: readonly number[] } {
  let s = press(p)
  const eye = (): number => breachView(s.act, []).camera.at.y, eyes = [eye()], yaws = [s.act.breach.player.yaw]
  for (let k = 0; k < 8 * TICK_HZ && s.act.breach.rooms!.move !== undefined; k++) { s = tick(s, { ...IDLE_INPUT, yawDelta: look }); eyes.push(eye()); yaws.push(s.act.breach.player.yaw) }
  return { end: s, eyes, yaws }
}

describe('the way down to a hall', () => {
  it('takes its time the first time tonight and is as short as ever later, down all the way, and he comes off it facing along its passage', () => {
    const first = goes(atDoor())
    expect(wayOf(act.level, first.end.act.breach.player.underground)?.at).toBe(w)
    expect(first.eyes.length / TICK_HZ).toBeCloseTo(ROOM_MOVES.firstDown, 0)
    for (let k = 1; k < first.eyes.length; k++) expect(first.eyes[k]!).toBeLessThanOrEqual(first.eyes[k - 1]! + 0.02)
    expect(first.eyes[0]! - first.eyes.at(-1)!).toBeGreaterThan(2.5)
    const on = tunnelWay(w), looks = forward(first.end.act.breach.player.yaw)
    expect(looks.x * -on.x + looks.z * -on.z).toBeLessThan(-0.95)
    const again = atDoor(), went = { ...again, act: { ...again.act, breach: { ...again.act.breach, rooms: { ...again.act.breach.rooms!, went: true as const } } } }
    expect(goes(went).eyes.length / TICK_HZ).toBeCloseTo(ROOM_MOVES.down, 0)
  })

  it('leads up again by the same door, to where he stood before it', () => {
    const down = goes(atDoor()).end, up = goes({ ...down, act: { ...down.act, breach: { ...down.act.breach, player: { ...down.act.breach.player, at: w.at, yaw: Math.atan2(tunnelWay(w).x, tunnelWay(w).z) } } } })
    expect(up.end.act.breach.player.underground).toBeNull()
    expect(Math.hypot(up.end.act.breach.player.at.x - w.door.before.x, up.end.act.breach.player.at.z - w.door.before.z)).toBeLessThan(0.6)
  })
})
