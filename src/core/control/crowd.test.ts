/** breeds-4, step 1000, 2026-12-23: "One odd thing: the guests stood in a queue thirty steps from her the whole time and nobody ran." */
import { expect, it } from 'vitest'
import { GUESTS, ticks } from '../data/control.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { caseOf } from './cases.ts'
import { clearsFirst } from './clearing.ts'
import { ringAt } from './crowd.ts'
import { giveOrder, startEscape, stepEscape } from './escape.ts'
import { far } from './ground.ts'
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

// Two players of 2026-12-31 pressed CLEAR five and eight times: "the guests went slowly, in a clump, and stayed close to her". Of those near what hunts 27 of 100 had gone toward it.
it('whoever is told to get away goes away from it at once, and most are out of the ring in eight seconds', () => {
  const by: Record<string, { in: number; out: number; toward: number }> = {}
  for (const name of REFERENCE_PARK_NAMES) for (const kind of ['first', 'hunter'] as const) for (const seed of [1, 2, 3, 4]) {
    const { park } = referencePark(name), e = startEscape(park, caseOf(park, kind, seed)!), b = e.beasts[0]!, of = (by[kind] ??= { in: 0, out: 0, toward: 0 })
    let to = null as ReturnType<typeof clearsFirst>
    for (let t = 0; t < ticks(20) && !to; t++) { stepEscape(e); if (t > ticks(4)) to = clearsFirst(e) }
    if (!to) continue
    const from = b.at, ring = ringAt(e, to.at, to.beast), ids = e.guests.filter((g) => about(g) && far(g.at, ring.at) < ring.metres).map((g) => ({ g, was: far(g.at, from) }))
    expect(ring.left).toBe(ids.length)
    giveOrder(e, { kind: 'clear', at: to.at })
    for (let t = 0; t < ticks(8); t++) stepEscape(e)
    of.in += ids.length
    of.out += ids.filter(({ g }) => !about(g) || far(g.at, kind === 'first' ? b.at : to!.at) >= ring.metres).length
    of.toward += ids.filter(({ g, was }) => about(g) && far(g.at, from) < was - 5).length
  }
  for (const [kind, n] of Object.entries(by)) {
    expect(n.in, kind).toBeGreaterThan(10)
    expect(n.out / n.in, kind).toBeGreaterThan(0.7)
    // Some make for a door that lies a few steps that way: behind it they are safe.
    expect(n.toward / n.in, kind).toBeLessThan(0.15)
  }
}, 60_000)
