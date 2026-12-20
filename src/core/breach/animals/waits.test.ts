// Round twenty-four: what the rules tell the other lanes about a strike as it goes. Actors' 00:34Z: which of a pack waits
// while one strikes, at the frame's edge or circling to it, and on which side (`Actor.waits`). Sound's 00:11Z: a growl
// given up with no bite of its own says so (`strikeOff`), so a growl is never heard on after the animal gave up.
import { describe, expect, it } from 'vitest'
import type { Actor, AnimalTickInput, AnimalTickResult } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { ANIMAL_UNSEEN } from '../../data/animals.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { tickOf } from '../../ids.ts'
import { HOSTILE } from '../../../testing/attention.ts'
import { corridorBreachState, corridorLevel, corridorPoint, corridorWithAnimal } from '../../../testing/levels.ts'
import { spawnActors, startHeadline } from './spawn.ts'
import { stepAnimals } from './step.ts'

const base = corridorLevel()
const raptors: BreachLevel = { ...base, packs: base.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
const at = corridorPoint(9, 10)
const east = -Math.PI / 2

/** You stand at `at` facing `yaw`; the pack stands where `place` puts each; its bites feed `lastBite`. */
function run(seconds: number, yaw: number, place: (k: number) => Partial<Actor>, extra: Partial<AnimalTickInput> = {}, each: (tick: number) => Partial<AnimalTickInput> = () => ({})): AnimalTickResult[] {
  const you = { ...corridorBreachState(raptors).player, at, yaw }
  const actors = spawnActors(raptors).map((x, k) => ({ ...x, mode: 'stalk' as const, timer: 0, ...place(k) }))
  let i: AnimalTickInput = { tick: tickOf(0), player: you, shotFrom: null, shotHit: null, noises: [], actors, attention: actors.map(() => HOSTILE), headline: startHeadline(raptors), walkedCells: 0, doorGrace: false, lit: false, ...extra }
  const rs: AnimalTickResult[] = []
  for (let t = 1; t < seconds * TICK_HZ; t++) {
    const r = stepAnimals(raptors, { ...i, tick: tickOf(t), ...each(t) })
    rs.push(r)
    i = { ...i, actors: r.actors, attention: r.attention, headline: r.headline, ...(r.hits.length > 0 ? { lastBite: tickOf(t) } : {}) }
  }
  return rs
}

const striking = (a: Actor): boolean => a.mode === 'crouch' || a.mode === 'leap'

describe("actors' Actor.waits: the pack's other while one strikes", () => {
  it('one of the pair strikes; the other waits at your frame\'s edge or circles to it, on its side of your look, and never strikes beside it', () => {
    // Two of the pack 6 m ahead, one a little left and one a little right of your look; the third far off.
    const rs = run(6, east, (k) => ({ at: k === 2 ? { x: at.x + 60, z: at.z } : { x: at.x + 6, z: at.z + (k === 0 ? -1 : 1) } }))
    expect(rs.some((r) => r.actors.some(striking))).toBe(true)
    for (const r of rs) {
      expect(r.actors.filter(striking).length).toBeLessThanOrEqual(1)
      for (const a of r.actors) {
        if (striking(a)) expect(a.waits).toBeUndefined()
        if (a.waits === undefined) continue
        // Facing east (+x), left is -z (north of you on the corridor's paper).
        expect(a.waits.side).toBe(a.at.z < at.z ? 'left' : 'right')
      }
    }
    const waited = rs.flatMap((r) => r.actors.filter((a) => a.waits !== undefined))
    expect(waited.length).toBeGreaterThan(0)
    expect(new Set(waited.map((a) => a.waits!.how)).has('edge') || new Set(waited.map((a) => a.waits!.how)).has('circle')).toBe(true)
  })

  it('nothing waits under the rule before R182 (no field for the view to read)', () => {
    const rs = run(2, east, (k) => ({ at: { x: at.x + 60 * (k + 1), z: at.z } }))
    expect(rs.every((r) => r.actors.every((a) => a.waits === undefined))).toBe(true)
  })
})

describe("sound's strikeOff: a growl given up with no bite of its own", () => {
  it('a growl that goes stale while the animal is held off (you cannot break off what you do) ends in one strikeOff, and no growl or bite follows it', () => {
    const rs = run(9, Math.PI / 2, (k) => ({ at: { x: at.x + 4 + k * 40, z: at.z }, mode: 'crouch', timer: 0.1, ...(k === 0 ? { toldAt: tickOf(0) } : {}) }), { helpless: true })
    const offs = rs.flatMap((r, k) => r.events.filter((e) => e.kind === 'strikeOff').map((e) => ({ k, e })))
    expect(offs).toHaveLength(1)
    expect(offs[0]!.e).toMatchObject({ kind: 'strikeOff', by: 0 })
    // It stood its seconds and its hold, and went at the next tick.
    expect((offs[0]!.k + 1) / TICK_HZ).toBeCloseTo(ANIMAL_UNSEEN.growlUnseenSeconds + ANIMAL_UNSEEN.growlHoldsSeconds, 1)
    expect(rs.some((r) => r.hits.length > 0 || r.events.some((e) => e.kind === 'tell'))).toBe(false)
  })

  it('over a minute of fights, every growl ends in its own bite or a strikeOff before the same animal growls again, and a strikeOff comes before the growl that follows it in the same tick', () => {
    // The pair ahead and close; just after the first growl (1.5 s) you are caught for 8 s in what you cannot break off, so
    // that growl goes stale; after, growls are spent by bites and given again.
    const caught = (t: number): boolean => t >= 1.6 * TICK_HZ && t < 9.6 * TICK_HZ
    const rs = run(60, east, (k) => ({ at: k === 2 ? { x: at.x + 60, z: at.z } : { x: at.x + 7, z: at.z + (k === 0 ? -2 : 2) } }), {}, (t) => (caught(t) ? { helpless: true } : {}))
    const open = new Map<unknown, number>()
    let growls = 0
    let offs = 0
    rs.forEach((r, k) => {
      for (const e of r.events) {
        if (e.kind === 'strikeOff') {
          expect(open.has(e.by)).toBe(true)
          open.delete(e.by)
          offs++
        }
        if (e.kind === 'tell') {
          expect(open.has(e.by), `tick ${k + 1}: ${String(e.by)} growled again with its last growl not ended`).toBe(false)
          open.set(e.by, k)
          growls++
        }
      }
      for (const h of r.hits) open.delete(h.by)
      // A bite spends every other standing growl: each of those ended in a strikeOff this tick.
      if (r.hits.length > 0) expect([...open.keys()]).toEqual([])
    })
    expect(growls).toBeGreaterThan(2)
    expect(offs).toBeGreaterThan(0)
  })
})

// Round twenty-four, step 3: R182 (1) rule 6, "one bites at a time", was wired for a pack's own members only; a large
// animal and the big one began beside a pack's striker.
describe('R182 (1) rule 6 for every hunter: one in its strike at a time', () => {
  const inStrike = (r: AnimalTickResult): number =>
    r.actors.filter((a) => a.mode === 'crouch' || a.mode === 'leap' || ((a.mode === 'swing' || a.mode === 'alert' || a.mode === 'charge') && a.toldAt !== undefined)).length + (r.headline.phase === 'striking' ? 1 : 0)

  it.each(['stegosaurus', 'triceratops', 'tyrannosaurus'] as const)('a loose %s on its ground and a raptor pair beside you never strike at once, and both strike in turn', (species) => {
    const withLarge = corridorWithAnimal(species, 'loose')
    const level: BreachLevel = { ...withLarge, packs: base.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
    const m = level.cellWorldMetres
    const you = { ...corridorBreachState(level).player, at: { x: 22 * m, z: 14 * m - 4 }, yaw: Math.PI }
    const actors = spawnActors(level).map((x) => (x.pack === null ? { ...x, at: { x: 22 * m, z: 14 * m } } : { ...x, mode: 'stalk' as const, timer: 0, at: { x: you.at.x + (x.id % 2 === 0 ? 3 : -3), z: you.at.z - 6 } }))
    let i: AnimalTickInput = { tick: tickOf(0), player: you, shotFrom: null, shotHit: null, noises: [], actors, attention: actors.map(() => HOSTILE), headline: startHeadline(level), walkedCells: 0, doorGrace: false, lit: false }
    const rs: AnimalTickResult[] = []
    for (let t = 1; t < 30 * TICK_HZ; t++) {
      const r = stepAnimals(level, { ...i, tick: tickOf(t) })
      rs.push(r)
      i = { ...i, actors: r.actors, attention: r.attention, headline: r.headline, ...(r.hits.length > 0 ? { lastBite: tickOf(t) } : {}) }
    }
    expect(rs.every((r) => inStrike(r) <= 1)).toBe(true)
    const kinds = new Set(rs.flatMap((r) => r.events.filter((e) => e.kind === 'tell').map((e) => (e.kind === 'tell' && typeof e.by === 'number' ? actors[e.by]!.pack === null : 'big'))))
    expect(kinds).toEqual(new Set([true, false]))
  })
})
