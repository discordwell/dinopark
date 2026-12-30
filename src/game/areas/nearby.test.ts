/** Which zones live round him who walks from one into the next, and in which picture each is drawn: nothing springs up before him, and at the line nothing begins and nothing ends. */
import { describe, expect, it } from 'vitest'
import { areaUnder } from '../../core/areas/state.ts'
import { crossingsOn } from '../../core/areas/crossings.ts'
import { SQUARE_M, type HeartId } from '../../core/data/areas.ts'
import { LAND } from '../../core/testing/zonesThere.ts'
import { ROUND, createMakes, createNearby, zonesRound, type Living, type Passed } from './nearby.ts'

const isle = LAND, FRAME: Passed = { seconds: 1 / 60, life: 1 / 60, ran: 1 / 750 }
/** A walk along the island through its zones by an arch, both ways, 6 metres a second; what of it each picture has. */
function walks(sees: (id: HeartId, i: number) => boolean = () => true, ready: (id: HeartId, i: number) => boolean = () => true): { readonly active: HeartId; readonly all: readonly Living[] }[] {
  const c = crossingsOn(isle)[0]!, near = createNearby(), out: { active: HeartId; all: readonly Living[] }[] = []
  let active = c.a.id
  for (let i = 0; i < 2 * 60 * 40; i++) {
    const s = 120 - Math.abs(i - 2400) * 0.1, at = c.down ? { x: c.at.x, z: c.at.z + s } : { x: c.at.x + s, z: c.at.z }, on = areaUnder(isle, at)
    if (on) active = on.id
    out.push({ active, all: near.frame({ isle, at, active, passed: FRAME, ready: (id) => ready(id, i), sees: (id) => sees(id, i) }) })
  }
  return out
}

describe('how far a zone is', () => {
  it('is nothing in it, and the way to its nearest square beside it', () => {
    const c = crossingsOn(isle)[0]!, at = c.down ? { x: c.at.x, z: c.at.z - 30 } : { x: c.at.x - 30, z: c.at.z }, all = zonesRound(isle, at)
    expect(all[0]).toEqual({ id: c.a.id, metres: 0 })
    expect(all.find((z) => z.id === c.b.id)!.metres).toBeCloseTo(30, 6)
    expect(all.map((z) => z.metres)).toEqual([...all.map((z) => z.metres)].sort((a, b) => a - b))
    expect(all).toHaveLength(isle.areas.length)
  })
})

describe('as he goes over a line and back', () => {
  const way = walks()
  it('he goes over it twice, and the zone beyond has lived long before, and the one behind him still does', () => {
    const over = way.flatMap((w, i) => (i > 0 && w.active !== way[i - 1]!.active ? [i] : []))
    expect(over.length).toBeGreaterThanOrEqual(2)
    for (const i of over) for (let k = i - 600; k < i + 600; k++) {
      const [from, to] = [way[i - 1]!.active, way[i]!.active], w = way[k]
      if (w) expect(w.active === from || w.all.some((z) => z.id === from), `${from}, ${k - i} pictures from the line`).toBe(true)
      if (w) expect(w.active === to || w.all.some((z) => z.id === to), `${to}, ${k - i} pictures from the line`).toBe(true)
    }
  })
  it('each of the two is drawn in every picture near the line, the seconds of all of them told once and none twice', () => {
    const told = new Map<HeartId, number>()
    way.forEach((w, i) => {
      for (const z of w.all) { if (z.at) told.set(z.id, (told.get(z.id) ?? 0) + z.at.seconds); if (z.metres < ROUND.near && i > 0) expect(z.at, `${z.id} at ${z.metres.toFixed(0)} m`).not.toBeNull() }
      told.set(w.active, (told.get(w.active) ?? 0) + FRAME.seconds)
      // Never more than what waits for its turn is owed.
      for (const [id, s] of told) if (w.active === id || w.all.some((z) => z.id === id && z.metres < ROUND.near)) expect(Math.abs(s - (i + 1) / 60), id).toBeLessThan(0.5)
    })
  })
  it('of those farther off one at most is drawn in a picture, and none waits long', () => {
    const last = new Map<HeartId, number>()
    way.forEach((w, i) => {
      if (i > 0) expect(w.all.filter((z) => z.at && z.metres >= ROUND.near).length).toBeLessThanOrEqual(1)
      for (const z of w.all) { if (z.at) last.set(z.id, i); expect(i - (last.get(z.id) ?? i)).toBeLessThan(isle.areas.length + 1) }
    })
  })
})

describe('one behind him', () => {
  it('takes its turn as those far off do, till he is so near that somebody of it could stand in his way', () => {
    const way = walks(() => false)
    way.forEach((w, i) => {
      if (i === 0) return
      expect(w.all.filter((z) => z.at && z.metres >= ROUND.touch).length).toBeLessThanOrEqual(1)
      for (const z of w.all) if (z.metres < ROUND.touch) expect(z.at, `${z.id} at ${z.metres.toFixed(1)} m`).not.toBeNull()
    })
  })
  it('is drawn in the very picture he turns round to it in, with all the seconds it waited', () => {
    const TURNS = 1500, way = walks((_, i) => i >= TURNS), there = way[TURNS]!.all.filter((z) => z.metres < ROUND.near)
    expect(there.length).toBeGreaterThan(0)
    for (const z of there) {
      let owed = FRAME.seconds
      for (let k = TURNS - 1; way[k]!.all.find((q) => q.id === z.id)?.at === null; k--) owed += FRAME.seconds
      expect(z.at?.seconds, z.id).toBeCloseTo(owed, 9)
    }
  })
})

describe('one that comes to stand there', () => {
  it('does so far off, or while he looks another way', () => {
    for (const looks of [true, false]) {
      const way = walks(() => looks)
      let was = new Set(way[0]!.all.map((z) => z.id))
      for (const w of way.slice(1)) {
        const comes = w.all.filter((z) => !was.has(z.id) && z.id !== w.active)
        expect(comes.length).toBeLessThanOrEqual(1)
        for (const z of comes) expect(z.metres).toBeGreaterThan(looks ? ROUND.surely - 1 : ROUND.comes - 1)
        was = new Set([...w.all.map((z) => z.id), w.active])
      }
    }
  })
  it('does not before it is made, and is drawn at once when it does', () => {
    const c = crossingsOn(isle)[0]!, way = walks(undefined, (id, i) => id !== c.b.id || i > 200)
    expect(way.slice(0, 201).some((w) => w.all.some((z) => z.id === c.b.id))).toBe(false)
    expect(way[201]!.all.find((z) => z.id === c.b.id)?.at).not.toBeNull()
  })
  it('goes again when he is far from it', () => {
    const near = createNearby(), far = { x: -4 * SQUARE_M, z: -4 * SQUARE_M }, at = { x: crossingsOn(isle)[0]!.at.x, z: crossingsOn(isle)[0]!.at.z }, s = { isle, active: isle.areas[0]!.id, passed: FRAME, ready: () => true, sees: () => false }
    expect(near.frame({ ...s, at }).length).toBeGreaterThan(0)
    expect(near.frame({ ...s, at: far })).toHaveLength(0)
  })
})

it('what they need is made in turn, a piece at a time, once', () => {
  const makes = createMakes(), did: string[] = [], ids = isle.areas.slice(0, 3).map((a) => a.id)
  function* steps(id: HeartId): Generator<undefined, void> { for (let k = 0; k < 3; k++) { did.push(`${id} ${k}`); yield } }
  for (let i = 0; i < 40; i++) makes.frame(ids, steps, 0)
  makes.frame(ids, steps, 50)
  expect(did).toEqual(ids.flatMap((id) => [0, 1, 2].map((k) => `${id} ${k}`)))
  expect(ids.every((id) => makes.ready(id))).toBe(true)
  makes.over()
  expect(makes.ready(ids[0]!)).toBe(false)
})
