// R139: no hit comes with nothing before it. Round sixteen (the owner's since 2026-12-19, "if the player doesn't see it
// it doesn't matter"; the coordinator's (c)): a hit lands only if its striker stood in your frame the whole of the last
// second. R154 (round seventeen): one out of your frame tells where it is and does not wait behind you: it comes round
// into your frame and strikes from there.
import { describe, expect, it } from 'vitest'
import type { AnimalTickInput, AnimalTickResult, Framed } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { STRIKE_WARNING } from '../../data/animals.ts'
import { NIGHT_PRINT } from '../../data/look.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { tickOf } from '../../ids.ts'
import { HOSTILE } from '../../../testing/attention.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../../testing/levels.ts'
import { spawnActors, startHeadline } from './spawn.ts'
import { stepAnimals } from './step.ts'

const base = corridorLevel()
const raptors: BreachLevel = { ...base, packs: base.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
const at = corridorPoint(9, 10)

/** One raptor east of you, 4 m off crouched to leap or 6 m off stalking; you face `yaw`. Returns each tick's result. */
function night(yaw: number, seconds: number, crouched: boolean, from = 0, framed?: Framed, cover?: AnimalTickInput['cover']): AnimalTickResult[] {
  const you = { ...corridorBreachState(raptors).player, at, yaw }
  const actors = spawnActors(raptors).map((x, k) => ({ ...x, at: { x: at.x + (crouched ? 4 : 6) + k * 40, z: at.z }, mode: crouched ? ('crouch' as const) : ('stalk' as const), timer: crouched ? 0.1 : 0, ...(k === 0 && framed ? { framed } : {}) }))
  let i: AnimalTickInput = { tick: tickOf(0), player: you, shotFrom: null, shotHit: null, noises: [], actors, attention: actors.map(() => HOSTILE), headline: startHeadline(raptors), walkedCells: 0, doorGrace: false, lit: false, ...(cover ? { cover } : {}) }
  const out: AnimalTickResult[] = []
  for (let t = from; t < from + seconds * TICK_HZ; t++) {
    const r = stepAnimals(raptors, { ...i, tick: tickOf(t) })
    out.push(r)
    i = { ...i, actors: r.actors, attention: r.attention, headline: r.headline }
  }
  return out
}

const firstTick = (rs: readonly AnimalTickResult[], f: (r: AnimalTickResult) => boolean): number => rs.findIndex(f)

/** Raptor `id`'s bearing off your look, degrees, in a tick's result; you stand at `at` facing `yaw`. */
const offLook = (r: AnimalTickResult, yaw: number, id = 0): number => {
  const a = r.actors[id]!
  const toward = Math.atan2(-(a.at.x - at.x), -(a.at.z - at.z))
  return (Math.abs(Math.atan2(Math.sin(toward - yaw), Math.cos(toward - yaw))) * 180) / Math.PI
}

/**
 * Every tick of the second before the first hit had its striker inside the frame's half width of your look. R154: the
 * striker is the pack's one that was seen, not always the raptor that was behind you.
 */
function hitSeen(rs: readonly AnimalTickResult[], yaw: number): boolean {
  const hit = firstTick(rs, (r) => r.hits.length > 0)
  const by = rs[hit]?.hits[0]?.by
  if (hit < TICK_HZ || typeof by !== 'number') return false
  return rs.slice(hit - TICK_HZ, hit).every((r) => offLook(r, yaw, by) <= NIGHT_PRINT.fovDegrees / 2 + 1e-6)
}

describe('R139: a warning before every hit', () => {
  // Facing east is yaw -pi/2 (forward(yaw) runs along atan2(-x, -z)).
  it('a raptor crouched behind you tells where it is, comes round into your frame, and lands only after a second there', () => {
    // Round sixteen it held at your back for as long as you never turned (60 scripted nights: nobody hurt).
    const rs = night(Math.PI / 2, 12, true)
    const tell = firstTick(rs, (r) => r.events.some((e) => e.kind === 'tell' && e.by === 0))
    expect(tell).toBeGreaterThanOrEqual(0)
    expect(rs[tell]?.events).toContainEqual({ kind: 'tell', by: 0, at: expect.any(Object), inSeconds: STRIKE_WARNING.tellSeconds })
    expect(firstTick(rs, (r) => r.hits.length > 0)).toBeGreaterThan(tell)
    expect(hitSeen(rs, Math.PI / 2)).toBe(true)
  })

  it('three seconds in your frame two and a half seconds ago is not a second just now: it comes round again first', () => {
    // A frame clock that ran down at half the pace kept 1.75 s here, and the hit landed bare (sprawling, the first-timer).
    const rs = night(Math.PI / 2, 12, true, 75, { seconds: 3, at: tickOf(0) })
    expect(firstTick(rs, (r) => r.events.some((e) => e.kind === 'tell' && e.by === 0))).toBeGreaterThanOrEqual(0)
    expect(hitSeen(rs.map((r) => r), Math.PI / 2)).toBe(true)
  })

  it('a raptor that left your frame a moment ago, after a second in it, lands only once it is back in it a whole second', () => {
    const rs = night(Math.PI / 2, 12, true, 3, { seconds: 1.5, at: tickOf(0) })
    expect(rs.slice(0, TICK_HZ).some((r) => r.hits.length > 0)).toBe(false)
    expect(hitSeen(rs, Math.PI / 2)).toBe(true)
  })

  // Round twenty (look's 14:57Z; stranger U's hurt #1, a dilophosaur half behind a lamp post and no glow): a post between
  // your eye and the animal hides it, so it is not in your frame and its frame clock does not run; one a metre aside of
  // the line is seen.
  it('a raptor a lamp post hides from you is not in your frame', () => {
    const hidden = night(-Math.PI / 2, 0.2, false, 0, undefined, () => [{ x: at.x + 0.5, z: at.z }])
    expect(hidden.every((r) => r.actors[0]!.framed === undefined)).toBe(true)
    const aside = night(-Math.PI / 2, 0.2, false, 0, undefined, () => [{ x: at.x + 0.5, z: at.z + 1 }])
    expect(aside.at(-1)!.actors[0]!.framed?.seconds).toBeGreaterThan(0.1)
    // Behind you, or past the animal, a post hides nothing.
    const behind = night(-Math.PI / 2, 0.2, false, 0, undefined, () => [{ x: at.x - 0.5, z: at.z }, { x: at.x + 9, z: at.z }])
    expect(behind.at(-1)!.actors[0]!.framed?.seconds).toBeGreaterThan(0.1)
  })

  it('a raptor stalking in front of you gives no tell; you saw it come', () => {
    const rs = night(-Math.PI / 2, 8, false)
    expect(rs.some((r) => r.hits.length > 0)).toBe(true)
    // R154: the rest of its pack come by the edge of your frame and may tell as they cut in; this one gave none.
    expect(rs.some((r) => r.events.some((e) => e.kind === 'tell' && e.by === 0))).toBe(false)
  })
})

// Round twenty (stranger W, docs/play/breach-w n612: "a guard died for a raptor my shot killed in the same instant"): a
// man steps in only for a hit that lands, and a raptor your round drops lands none in the tick it drops. W's sounds put
// the man's scene first and the round after it (W's round reached a raptor the man had already killed).
describe('no hit, and so no man stepping in, from a raptor your round drops', () => {
  it('the tick its hit would land, a round that drops it lands nothing', () => {
    const yaw = -Math.PI / 2
    const rs = night(yaw, 12, true)
    const hit = firstTick(rs, (r) => r.hits.length > 0)
    const by = rs[hit]?.hits[0]?.by
    if (hit < 1 || typeof by !== 'number') throw new Error('no hit to stop')
    const was = rs[hit - 1]!
    const you = { ...corridorBreachState(raptors).player, at, yaw }
    const shot = stepAnimals(raptors, { tick: tickOf(hit), player: you, shotFrom: at, shotHit: by, noises: [], actors: was.actors, attention: was.attention, headline: was.headline, walkedCells: 0, doorGrace: false, lit: false })
    expect(shot.hits).toEqual([])
    expect(shot.actors[by]?.mode).toBe('dead')
  })
})
