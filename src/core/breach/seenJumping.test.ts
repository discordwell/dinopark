/**
 * R125 (2026-12-18): what jumps at you is seen jumping. The first of a pack to leap has stood in your
 * view (within FODDER.stalkMetres, in R139's frame, nothing between) for FODDER.showSeconds before it
 * crouches, however it came at you; once one of the pack has, the next crouches as soon as it stands in
 * your view (R154: no longer from anywhere). Found by actors' seen.ts --strikes: the striker's body was in
 * the frame under 2 s before 26 of 29 strikes, because a pack came in from behind or beside you.
 */
import { describe, expect, it } from 'vitest'
import type { Actor, AnimalTickInput, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { ANIMAL_UNSEEN, FODDER, REACH } from '../data/animals.ts'
import { NIGHT_PRINT } from '../data/look.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { tickOf } from '../ids.ts'
import { lineOfSight } from '../geom/ray.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { HOSTILE } from '../../testing/attention.ts'
import { levelColliders } from '../../level/geometry.ts'
import { spawnActors, startHeadline } from './animals/spawn.ts'
import { stepAnimals } from './animals/step.ts'

const base = corridorLevel()
const pack = base.packs[0]
if (!pack) throw new Error('fixture changed')
const level: BreachLevel = { ...base, packs: [{ ...pack, species: 'velociraptor', strength: 2 }] }
const you: PlayerState = { ...corridorBreachState(level).player, at: corridorPoint(8, 14), yaw: 0 }

/** Where an animal stands from you: its angle off your line of look, and metres. */
function bearing(p: PlayerState, at: { x: number; z: number }): { degrees: number; metres: number } {
  const yaw = Math.atan2(-(at.x - p.at.x), -(at.z - p.at.z))
  return { degrees: (Math.abs(Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw))) * 180) / Math.PI, metres: Math.hypot(at.x - p.at.x, at.z - p.at.z) }
}

const inView = (p: PlayerState, a: Actor): boolean => {
  const b = bearing(p, a.at)
  return b.metres <= FODDER.stalkMetres + 1e-9 && b.degrees <= NIGHT_PRINT.fovDegrees / 2 + 1e-9 && lineOfSight(levelColliders(level), a.at, p.at)
}

/** The pack hunting you from `behind` metres straight behind you; ticks until the first crouch, with each tick's actors. */
function hunt(actors: readonly Actor[], seconds: number) {
  let i: AnimalTickInput = {
    tick: tickOf(0), player: you, shotFrom: null, shotHit: null, noises: [], actors,
    attention: actors.map(() => HOSTILE), headline: startHeadline(level), walkedCells: 0, doorGrace: false, lit: false,
  }
  const ticks: (readonly Actor[])[] = []
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    const r = stepAnimals(level, { ...i, tick: tickOf(t) })
    ticks.push(r.actors)
    if (r.actors.some((a) => a.mode === 'crouch')) return { ticks, crouched: r.actors.find((a) => a.mode === 'crouch') as Actor }
    i = { ...i, actors: r.actors, attention: r.attention.map(() => HOSTILE) }
  }
  return { ticks, crouched: null }
}

const behind = (metres: number): Actor[] => spawnActors(level).map((a, k) => ({ ...a, at: { x: you.at.x + (k - 1) * 1.5, z: you.at.z + metres }, mode: 'stalk', timer: 0 }))

describe('R125: what jumps at you is seen jumping', () => {
  it('the first of a pack to crouch has stood in your view FODDER.showSeconds first, though it came from behind you', () => {
    const { ticks, crouched } = hunt(behind(12), 30)
    if (crouched === null) throw new Error('nothing crouched in 30 s')
    // Before R125 it crouched about a second after it came within reach, behind you, out of the frame.
    expect(bearing(you, crouched.at).degrees).toBeLessThanOrEqual(NIGHT_PRINT.fovDegrees / 2)
    let run = 0
    for (let t = ticks.length - 2; t >= 0 && inView(you, ticks[t]!.find((a) => a.id === crouched.id)!); t--) run++
    expect(run * TICK_SECONDS).toBeGreaterThanOrEqual(FODDER.showSeconds - 2 * TICK_SECONDS)
  })

  it('it comes into view at a walk, not a dash', () => {
    const { ticks, crouched } = hunt(behind(12), 30)
    if (crouched === null) throw new Error('nothing crouched in 30 s')
    const path = ticks.map((t) => t.find((a) => a.id === crouched.id)!).filter((a) => inView(you, a))
    for (let k = 1; k < path.length; k++) expect(Math.hypot(path[k]!.at.x - path[k - 1]!.at.x, path[k]!.at.z - path[k - 1]!.at.z) / TICK_SECONDS).toBeLessThanOrEqual(FODDER.showSpeed + 1e-6)
  })

  // Round eleven (R125's aim, round ten: "most first strikes still come from under the hands or at a
  // member beside you"): standing in view is not enough; the flank opens once the shown one has leapt,
  // so the first strike of a pack is the shown one's. R182 (1) (over R154, which had the next come round into your frame
  // and crouch there at once): the next, behind you and in its reach, turns to you and growls from where it is, out of
  // your view, and crouches there; its leap waits the growl's unseen seconds.
  it('once one of the pack has stood in view and leapt, the next behind you growls from where it is, out of view, and crouches there', () => {
    const actors = behind(6)
    const leapt = actors.map((a, k) => (k === 0 ? { ...a, mode: 'dead' as const, struck: true as const } : a))
    const { ticks, crouched } = hunt(leapt, 10)
    if (crouched === null) throw new Error('nothing crouched in 10 s')
    expect(crouched.id).not.toBe(0)
    expect(bearing(you, crouched.at).degrees).toBeGreaterThan(NIGHT_PRINT.fovDegrees / 2)
    expect(crouched.toldAt).toBeDefined()
    expect(crouched.toldSeen).toBeUndefined()
    expect(crouched.timer).toBeGreaterThanOrEqual(ANIMAL_UNSEEN.growlUnseenSeconds - Math.max(0, bearing(you, crouched.at).metres - REACH.fodderMetres) / FODDER.leapSpeed - 1e-9)
    expect(ticks.length).toBeLessThanOrEqual(5)
  })

  it('of a pack hunting you, one comes in; the rest close round you no nearer than FODDER.closeMetres', () => {
    const { ticks, crouched } = hunt(behind(20), 30)
    if (crouched === null) throw new Error('nothing crouched in 30 s')
    const last = ticks[ticks.length - 1]!
    for (const a of last) if (a.id !== crouched.id) expect(bearing(you, a.at).metres).toBeGreaterThanOrEqual(FODDER.closeMetres - 0.5)
  })

  it('one that has stood in view but not yet leapt does not open the flank: nothing behind you crouches', () => {
    const actors = behind(6)
    const shown = actors.map((a, k) => (k === 0 ? { ...a, at: { x: you.at.x, z: you.at.z - 30 }, shown: FODDER.showSeconds } : a))
    const { crouched } = hunt(shown, 3)
    // Nobody crouches at all, or it is the one he sees.
    expect(crouched === null ? 0 : bearing(you, crouched.at).degrees).toBeLessThanOrEqual(NIGHT_PRINT.fovDegrees / 2)
  })
})
