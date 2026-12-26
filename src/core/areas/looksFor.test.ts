/** What he has told the nurse he looks for (R393): three players of three were tired of the eggs, "I click without looking, which I had sworn I would not" (day-4, day-3, day-5). */
import { describe, expect, it } from 'vitest'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { DAY, clutches, done, landing, pairOn, settled, stepped, until } from '../testing/nursery.ts'
import type { Genes } from '../data/genes.ts'
import { eggPriceM } from './hatchery.ts'
import { NOTHING, callOf, calls, reasonFor, type LooksFor } from './looksFor.ts'
import { startIsle } from './run.ts'
import type { Clutch, Happened, Isle } from './state.ts'

/** Everything that may be shown all over has been seen, so that nothing is news. */
const seenAll = (isle: Isle): Isle => ({ ...isle, bred: { ...isle.bred, seen: ['size:small', 'size:big', 'marking:stripes', 'marking:spots', 'marking:back', 'marking:mask', 'crown:horns', 'crown:frill', 'voice:high', 'voice:deep', 'temper:gentle', 'temper:fierce', 'build:lean', 'build:stout', 'brood:red'].map((k) => `triceratops:${k}`) } })
const told = (isle: Isle, looks: Partial<LooksFor>): Isle => done(isle, { do: 'looks', looks: { ...NOTHING, ...looks } })
const pair = (a: Genes, b: Genes, seed = 1): Isle => seenAll(settled(pairOn('triceratops', a, b, seed)))
const laid = (isle: Isle): Isle => until(isle, (i) => clutches(i).length > 0)

/** So many days on, nobody looking at a lamp: each clutch as it lay there last, and who hatched of it. */
function left(isle: Isle, days: number): { readonly isle: Isle; readonly rows: readonly { readonly at: Isle; readonly c: Clutch; readonly out: readonly Genes[] }[]; readonly happened: readonly Happened[] } {
  const rows: { at: Isle; c: Clutch; out: Genes[] }[] = [], happened: Happened[] = []
  for (let n = 0; n < days * DAY; n++) {
    const was = isle
    const out: Genes[] = []
    isle = stepped(isle, 1, (h) => { happened.push(h); if (h.kind === 'hatched') out.push(h.genes) })
    for (const c of clutches(was)) if (!clutches(isle).some((x) => x.key === c.key)) rows.push({ at: was, c, out: [...out] })
    // Whoever is grown goes, so that the yard has room.
    for (const y of landing(isle).brood!.young) if (y.days >= 3) isle = done(isle, { do: 'young', area: 'landing', key: y.key, to: 'sell' })
  }
  return { isle, rows, happened }
}

describe('what he looks for', () => {
  it('is every clutch till he has told her something', () => {
    const isle = laid(pair({}, {})), c = clutches(isle)[0]!
    expect(calls(isle, c)).toBe(true)
    expect(reasonFor(isle, c, 0)).toBeNull()
    const { rows } = left(pair({}, {}), 9)
    expect(rows.length).toBeGreaterThan(2)
    expect(rows.every((r) => r.out.length === 1)).toBe(true)
  })

  it('leaves a clutch with nothing of it on its lamp, to be looked at, and lets all of it go for the price of the eggs', () => {
    const isle = laid(told(pair({}, {}), {})), c = clutches(isle)[0]!
    expect(calls(isle, c)).toBe(false)
    // He may choose one of it all the same.
    expect(clutches(done(isle, { do: 'egg', area: 'landing', clutch: c.key, egg: 2 }))[0]!.settled).toBe(true)
    const { rows, happened, isle: end } = left(told(pair({}, {}), {}), 9)
    expect(rows.length).toBeGreaterThan(2)
    expect(rows.every((r) => r.out.length === 0)).toBe(true)
    expect(landing(end).brood!.young).toEqual([])
    const paid = happened.flatMap((h) => (h.kind === 'nurse' ? [h.paidM] : []))
    expect(paid.length).toBe(rows.length)
    for (const m of paid) expect(m).toBeCloseTo(3 * eggPriceM('triceratops'), 9)
  })

  it('loses nothing he said he wanted by his not looking', () => {
    const ways: readonly Partial<LooksFor>[] = [{ coats: ['slate'] }, { sizes: ['small'] }, { coats: ['moss'], sizes: ['big'] }]
    let called = 0, not = 0
    for (const looks of ways) for (const seed of [1, 2, 3, 4]) {
      const { rows } = left(told(pair({ size: ['small', 'big'], coat: ['slate', null] }, { size: ['small', null], coat: [null, 'moss'] }, seed), looks), 14)
      for (const { at, c, out } of rows) {
        const why = c.eggs.map((_, i) => reasonFor(at, c, i)), has = c.eggs.filter((_, i) => why[i]).map((e) => JSON.stringify(e.genes))
        if (has.length) called++; else not++
        expect(calls(at, c)).toBe(has.length > 0)
        expect(out.length, `seed ${seed}`).toBe(has.length ? c.keep : 0)
        for (const g of out) expect(has).toContain(JSON.stringify(g))
      }
    }
    // Both happen, or the test says nothing.
    expect(Math.min(called, not)).toBeGreaterThan(5)
  })

  it('raises a step to the animal he drew even where it is not the nearest yet, and calls him for one that is', () => {
    const want = { species: 'triceratops', name: 'Domino', genes: { size: ['small', 'small'], marking: ['spots', 'spots'] } } as const
    const start = done(told(pair({ size: ['small', null] }, { marking: ['spots', null] }), { drawn: true }), { do: 'want', want })
    const { rows } = left(start, 12)
    let steps = 0
    for (const { at, c, out } of rows) {
      const near = c.eggs.some((e) => e.genes.size?.includes('small') || e.genes.marking?.includes('spots'))
      expect(out.length).toBe(near ? 1 : 0)
      if (near && !calls(at, c)) steps++
      const best = callOf(at, c)
      if (best) expect(best.why.kind).toBe('drawn')
    }
    expect(steps).toBeGreaterThan(0)
  })

  it('calls him once for a thing nobody has ever seen, and not for the next that has it', () => {
    const start = told(settled(pairOn('triceratops', { marking: ['mask', 'mask'] }, { marking: ['mask', 'mask'] })), {})
    // The parents were born with it: it is no news.
    expect(calls(laid(start), clutches(laid(start))[0]!)).toBe(false)
    const plain = told(settled(pairOn('triceratops', { marking: ['spots', null] }, { marking: ['spots', null] })), {}), kinds: string[] = []
    for (const { at, c } of left(plain, 20).rows) { const w = callOf(at, c)?.why; if (w) kinds.push(w.kind === 'new' ? w.copy : w.kind) }
    expect(kinds.filter((k) => k === 'spots').length).toBe(1)
  })

  it('has every clutch of a pair he cares for, and nobody else\'s', () => {
    const isle = laid(pair({}, {})), c = clutches(isle)[0]!, two = [Math.min(...c.of), Math.max(...c.of)] as const
    expect(callOf(told(isle, { pairs: [two] }), c)?.why).toEqual({ kind: 'pair' })
    expect(callOf(told(isle, { pairs: [[90, 91]] }), c)).toBeNull()
  })

  it('takes in the animal he draws, whatever he told her before', () => {
    const isle = done(told(pair({}, {}), {}), { do: 'want', want: { species: 'triceratops', name: 'Pip', genes: { size: ['big', 'big'] } } })
    expect(isle.bred.looks!.drawn).toBe(true)
    expect(done(pair({}, {}), { do: 'want', want: { species: 'triceratops', name: 'Pip', genes: {} } }).bred.looks).toBeUndefined()
  })

  it('is kept with the island', () => {
    const isle = laid(told(settled(pairOn('triceratops', { size: ['small', 'small'] }, { size: ['small', 'big'] })), { coats: ['ash'], sizes: ['small'], pairs: [[1, 2]] }))
    const back = openIsle(encodeIsle({ run: startIsle(isle) }, 0))!.run.isle
    expect(back.bred.looks).toEqual(isle.bred.looks)
    expect(clutches(back)).toEqual(clutches(isle))
  })
})
