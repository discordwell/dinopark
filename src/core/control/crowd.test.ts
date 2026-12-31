/** breeds-4, step 1000, 2026-12-23: "One odd thing: the guests stood in a queue thirty steps from her the whole time and nobody ran." */
import { expect, it } from 'vitest'
import { GUESTS, ticks } from '../data/control.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { caseOf } from './cases.ts'
import { clearsFirst } from './clearing.ts'
import { ringOf } from './crowd.ts'
import { giveOrder, startEscape, stepEscape } from './escape.ts'
import { far, secondsToAll, squareAt } from './ground.ts'
import { about, loose, type Escape, type Guest } from './state.ts'

const awake = (e: Escape): Escape['beasts'] => e.beasts.filter((b) => loose(b))

it('nobody queues on or strolls beside what hunts: they run, get clear, hide or stand stock still', () => {
  const did = new Set<string>(), still = new Map<string, { x: number; y: number }>()
  let looked = 0, idle = 0
  for (const name of REFERENCE_PARK_NAMES) for (const seed of [1, 2, 3]) {
    const { park } = referencePark(name), c = caseOf(park, 'hunter', seed)!, e = startEscape(park, c)
    for (let t = 0; t < ticks(60) && !e.over; t++) {
      stepEscape(e)
      if (t < ticks(GUESTS.hears[1] + 1)) continue
      for (const g of e.guests.filter(about)) {
        const near = Math.min(Infinity, ...awake(e).map((b) => far(b.at, g.at)))
        // Well inside what they hear of, so that whoever it has just come near has had his moment.
        if (near > GUESTS.knows - GUESTS.nearer) continue
        looked++
        if (g.mood === 'stroll') idle++
        else did.add(g.mood)
        const key = `${name}:${seed}:${g.id}`, was = still.get(key)
        if (g.mood === 'freeze' && was) expect(far(was, g.at)).toBeLessThan(0.01)
        if (g.mood === 'freeze') still.set(key, { ...g.at })
        else still.delete(key)
      }
    }
  }
  expect(looked).toBeGreaterThan(2000)
  expect(idle / looked).toBeLessThan(0.1)
  expect([...did].sort()).toEqual(expect.arrayContaining(['clear', 'freeze', 'hide', 'run']))
}, 60_000)

it('they stroll on once it is home', () => {
  const { park } = referencePark(REFERENCE_PARK_NAMES[0]!), e = startEscape(park, caseOf(park, 'hunter', 2)!)
  const afraid = (): Guest[] => e.guests.filter((g) => g.mood === 'hide' || g.mood === 'freeze')
  for (let t = 0; t < ticks(60) && !afraid().length; t++) stepEscape(e)
  expect(afraid().length).toBeGreaterThan(0)
  for (const b of e.beasts) b.fate = 'home'
  for (let t = 0; t < ticks(1); t++) stepEscape(e)
  expect(afraid()).toEqual([])
}, 60_000)

// Two players of 2026-12-31 pressed CLEAR five and eight times: "the guests went slowly, in a clump, and stayed close to her". Of those near what hunts 27 of 100 had gone toward it, and the number stood on people far off.
it('whoever is told to get away goes away from it at once; the ring is about whom it is after, and its number falls as they go', () => {
  const by: Record<string, { at: number[]; steps: number; toward: number }> = {}
  for (const name of REFERENCE_PARK_NAMES) for (const kind of ['first', 'hunter'] as const) for (const seed of [1, 2, 3, 4]) {
    const { park } = referencePark(name), e = startEscape(park, caseOf(park, kind, seed)!), b = e.beasts[0]!, of = (by[kind] ??= { at: [0, 0], steps: 0, toward: 0 })
    let to: ReturnType<typeof clearsFirst> = null
    for (let t = 0; t < ticks(20) && !(to && ringOf(e, b)?.told === false); t++) { stepEscape(e); to = t > ticks(4) ? clearsFirst(e) : null }
    const ring = ringOf(e, b)
    if (!to || !ring) continue
    if (kind === 'hunter') expect(ring.at).toEqual(e.guests[b.prey]!.at)
    of.at[0]! += ring.left
    giveOrder(e, { kind: 'clear', at: to.at })
    // Second by second, by how far it would have to run to each of them.
    for (let t = 0; t < 5; t++) {
      const runs = secondsToAll(e.closed, 'small', b.at, 1), was = e.guests.map((g) => runs[squareAt(g.at)]!)
      for (let i = 0; i < ticks(1); i++) stepEscape(e)
      e.guests.forEach((g, n) => { if (g.mood !== 'go') return; of.steps++; if (runs[squareAt(g.at)]! < was[n]! - 1) of.toward++ })
    }
    of.at[1]! += ringOf(e, b)?.left ?? 0
  }
  for (const [kind, n] of Object.entries(by)) {
    expect(n.at[0], kind).toBeGreaterThan(10)
    expect(n.at[1]! / n.at[0]!, kind).toBeLessThan(0.35)
    // Some make for a door a few steps that way, or round a house to open ground; on the islands it is one step in fifty.
    expect(n.toward / n.steps, kind).toBeLessThan(0.2)
  }
}, 60_000)

// "Nobody is near" stood on the button while it was over somebody, with people beside it, one of whom it had next (a player of 2026-12-31).
it('while it is over somebody the ring is about whom it has chosen next', () => {
  let seen = 0
  for (const name of REFERENCE_PARK_NAMES) for (const seed of [1, 2, 3]) {
    const { park } = referencePark(name), e = startEscape(park, caseOf(park, 'hunter', seed)!), b = e.beasts[0]!
    while (!e.over && b.mood !== 'over') stepEscape(e)
    for (let t = 0; t < ticks(2); t++) stepEscape(e)
    if (b.mood !== 'over' || b.prey < 0) continue
    seen++
    expect(ringOf(e, b)?.at).toEqual(e.guests[b.prey]!.at)
    expect(clearsFirst(e)?.beast).toBe(b.id)
  }
  expect(seen).toBeGreaterThan(3)
}, 60_000)
