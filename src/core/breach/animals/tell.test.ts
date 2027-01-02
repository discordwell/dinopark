// R139: no hit comes with nothing before it; since R182 (1), its growl. Round sixteen (the owner's since 2026-12-19, "if the player doesn't see it
// it doesn't matter"; the coordinator's (c)): a hit lands only if its striker stood in your frame the whole of the last
// second. R154 (round seventeen): one out of your frame tells where it is and does not wait behind you: it comes round
// into your frame and strikes from there.
import { describe, expect, it } from 'vitest'
import type { AnimalTickInput, AnimalTickResult, Framed } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { Tick } from '../../../contract/ids.ts'
import { ANIMAL_UNSEEN } from '../../data/animals.ts'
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
function night(yaw: number, seconds: number, crouched: boolean, from = 0, framed?: Framed, cover?: AnimalTickInput['cover'], lastBite?: Tick, toldAt?: Tick, helpless = false): AnimalTickResult[] {
  const you = { ...corridorBreachState(raptors).player, at, yaw }
  const actors = spawnActors(raptors).map((x, k) => ({ ...x, at: { x: at.x + (crouched ? 4 : 6) + k * 40, z: at.z }, mode: crouched ? ('crouch' as const) : ('stalk' as const), timer: crouched ? 0.1 : 0, ...(k === 0 && framed ? { framed } : {}), ...(k === 0 && toldAt !== undefined ? { toldAt } : {}) }))
  let i: AnimalTickInput = { tick: tickOf(0), player: you, shotFrom: null, shotHit: null, noises: [], actors, attention: actors.map(() => HOSTILE), headline: startHeadline(raptors), walkedCells: 0, doorGrace: false, lit: false, ...(cover ? { cover } : {}), ...(lastBite !== undefined ? { lastBite } : {}), ...(helpless ? { helpless } : {}) }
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
})

// R182 (1), R177, 08 section 10.1 (his side's research): every bite comes after its striker's growl, from where it stands,
// turned to you: 2 s after a growl out of your view, 1 s after one in it (ANIMAL_UNSEEN). Before R182 (round sixteen, R154)
// one out of your frame walked round into it and stood a second there first: ANIMAL_UNSEEN.walksIntoView restores that.
describe('R182: the growl before every bite', () => {
  const growlTick = (rs: readonly AnimalTickResult[], by = 0): number => firstTick(rs, (r) => r.events.some((e) => e.kind === 'tell' && e.by === by))
  const hitTick = (rs: readonly AnimalTickResult[]): number => firstTick(rs, (r) => r.hits.length > 0)

  it('a raptor crouched behind you growls from where it is, out of your view, and bites no sooner than its unseen seconds after; it never comes round into your frame', () => {
    const rs = night(Math.PI / 2, 12, true)
    const growl = growlTick(rs)
    expect(growl).toBeGreaterThanOrEqual(0)
    expect(rs[growl]?.events).toContainEqual({ kind: 'tell', by: 0, at: expect.any(Object), inSeconds: ANIMAL_UNSEEN.growlUnseenSeconds, seen: false })
    const hit = hitTick(rs)
    expect(hit).toBeGreaterThan(growl)
    expect((hit - growl) / TICK_HZ).toBeGreaterThanOrEqual(ANIMAL_UNSEEN.growlUnseenSeconds - 1e-9)
    // Round sixteen's rule had it walk round into the frame; now it stays where it growled, behind you.
    expect(rs.slice(0, hit).every((r) => offLook(r, Math.PI / 2) > NIGHT_PRINT.fovDegrees / 2)).toBe(true)
  })

  it('a raptor stalking in front of you growls in your view and bites no sooner than its seen seconds after', () => {
    const rs = night(-Math.PI / 2, 8, false)
    const growl = growlTick(rs)
    const hit = hitTick(rs)
    expect(growl).toBeGreaterThanOrEqual(0)
    expect(rs[growl]?.events).toContainEqual({ kind: 'tell', by: 0, at: expect.any(Object), inSeconds: ANIMAL_UNSEEN.growlSeenSeconds, seen: true })
    expect(hit).toBeGreaterThan(growl)
    expect((hit - growl) / TICK_HZ).toBeGreaterThanOrEqual(ANIMAL_UNSEEN.growlSeenSeconds - 1e-9)
    expect(hitSeen(rs, -Math.PI / 2)).toBe(true)
  })

  it("every bite in a raptor's twelve seconds behind you comes its growl's seconds after a growl of its own", () => {
    const rs = night(Math.PI / 2, 12, true)
    rs.forEach((r, k) => {
      if (r.hits.length === 0) return
      const by = r.hits[0]!.by
      const last = rs.slice(0, k).findLastIndex((x) => x.events.some((e) => e.kind === 'tell' && e.by === by))
      expect(last).toBeGreaterThanOrEqual(0)
      const growl = rs[last]!.events.find((e) => e.kind === 'tell' && e.by === by)
      expect(growl?.kind === 'tell' ? (k - last) / TICK_HZ >= growl.inSeconds - 1e-9 : false).toBe(true)
    })
  })

  it('nothing growls or bites in the rest after a bite; after it, it growls afresh before it bites', () => {
    const rest = Math.round(ANIMAL_UNSEEN.restSeconds * TICK_HZ)
    // A bite landed at tick 60; a raptor crouched behind you from tick 61 on.
    const rs = night(Math.PI / 2, 12, true, 61, undefined, undefined, tickOf(60))
    const growl = growlTick(rs)
    expect(growl + 61).toBeGreaterThanOrEqual(60 + rest)
    expect(hitTick(rs) + 61).toBeGreaterThanOrEqual(60 + rest + ANIMAL_UNSEEN.growlUnseenSeconds * TICK_HZ)
  })

  it('a growl given before the last bite is spent, and one gone stale is given again, before a bite', () => {
    // Growled at tick 0; a bite landed at tick 10; at tick 200 it is crouched behind you: it growls again.
    const spent = night(Math.PI / 2, 6, true, 200, undefined, undefined, tickOf(10), tickOf(0))
    expect(growlTick(spent)).toBeGreaterThanOrEqual(0)
    expect((hitTick(spent) - growlTick(spent)) / TICK_HZ).toBeGreaterThanOrEqual(ANIMAL_UNSEEN.growlUnseenSeconds - 1e-9)
    // Growled at tick 0 and nothing since: twenty seconds on it is stale.
    const stale = night(Math.PI / 2, 6, true, 600, undefined, undefined, undefined, tickOf(0))
    expect(growlTick(stale)).toBeGreaterThanOrEqual(0)
    expect((hitTick(stale) - growlTick(stale)) / TICK_HZ).toBeGreaterThanOrEqual(ANIMAL_UNSEEN.growlUnseenSeconds - 1e-9)
  })

  it('nothing growls or bites while you cannot break off what you do (the waking after a death)', () => {
    const rs = night(Math.PI / 2, 6, true, 0, undefined, undefined, undefined, undefined, true)
    expect(growlTick(rs)).toBe(-1)
    expect(hitTick(rs)).toBe(-1)
  })

})

/**
 * R190 (1), the doorway: a raptor crouched 4 m east of you, its growl given in your view at tick 0 (or none, `growled`
 * false); you are inside the station on the ticks `inside` says. Each tick's result, and whether you were inside it.
 * The bites feed the next tick's `lastBite`, as the breach does.
 */
function doorway(seconds: number, inside: (tick: number) => boolean, growled = true, crouched = true): { rs: AnimalTickResult[]; ins: boolean[] } {
  const you = { ...corridorBreachState(raptors).player, at, yaw: -Math.PI / 2 }
  const actors = spawnActors(raptors).map((x, k) => ({ ...x, at: { x: at.x + 4 + k * 40, z: at.z }, mode: crouched ? ('crouch' as const) : ('stalk' as const), timer: crouched ? 0.1 : 0, ...(k === 0 && growled ? { toldAt: tickOf(0), toldSeen: true as const } : {}) }))
  let i: AnimalTickInput = { tick: tickOf(0), player: you, shotFrom: null, shotHit: null, noises: [], actors, attention: actors.map(() => HOSTILE), headline: startHeadline(raptors), walkedCells: 0, doorGrace: false, lit: false }
  const rs: AnimalTickResult[] = []
  const ins: boolean[] = []
  for (let t = 1; t < seconds * TICK_HZ; t++) {
    const inn = inside(t)
    const r = stepAnimals(raptors, { ...i, tick: tickOf(t), player: { ...you, inside: inn ? (base.stations[0]?.cell ?? null) : null } })
    rs.push(r)
    ins.push(inn)
    i = { ...i, actors: r.actors, attention: r.attention, headline: r.headline, ...(r.hits.length > 0 ? { lastBite: tickOf(t) } : {}) }
  }
  return { rs, ins }
}

/** Ticks you stood outside in `rs` from index `from` (exclusive) to `to` (exclusive). */
const outdoors = (ins: readonly boolean[], from: number, to: number): number => ins.slice(from + 1, to).filter((x) => !x).length

/** Every bite in `rs`: its tick, and its growl's tick and the seconds it asked (-1, 0 for the growl given at tick 0 before `rs`). */
function bites(rs: readonly AnimalTickResult[]): { hit: number; growl: number; asks: number }[] {
  return rs.flatMap((r, k) => {
    if (r.hits.length === 0) return []
    const by = r.hits[0]!.by
    const last = rs.slice(0, k).findLastIndex((x) => x.events.some((e) => e.kind === 'tell' && e.by === by))
    const growl = last < 0 ? undefined : rs[last]!.events.find((e) => e.kind === 'tell' && e.by === by)
    return [{ hit: k, growl: last, asks: growl?.kind === 'tell' ? growl.inSeconds : ANIMAL_UNSEEN.growlSeenSeconds }]
  })
}

describe('R190 (1): a growl is kept through a short step indoors', () => {
  // Round twenty-three (gameplay lane, pack-fight's stranded night at a station door, compact 5): a dilophosaur crouched
  // on a player who had stepped into the station, aged its growl there and leapt as the player stepped out: 57 one-tick
  // hurts in a night where the old rule gave 7. R190 (1) keeps the growl through a short step in, its clock standing still.
  it('a growl you heard before you stepped into a station waits its seconds heard outdoors once you step out; it does not leap as you step out', () => {
    const out = Math.round(1.5 * TICK_HZ)
    const { rs, ins } = doorway(6, (t) => t < out)
    const hit = rs.findIndex((r) => r.hits.length > 0)
    expect(hit).toBeGreaterThanOrEqual(0)
    // Kept: no growl again for a step in shorter than growlHoldsSeconds.
    expect(rs.slice(0, hit).some((r) => r.events.some((e) => e.kind === 'tell'))).toBe(false)
    expect(outdoors(ins, -1, hit) / TICK_HZ).toBeGreaterThanOrEqual(ANIMAL_UNSEEN.growlSeenSeconds - 2 / TICK_HZ)
  })

  it('in longer than its growlHoldsSeconds, the growl is gone: it growls again when you come out and waits its full seconds', () => {
    const out = Math.round((ANIMAL_UNSEEN.growlHoldsSeconds + 1) * TICK_HZ)
    const { rs, ins } = doorway(out / TICK_HZ + 6, (t) => t < out)
    const hit = rs.findIndex((r) => r.hits.length > 0)
    expect(hit).toBeGreaterThanOrEqual(0)
    const growl = rs.slice(0, hit).findLastIndex((r) => r.events.some((e) => e.kind === 'tell' && e.by === 0))
    expect(growl + 1).toBeGreaterThanOrEqual(out)
    expect(outdoors(ins, growl, hit) / TICK_HZ).toBeGreaterThanOrEqual(ANIMAL_UNSEEN.growlSeenSeconds - 1e-9)
  })

  it('a player jittering on the threshold for a minute hears no animal growl twice inside four seconds, and is never bitten without the full growl heard outdoors', () => {
    // In and out on a fixed pseudo-random beat: stints of 0.1 to 6 s, so some outlast the growl's hold.
    let seed = 7
    const beat: boolean[] = []
    let inn = false
    while (beat.length < 61 * TICK_HZ) {
      seed = (seed * 1103515245 + 12345) % 2147483648
      const stint = 3 + (seed % (6 * TICK_HZ))
      for (let k = 0; k < stint; k++) beat.push(inn)
      inn = !inn
    }
    for (const crouched of [true, false]) {
      const { rs, ins } = doorway(60, (t) => beat[t]!, false, crouched)
      const growls = rs.flatMap((r, k) => r.events.filter((e) => e.kind === 'tell').map((e) => ({ k, by: e.kind === 'tell' ? e.by : null })))
      expect(growls.length).toBeGreaterThan(1)
      for (const [j, g] of growls.entries()) {
        const next = growls.slice(j + 1).find((x) => x.by === g.by)
        if (next) expect((next.k - g.k) / TICK_HZ).toBeGreaterThanOrEqual(ANIMAL_UNSEEN.growlHoldsSeconds - 1e-9)
      }
      // Sound's strikeOff: each growl ends in its own bite or a strikeOff before the same animal growls again.
      const open = new Set<unknown>()
      for (const r of rs) {
        for (const e of r.events) {
          if (e.kind === 'strikeOff') expect(open.delete(e.by)).toBe(true)
          if (e.kind === 'tell') {
            expect(open.has(e.by)).toBe(false)
            open.add(e.by)
          }
        }
        for (const h of r.hits) open.delete(h.by)
      }
      const all = bites(rs)
      expect(all.length).toBeGreaterThan(0)
      for (const b of all) {
        expect(b.growl).toBeGreaterThanOrEqual(0)
        expect(outdoors(ins, b.growl, b.hit) / TICK_HZ).toBeGreaterThanOrEqual(b.asks - 1e-9)
      }
    }
  })
})

// Round twenty (stranger W, notes/play/breach-w n612: "a guard died for a raptor my shot killed in the same instant"): a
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
