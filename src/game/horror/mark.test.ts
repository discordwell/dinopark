/**
 * R423, 2026-12-27 (far-11, 184: "fired once as it passed to my right; the sights were NOT on it, only its tail there, yet it died. Not sure I believe it"): the dark place a round leaves lies where the round went in,
 * and there is no other. Until then the picture thought of a place for it on the flank he saw.
 */
import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import type { GameEvent } from '../../contract/game.ts'
import { bodyOf, roundMeets, type Bar } from '../../core/breach/nightBody.ts'
import { yourEye } from '../../core/ground/sight.ts'
import { drawnNight } from '../../../tools/actors/drawnBody.ts'
import { openStage, place, seenBy } from '../../../tools/actors/trueShot.ts'

const stage = openStage()
const TAIL = (bars: readonly Bar[]): Bar => bars.filter((b) => b.part === 'tail')[2]!
const FOOT = (bars: readonly Bar[]): Bar => bars.find((b) => b.part === 'left')!
const HEAD = (bars: readonly Bar[]): Bar => bars[bars.findIndex((b) => b.part === 'left') - 2]!
const TRUNK = (bars: readonly Bar[]): Bar => bars.reduce((a, b) => (b.ra + b.rb > a.ra + a.rb ? b : a))

describe('the dark place is where the round went in', () => {
  it.each([
    ['velociraptor', 'stands', 90, 5, 'tail', TAIL], ['velociraptor', 'stands', 90, 5, 'foot', FOOT], ['velociraptor', 'stands', 90, 5, 'trunk', TRUNK], ['velociraptor', 'stands', 45, 5, 'head', HEAD],
    ['dilophosaurus', 'stands', 90, 7, 'tail', TAIL], ['dilophosaurus', 'stands', 45, 7, 'head', HEAD], ['dilophosaurus', 'calls', 90, 7, 'trunk', TRUNK], ['triceratops', 'stands', 90, 9, 'trunk', TRUNK],
  ] as const)('%s that %s, from %i degrees at %i m, in the %s', (kind, pose, from, metres, _name, pick) => {
    const night = drawnNight(stage.act), clock = { seconds: 0 }, { act, body } = place(night, stage, clock, kind, pose, from, metres, 0)
    expect(night.marks()).toEqual([])
    const eye = yourEye(act.level, act.breach.player), seen = seenBy(act, body), it_ = bodyOf(seen, eye), bar = pick(it_.bars)
    const [x, y, z] = [0, 1, 2].map((i) => ((bar.a[i]! + bar.b[i]!) / 2) * it_.scale) as [number, number, number], [s, c] = [Math.sin(it_.yaw), Math.cos(it_.yaw)]
    const at = new Vector3(it_.at.x + x * c + z * s, it_.at.y + y, it_.at.z - x * s + z * c), you = new Vector3(eye.x, eye.y, eye.z), way = at.clone().sub(you).normalize()
    const met = roundMeets(seen, eye, way, 60)!, ends = you.clone().addScaledVector(way, met.metres)
    const shot = { kind: 'shot', from: act.breach.player.at, to: { x: ends.x, z: ends.z }, hit: body.id, gun: 'pistol', rounds: 5, ends: { from: eye, at: { x: ends.x, y: ends.y, z: ends.z }, in: null, of: body.id } } as unknown as GameEvent
    night.frame(act, 'actor:0', clock.seconds + 1 / 60, [shot])
    const marks = night.marks()
    night.dispose()
    expect(marks).toHaveLength(1)
    const off = marks[0]!.clone().sub(you), along = off.dot(way)
    // A hand off the line at the most, and on the side of it he shot at.
    expect(off.addScaledVector(way, -along).length()).toBeLessThan(0.12)
    expect(along).toBeLessThan(at.distanceTo(you) + 0.12)
    expect(along).toBeGreaterThan(met.metres - 0.3)
  })
})
