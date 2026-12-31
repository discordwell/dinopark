/**
 * day-5, 2026-12-26, who let Juniper go to a triceratops that sat by itself: "Her pen, fence, copper tree, walk colours: gone in one blink, bare grass,
 * no farewell, no van, no word. The coldest second of the game." And a month on: "No word of how Juniper fares (waited a month: missed it)." (R391)
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { givenComes as islandMorning, givenHere, givenOf, inTheHall } from '../areas/given.ts'
import { areaAct, landIsle } from '../areas/acts.ts'
import { zooLeft } from '../areas/zoo.ts'
import type { Isle } from '../areas/state.ts'
import { GONE } from '../data/running.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { act } from '../frontback/actions.ts'
import { groundsAtCut } from '../frontback/grounds.ts'
import { emptyOf, isDearToHim } from '../frontback/left.ts'
import { KIND, penById, penEnds, type FbPen } from '../frontback/park.ts'
import { keepZoo, openZoo } from '../keep/zooKeep.ts'
import { givenComes, livesNow } from '../view/givenWords.ts'
import { DAY_TICKS } from './clock.ts'
import { firstWith } from '../testing/isleWith.ts'
import { answerOffer } from './offers.ts'
import { playRunning } from './play.ts'
import { enter, tickRun } from './step.ts'
import { cashOf, type Run } from './state.ts'

let base: Run
beforeAll(() => {
  // One that is open some months yet: another leaves the day after.
  base = firstWith(5, (n) => { const { run } = playRunning(n, 'careful', { days: 12, leaves: true, coasters: 'good', lines: 'good' }), then = structuredClone(run); till(then, GONE.after + 2); return then.stage === 'closing' ? run : null })
}, 400_000)
/** The zoo late in its last year; its first animal has a name of his own, the second is as it was bought. */
function zoo(): { run: Run; dear: FbPen; stock: FbPen } {
  const run = structuredClone(base), [a, b] = run.park.pens as [FbPen, FbPen]
  const { named: _n, ...plain } = b
  run.park = { ...run.park, decor: (run.park.decor ?? []).filter((d) => d.of?.pen !== b.id), pens: run.park.pens.map((p) => (p.id === a.id ? { ...a, name: 'Juniper', named: true as const, coat: 'moss' } : p.id === b.id ? plain : p)) }
  return { run, dear: penById(run.park, a.id)!, stock: penById(run.park, b.id)! }
}
const sells = (run: Run, pen: FbPen): boolean => enter(run, { tick: run.tick, kind: 'act', action: { type: 'sell', id: pen.id, back: true, to: { kind: 'park', nth: 0 } } })
const cellsOf = (run: Run, id: number): number => run.park.owner.reduce((n, o) => n + (o === id ? 1 : 0), 0)
const till = (run: Run, days: number): void => { const to = (Math.floor(run.tick / DAY_TICKS) + days) * DAY_TICKS + 5; while (run.tick < to && run.stage === 'closing') tickRun(run) }

describe('one he made something of, given or sold away', () => {
  it('leaves its place as it was, for the same money, and is in nobody\'s way but a builder\'s', () => {
    const { run, dear } = zoo(), had = cashOf(run), ground = cellsOf(run, dear.id), lanes = [...run.park.laneParent], walks = [...run.park.pathParent]
    expect(isDearToHim(run.park, dear)).toBe(true)
    expect(sells(run, dear)).toBe(true)
    expect(cashOf(run) - had).toBeCloseTo(-(act({ ...base.park, cashM: 100 }, { type: 'sell', id: dear.id }) as { priceM: number }).priceM, 6)
    expect(penById(run.park, dear.id)).toBeUndefined()
    expect(emptyOf(run.park, dear.id)!.empty.pen).toEqual(dear)
    expect([cellsOf(run, dear.id), [...run.park.laneParent], [...run.park.pathParent]]).toEqual([ground, lanes, walks])
    expect(act({ ...run.park, cashM: 500 }, { type: 'pen', species: dear.species, corner: dear.corner, turn: dear.turn, fence: 'wire' }).ok).toBe(false)
    // The clock goes on over it, and a kept game has it.
    till(run, 1)
    expect(openZoo(keepZoo({ run, fight: undefined, entries: null }))!.run.park.grounds).toEqual(run.park.grounds)
  }, 60_000)
  // Found by the suite, 2026-12-26: the zoo's night had counted it as a ground of her kind, out and hungry, with nobody on it.
  it('is no animal\'s ground at night', () => {
    const { run, dear } = zoo(), had = groundsAtCut(run.park)
    sells(run, dear)
    expect(emptyOf(run.park, dear.id)).toBeDefined()
    expect(groundsAtCut(run.park)).toEqual(had)
  })
  it('is taken up when he says so, and is grass again', () => {
    const { run, dear } = zoo()
    sells(run, dear)
    const had = cashOf(run)
    expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'sell', id: dear.id } })).toBe(true)
    expect(cashOf(run)).toBeCloseTo(had, 6)
    expect([emptyOf(run.park, dear.id), cellsOf(run, dear.id)]).toEqual([undefined, 0])
    expect(run.park.kind[dear.corner]).toBe(KIND.free)
  })
  it('comes back into it where the sale is taken back the same day, and nobody writes', () => {
    const { run, dear } = zoo(), was = run.park.pens
    sells(run, dear)
    expect(enter(run, { tick: run.tick, kind: 'act', action: { type: 'unsell' } })).toBe(true)
    expect(run.park.pens).toEqual(was)
    expect(emptyOf(run.park, dear.id)).toBeUndefined()
    expect(run.gone).toEqual([])
  })
  it('writes once, some months on, from where it was let go to', () => {
    const { run, dear } = zoo()
    run.offer = { kind: 'company', month: run.move!.month, until: run.tick + 900, pen: dear.id, species: dear.species, m: 10, nth: 0 }
    run.offered.push(run.offer)
    expect(answerOffer(run, true)).toBe(true)
    expect(emptyOf(run.park, dear.id)!.empty.to).toEqual({ kind: 'company', nth: 0 })
    const heard = (): number => run.events.filter((e) => e.kind === 'fares').length
    till(run, 1)
    expect(heard()).toBe(0)
    let n = 0
    for (let t = 0; t < 4 * DAY_TICKS && run.stage === 'closing'; t++) { const at = run.told; tickRun(run); if (run.told > at) n += run.events.slice(at - run.told).filter((e) => e.kind === 'fares').length }
    expect(n).toBe(1)
    expect(run.gone![0]!.told).toBe(true)
    // Nobody writes how it fares there (R443).
    expect(givenComes({ kind: 'company', nth: 0, species: dear.species, name: 'Juniper', on: 0 }, 'Juniper')).toBeNull()
    // And on the island it is a picture in the hall, and is not told again.
    const here = givenHere(givenOf(run), [])
    expect(here.filter((g) => g.kind === 'company')).toEqual([expect.objectContaining({ name: 'Juniper', came: true })])
    expect(GONE.after).toBeGreaterThan(0)
  }, 60_000)
})

describe('one that is stock', () => {
  it('goes as stock does: grass, and no word', () => {
    const { run, stock } = zoo()
    expect(isDearToHim(run.park, stock)).toBe(false)
    expect(sells(run, stock)).toBe(true)
    expect([emptyOf(run.park, stock.id), cellsOf(run, stock.id), run.gone]).toEqual([undefined, 0, undefined])
  })
})

describe('on the island', () => {
  /** The landing with one that came over with him, in a pen of its own. */
  function landed(): { isle: Isle; pen: FbPen } {
    const start = landIsle(5, zooLeft(zoo().run.park, 400)), crate = start.crates.find((c) => FB_SPECIES[c.species].side < 5)!, area = start.areas[0]!
    for (const c of area.site.kind.keys()) for (const turn of ['south', 'east', 'north', 'west'] as const) {
      const out = areaAct(start, { do: 'uncrate', crate: crate.key, area: area.id, corner: c, turn })
      if (out.ok) return { isle: out.isle, pen: out.isle.areas[0]!.site.pens.find((p) => p.name === crate.name)! }
    }
    throw new Error('no ground for it')
  }
  it('leaves its place, brings no fence back that still stands, and writes some mornings later', () => {
    const { isle, pen } = landed(), out = areaAct(isle, { do: 'site', area: isle.areas[0]!.id, action: { type: 'sell', id: pen.id, back: true, to: { kind: 'park', nth: 0 } } })
    if (!out.ok) throw new Error(out.refusal.code)
    expect(emptyOf(out.isle.areas[0]!.site, pen.id)!.empty.pen.name).toBe(pen.name)
    const word = out.isle.given!.at(-1)!
    expect(word).toMatchObject({ kind: 'park', name: pen.name })
    expect(word.on).toBeGreaterThan(isle.day)
    let now: Isle = { ...out.isle, given: [word] }
    expect(islandMorning(now).happened).toEqual([])
    now = { ...now, day: word.on }
    const told = islandMorning(now)
    expect(told.happened).toEqual([expect.objectContaining({ kind: 'given', name: pen.name })])
    expect(islandMorning(told.isle).happened).toEqual([])
    expect(inTheHall(told.isle).map((given) => given.name)).toContain(pen.name)
    // Taken back the same day it is home, and nobody writes.
    const back = areaAct(out.isle, { do: 'site', area: isle.areas[0]!.id, action: { type: 'unsell' } })
    if (!back.ok) throw new Error(back.refusal.code)
    expect(back.isle.areas[0]!.site.pens.find((p) => p.id === pen.id)?.name).toBe(pen.name)
    expect(back.isle.cashM).toBeCloseTo(isle.cashM, 6)
    expect((back.isle.given ?? []).some((g) => g.name === pen.name && !g.came)).toBe(false)
  }, 60_000)
})

it('says where each of them lives', () => {
  for (const kind of ['park', 'buyer', 'company', 'order'] as const) for (let nth = 0; nth < 5; nth++) expect(livesNow({ kind, nth })).toMatch(/^(at|with|by) /)
  void penEnds
})
