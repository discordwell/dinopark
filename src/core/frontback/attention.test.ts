import { describe, expect, it } from 'vitest'
import type { Terrain } from '../../contract/park.ts'
import { FB_SPECIES, TOWER } from '../data/frontBack.ts'
import { penId } from '../ids.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { act, type Action } from './actions.ts'
import { attentionOrder, leaderOf } from './attention.ts'
import { runDay } from './day.ts'
import { parkStateOf } from './night.ts'
import { N, cellOf, newFbPark, type FbPark } from './park.ts'
import { playGame } from './play.ts'
import { readPark } from './rules.ts'

const flat = (): Terrain[] => Array.from({ length: N }, () => 'open' as Terrain)
const ok = (p: FbPark, a: Action): FbPark => {
  const out = act(p, a)
  if (!out.ok) throw new Error(`refused ${JSON.stringify(out.refusal)}`)
  return out.park
}
/** Two pens on a flat site in Series B: a gallimimus (2) and a triceratops (3). */
const two = (): FbPark => {
  let p: FbPark = { ...newFbPark(1, flat()), round: TOWER.round, cashM: 500 }
  p = ok(p, { type: 'pen', species: 'gallimimus', corner: cellOf(2, 10), turn: 'south', fence: 'wire' })
  return ok(p, { type: 'pen', species: 'triceratops', corner: cellOf(11, 9), turn: 'south', fence: 'wire' })
}

describe('attention by day (R150)', () => {
  it('counts what the player did with each animal: named, painted, moved, looked at; nothing for a refused act or a building', () => {
    let p = two()
    expect(p.attention).toEqual({})
    p = ok(p, { type: 'rename', id: 3, name: 'Bess' })
    p = ok(p, { type: 'paint', id: 3, coat: 'rust' })
    p = ok(p, { type: 'look', id: 3 })
    p = ok(p, { type: 'look', id: 3 })
    p = ok(p, { type: 'move', id: 2, corner: cellOf(2, 6), turn: 'south' })
    expect(act(p, { type: 'paint', id: 3, coat: 'rust' }).ok).toBe(false)
    expect(act(p, { type: 'look', id: 99 }).ok).toBe(false)
    expect(p.attention).toEqual({
      2: { named: 0, painted: 0, moved: 1, looked: 0, tower: 0 },
      3: { named: 1, painted: 1, moved: 0, looked: 2, tower: 0 },
    })
    expect(p.pens.find((x) => x.id === 3)!.coat).toBe('rust')
  })

  it('changes no rule of the day: a park looked at, painted and named runs its day as the same park untouched', () => {
    const p = two()
    let q = ok(p, { type: 'look', id: 2 })
    q = ok(q, { type: 'paint', id: 2, coat: 'moss' })
    q = ok(q, { type: 'rename', id: 2, name: p.pens[0]!.name })
    expect(readPark(q).guests).toBe(readPark(p).guests)
    expect(q.cashM).toBe(p.cashM)
    expect(runDay(q).report).toEqual(runDay(p).report)
  })

  it('orders the animals by it, ties to the earlier animal, and gives the night its top (ParkState.leader)', () => {
    const p = two()
    expect(leaderOf(p)).toBeNull()
    expect(parkStateOf(p).leader).toBeNull()
    expect(attentionOrder(p).map((x) => x.pen)).toEqual([2, 3])
    const looked = ok(ok(p, { type: 'look', id: 3 }), { type: 'look', id: 2 })
    expect(attentionOrder(looked).map((x) => x.pen)).toEqual([2, 3])
    const painted = ok(looked, { type: 'paint', id: 3, coat: 'ash' })
    expect(leaderOf(painted)).toBe(3)
    expect(parkStateOf(painted).leader).toBe(penId(3))
  })

  it("the test parks' nights each have a leader the player cared for, not their largest animal", () => {
    for (const name of REFERENCE_PARK_NAMES) {
      const { park } = referencePark(name)
      const lead = park.pens.find((p) => p.id === leaderOf(park))!
      const largest = Math.max(...park.pens.map((p) => FB_SPECIES[p.species].side))
      expect(FB_SPECIES[lead.species].side, name).toBeLessThan(largest)
    }
  })

  it("the scripted players care for their animals as their characters do: the follower's painted first animal, the careful player's named hunters, nothing of the optimiser's own", () => {
    const f = playGame(3, 'follower', undefined, { stopAtRound: 3 }).park
    expect(f.pens[0]!.coat).toBeDefined()
    expect(leaderOf(f)).toBe(f.pens[0]!.id)
    const c = playGame(3, 'careful', undefined, { stopAtRound: 3 }).park
    for (const p of c.pens) expect(!!p.named).toBe(FB_SPECIES[p.species].tags.includes('hunter'))
    const o = playGame(3, 'optimiser', undefined, { stopAtRound: 3 }).park
    expect(o.pens.some((p) => p.named || p.coat)).toBe(false)
  })
})
