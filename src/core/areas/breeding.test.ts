/** Breeding over the island as rules (notes/design/round-13/breeding.md; R290 to R293, R302 to R305). */
import { describe, expect, it } from 'vitest'
import { BOARD, BREED, EGGS, HATCHERY, LAB, kindOf } from '../data/areas.ts'
import { COPIES, bornCoat, lacksOf, shown, statsOf, type Genes, type Trait } from '../data/genes.ts'
import { squareAt } from '../data/squares.ts'
import { N, cellOf, penById, sideOf } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { stirsOf } from '../running/unrest.ts'
import { UNREST } from '../data/breaks.ts'
import { areaAct, landIsle, sentM, tryAct } from './acts.ts'
import { breedToName, forSale, isFamily, ownedOf } from './bred.ts'
import { nextOut } from './escapes.ts'
import { daysLeft, nextStep, towards } from './goal.ts'
import { eggPriceM, hatchesIn, mayPair } from './hatchery.ts'
import { MONTH_TICKS, months } from '../running/clock.ts'
import { orderPaysM, ordersCome, mayGo } from './orders.ts'
import { herdLook } from './range.ts'
import { readIsle } from './reading.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { withKind } from '../testing/isleWith.ts'
import { asPlanned } from '../testing/zonesThere.ts'
import { areaOf, type Isle, type Want } from './state.ts'
import { startIsle, tickIsle } from './run.ts'
import { DAY, clutches, done, flat, landing, pairOn, settled, stepped, until } from '../testing/nursery.ts'

/** A crate's animal out on the landing at the first place from which every pen of its kind there is seen. */
function outBeside(isle: Isle, crate: number, fed = false): Isle {
  for (let corner = 0; corner < 600; corner++) {
    const t = tryAct(isle, { do: 'uncrate', area: 'landing', crate, corner, turn: 'south' })
    if (!t.ok) continue
    const [mine, ...rest] = [...landing(t.isle).site.pens].reverse()
    if (fed && !readIsle(t.isle).areas[0]!.site.pens.at(-1)!.kept) continue
    if (rest.every((p) => p.species !== mine!.species || mayPair(landing(t.isle), mine!, p))) return { ...t.isle, cashM: 900 }
  }
  throw new Error('no place')
}
/** With a breeding zone besides, whose laboratory writes eggs. */
const withLab = (isle: Isle): Isle => withKind(isle, 'hatchery', 0).isle
/** A safari on open ground, whose house stands where its plan has it. */
const PLAIN = asPlanned('safari', 900, true)
const steps = (isle: Isle, n: number, seen: string[] = []): Isle => stepped(isle, n, (h) => seen.push(h.kind))

describe('a nursery', () => {
  it('stands in any area but the hatchery, one to each, and is taken down only empty', () => {
    const isle = pairOn('triceratops', {}, {})
    const two = areaAct(isle, { do: 'nursery', area: 'landing', corner: cellOf(20, 13), turn: 'south' })
    expect(!two.ok && two.refusal.code).toBe('has-nursery')
    const great = withKind(isle, 'hatchery', 0), there = Array.from({ length: N }, (_, corner) => areaAct(great.isle, { do: 'nursery', area: great.id, corner, turn: 'south' }))
    expect(there.some((t) => t.ok)).toBe(false)
    expect(there.some((t) => !t.ok && t.refusal.code === 'has-nursery')).toBe(true)
    const id = landing(isle).nursery!.id
    const busy = areaAct(until(isle, (i) => clutches(i).length > 0), { do: 'pullDown', area: 'landing', resort: id })
    expect(!busy.ok && busy.refusal.code).toBe('lived-in')
    expect(landing(done(isle, { do: 'pullDown', area: 'landing', resort: id })).brood).toBeUndefined()
  })

  it('has eggs of the first morning by its afternoon: three that differ in size alone, and in the next a marking', () => {
    for (const seed of [1, 2, 3, 4]) {
      let isle = steps(pairOn('triceratops', { temper: ['fierce', null] }, { marking: ['spots', null] }, seed), 2)
      const first = clutches(isle)[0]!
      expect(first.eggs.length).toBe(3)
      expect(first.eggs.map((e) => shown(e.genes, 'size')[0]?.copy ?? 'usual').sort()).toEqual(['big', 'small', 'usual'])
      expect(new Set(first.eggs.map((e) => JSON.stringify({ ...e.genes, size: undefined }))).size).toBe(1)
      expect(isle.bred.met).toEqual(['size'])
      isle = until(isle, (i) => i.bred.clutches === 2)
      expect(isle.bred.met).toEqual(['size', 'marking'])
      expect(clutches(isle).at(-1)!.eggs.some((e) => shown(e.genes, 'marking').length > 0)).toBe(true)
    }
  })

  it('keeps the egg that is chosen, and the others pay a little', () => {
    const isle = until(settled(pairOn('triceratops', { size: ['big', 'big'] }, {})), (i) => clutches(i).length > 0), c = clutches(isle)[0]!
    const out = areaAct(isle, { do: 'egg', area: 'landing', clutch: c.key, egg: 1 })
    expect(out.ok && -out.priceM).toBeCloseTo(2 * eggPriceM('triceratops'), 9)
    if (!out.ok) return
    expect(clutches(out.isle)[0]!.eggs).toEqual([c.eggs[1]])
    const later = until(out.isle, (i) => landing(i).brood!.young.length > 0)
    expect(landing(later).brood!.young[0]!.genes).toEqual(c.eggs[1]!.genes)
  })

  it('has its nurse choose the one nearest to what he wants when he does not', () => {
    const want = { species: 'triceratops', name: 'Titan', genes: { size: ['big', 'big'] } } as const
    let isle = done(settled(pairOn('triceratops', { size: ['big', null] }, { size: ['big', null] })), { do: 'want', want })
    isle = until(isle, (i) => clutches(i).length > 0)
    const best = Math.min(...clutches(isle)[0]!.eggs.map((e) => lacksOf(want.genes, e.genes)))
    const seen: string[] = []
    isle = steps(isle, (1 + EGGS.waits) * DAY, seen)
    expect(seen).toContain('nurse')
    expect(lacksOf(want.genes, landing(isle).brood!.young[0]!.genes)).toBe(best)
  })

  // 2026-12-29: "Head nurse: I chose for you and sold the others for $1.6M", to somebody who had come to an island where the eggs had lain most of their month and had not been asked.
  it('chooses for him only when they have lain a whole month past ready, however long they had lain as he came; and hatches at once what he chooses then', () => {
    const isle = until(settled(pairOn('triceratops', {}, {})), (i) => clutches(i).length > 0), key = clutches(isle)[0]!.key, lies = (i: Isle) => clutches(i).find((c) => c.key === key)
    const comes = steps(isle, HATCHERY.hatchDays * DAY - 1), later = steps(comes, EGGS.waits * DAY)
    expect(lies(later)).toMatchObject({ settled: false, kept: [] })
    expect(lies(steps(later, 1))).toBeUndefined()
    const chosen = done(later, { do: 'egg', area: 'landing', clutch: key, egg: 1 }), seen: string[] = []
    const out = steps(chosen, 1, seen)
    expect([lies(out), seen.includes('nurse'), landing(out).brood!.young.map((y) => y.genes)]).toEqual([undefined, false, [lies(isle)!.eggs[1]!.genes]])
  })

  it('asks nothing of him where he has told her what he looks for and it is not there: that clutch goes when it is ready', () => {
    const told = done(settled(pairOn('triceratops', {}, {})), { do: 'looks', looks: { drawn: false, letters: false, coats: ['slate'], sizes: [], pairs: [] } })
    const all = ['size', 'marking', 'crown', 'coat', 'voice', 'temper', 'build', 'brood'].flatMap((t) => COPIES[t as Trait].map((c) => `${t}:${c}`))
    const isle = until({ ...told, bred: { ...told.bred, seen: all } }, (i) => clutches(i).length > 0), seen: string[] = []
    steps(isle, HATCHERY.hatchDays * DAY, seen)
    expect(seen).toContain('nurse')
  })

  it('says beforehand in which month an egg hatches', () => {
    const laid = until(settled(pairOn('triceratops', {}, {})), (i) => clutches(i).length > 0), chosen = done(laid, { do: 'egg', area: 'landing', clutch: clutches(laid)[0]!.key, egg: 0 })
    for (const from of [0, 0.1, 0.3, 0.6, 0.9]) {
      const run = startIsle(chosen)
      run.tick += months(from)
      const said = hatchesIn(run.tick, clutches(chosen)[0]!)
      for (let i = 0; i < 3 * MONTH_TICKS && !run.events.some((e) => e.kind === 'hatched'); i++) tickIsle(run)
      expect(Math.floor(run.events.find((e) => e.kind === 'hatched')!.tick / MONTH_TICKS) + 1, `from ${from}`).toBe(said)
    }
  })

  it('takes a generation about five days', () => {
    const isle = until(settled(pairOn('triceratops', {}, {})), (i) => clutches(i).length > 0)
    const young = until(done(isle, { do: 'egg', area: 'landing', clutch: clutches(isle)[0]!.key, egg: 0 }), (i) => landing(i).brood!.young.length > 0)
    expect(HATCHERY.soonDays + HATCHERY.hatchDays + HATCHERY.growDays).toBe(5)
    expect(landing(young).brood!.young[0]!.days).toBe(0)
  })

  it('has the pairs the player puts together, and no two that cannot see each other', () => {
    let isle = settled(pairOn('triceratops', {}, {}))
    isle = outBeside({ ...isle, crates: [{ key: 9, species: 'triceratops', name: 'Cas', genes: {}, who: 99 }] }, 9)
    const [a, b, c] = landing(isle).site.pens.map((p) => p.id) as [number, number, number]
    const mate = (i: Isle, id: number) => readIsle(i).areas[0]!.brood!.parents.find((p) => p.pen === id)!.mate
    expect(mate(isle, a)).toBe(b)
    isle = done(isle, { do: 'pair', area: 'landing', a, b: c })
    expect([mate(isle, a), mate(isle, b)]).toEqual([c, null])
    // And they stay together.
    expect(mate(steps(isle, 3 * DAY), a)).toBe(c)
  })
})

describe('what a trait does', () => {
  it('gives a small one a smaller pen, and the night the same ground', () => {
    const isle = pairOn('triceratops', { size: ['small', 'small'] }, {}), [ada, bea] = landing(isle).site.pens
    expect([sideOf(ada!), sideOf(bea!)]).toEqual([3, 4])
    expect(landing(isle).site.owner.filter((o) => o === ada!.id).length).toBe(9)
  })

  it('makes the fierce one restless sooner, so that THREAT names it first', () => {
    // By the command center's side Ada is watched, and the likelier by nothing but her temper when that is taken away.
    const chance = (g: Genes): number => { const { site } = landing(pairOn('velociraptor', {}, g)); const s = stirsOf(site).find((p) => penById(site, p.pen)!.name === 'Bea')!; return s.rise + (s.why === 'hungry' ? 0 : UNREST.calms) }
    expect(chance({ temper: ['fierce', 'fierce'] }) / chance({})).toBeCloseTo(statsOf('velociraptor', { temper: ['fierce', 'fierce'] }, true).out, 9)
    const both = pairOn('velociraptor', { temper: ['gentle', 'gentle'] }, { temper: ['fierce', 'fierce'] })
    expect(penById(landing(both).site, nextOut(both, 0)!.case.pens[0]!)!.name).toBe('Bea')
  })

  it('draws guests by what it was born with, and a marking not over a moat', () => {
    const guests = (isle: Isle) => readIsle(isle).areas[0]!.pens[0]!.guests
    const plain = pairOn('triceratops', {}, {}), spotted = pairOn('triceratops', { marking: ['spots', 'spots'] }, {})
    expect(guests(spotted) / guests(plain)).toBeCloseTo(statsOf('triceratops', { marking: ['spots', 'spots'] }, false).guests, 9)
    const moat = (i: Isle): Isle => done(i, { do: 'site', area: 'landing', action: { type: 'fence', id: landing(i).site.pens[0]!.id, fence: 'moat' } })
    expect(guests(moat(spotted))).toBeCloseTo(guests(moat(plain)), 9)
  })

  it('is shown in the hand before it is bought: the next of its kind for sale is the one that comes', () => {
    const isle = flat({ ...landIsle(3, { cashM: 0, crates: [] }), cashM: 900 }), next = forSale(isle, 'gallimimus')
    const bought = done(isle, { do: 'site', area: 'landing', action: { type: 'pen', species: 'gallimimus', corner: cellOf(12, 8), turn: 'south', fence: 'wire' } })
    expect(landing(bought).site.pens[0]!.genes).toEqual(next)
    expect(bought.bred.bought.gallimimus).toBe(1)
  })
})

describe('the animal he wants', () => {
  const want = { species: 'triceratops', name: 'Domino', genes: { marking: ['spots', 'spots'], size: ['small', 'small'] } } as const
  it('has its next step said: whom to put with whom, and first what', () => {
    const ready = nextStep(pairOn('triceratops', { marking: ['spots', 'spots'], size: ['small', null] }, { marking: ['spots', 'spots'], size: ['small', null] }), want)
    expect(ready).toMatchObject({ kind: 'pair', oneIn: 4, first: null })
    const far = nextStep(pairOn('triceratops', { marking: ['spots', 'spots'] }, { size: ['small', 'small'] }), want)
    // Neither gives it with the other: first two with a little of both, and those two together.
    expect(far).toMatchObject({ kind: 'pair', oneIn: 1, first: { marking: ['spots', null], size: ['small', null] }, then: { with: null, oneIn: 16 } })
    const none = nextStep(pairOn('triceratops', { size: ['small', null] }, {}), want)
    // What nobody has is said, and the rest of it is bred meanwhile.
    expect(none).toMatchObject({ kind: 'pair', besides: { trait: 'marking', copy: 'spots' } })
    expect(nextStep(pairOn('triceratops', want.genes, {}), want)).toMatchObject({ kind: 'here' })
  })
  // Played by hand (isle-of-breeds, day 6): a raptor with a frill, and the page said 'raise somebody else who shows it', not whom.
  it("says whose a thing is that his kind has not by nature, and how one comes to lend it", () => {
    const wants: Want = { species: 'velociraptor', name: 'Bandit', genes: { crown: ['frill', 'frill'] } }
    const raptors = pairOn('velociraptor', {}, {}), step = nextStep(raptors, wants)
    expect(step).toMatchObject({ kind: 'missing', what: { from: 'other', donor: { species: 'triceratops', have: [] } } })
    const with_ = { ...raptors, crates: [{ key: 9, species: 'triceratops' as const, name: 'Quill', genes: { crown: ['frill', null] } as Genes, who: 99 }] }
    expect(nextStep(with_, { ...wants })).toMatchObject({ what: { donor: { species: 'triceratops', have: [{ name: 'Quill', at: { kind: 'crate', key: 9 } }] } } })
  })
  // Played by hand, day 9: 'one egg in 32', which is a month of eggs, while two others were one in eight of coming nearer.
  it('never sends him after one egg in thirty while a nearer step is there', () => {
    const who: Record<string, Genes> = { Fig: { marking: ['spots', null], coat: [null, 'moss'] }, Egg: { size: ['small', null], marking: ['spots', null] }, Tumble: { size: ['small', null] }, Hazel: { marking: ['spots', null] }, Tansy: { crown: ['plates', null] } }
    const isle = landIsle(1, { cashM: 0, crates: Object.entries(who).map(([name, genes]) => ({ species: 'stegosaurus', name, genes })) })
    const s = nextStep(isle, { species: 'stegosaurus', name: 'Domino', genes: { size: ['small', 'small'], coat: [null, 'moss'], marking: ['spots', 'spots'], crown: ['plates', 'plates'] } })
    expect(s).toMatchObject({ kind: 'pair', first: expect.anything() })
    expect(s.kind === 'pair' && s.oneIn).toBeLessThanOrEqual(8)
  })

  // breeds-1 and breeds-3: the chance said was one in 16, and one in 60 after the parents had been made better.
  it('is never said to be further off for coming nearer, and where all of it at once is a long wait the egg that comes nearer is said', () => {
    const goal: Want = { species: 'gallimimus', name: 'Lavender', genes: { coat: ['slate', 'ash'], marking: ['stripes', 'stripes'], crown: ['crest', 'crest'] } }
    const herd = (...all: Genes[]): Isle => landIsle(1, { cashM: 0, crates: all.map((genes, i) => ({ species: 'gallimimus', name: `N${i}`, genes })) })
    const a: Genes = { coat: [null, 'ash'], marking: ['stripes', null] }, b: Genes = { coat: ['slate', null], crown: ['crest', null] }, better: Genes = { coat: ['slate', 'ash'], marking: ['stripes', null], crown: ['crest', null] }, best: Genes = { ...better, marking: ['stripes', 'stripes'] }
    const days = [herd(a, b), herd(a, b, better), herd(a, better, better), herd(better, best), herd(best, best)].map((i) => daysLeft(i, goal)!)
    expect(days).toEqual([...days].sort((x, y) => y - x))
    expect(days[0]! - days.at(-1)!).toBeGreaterThan(4)
    const s = nextStep(herd(better, better), goal)
    if (s.kind !== 'pair' || s.first || !s.nearer) throw new Error(JSON.stringify(s))
    expect(s.nearer.has).toBe(towards(goal, 'gallimimus', better)!.has + 1)
    expect(s.nearer.oneIn).toBeLessThan(s.oneIn / 3)
    // Played on 2026-12-23: "about 22 days", and "two months or more" once two were nearly it and both wanted for the violet a third one had.
    const tiger: Want = { species: 'gallimimus', name: 'Tiger', genes: { coat: [null, 'slate'], marking: ['stripes', 'stripes'], size: ['big', 'big'] } }, strong: Genes = { marking: ['stripes', 'stripes'], size: ['big', 'big'] }, violet: Genes = { coat: [null, 'slate'] }
    expect(daysLeft(herd(strong, strong, violet), tiger)!).toBeLessThan(22)
    expect(daysLeft(herd(strong, strong, violet), tiger)!).toBeLessThanOrEqual(daysLeft(herd(strong, violet), tiger)!)
    // What nobody here has and nobody can say how to get: no days are promised.
    expect(daysLeft(herd(a, b), { ...goal, genes: { crown: ['frill', 'frill'] } })).toBeNull()
  })
  // day-7, 2026-12-27 (D360): "about 22 days", then 24, then "two months or more", as he had kept the egg that the nurse called a step to Heather.
  it('takes no longer for one more that carries something of it, whoever is there', () => {
    const heather: Want = { species: 'triceratops', name: 'Heather', genes: { size: ['small', 'small'], coat: ['ash', 'slate'] } }
    const herd = (...all: Genes[]): Isle => landIsle(1, { cashM: 0, crates: all.map((genes, i) => ({ species: 'triceratops', name: `N${i}`, genes })) })
    const bramble: Genes = { marking: ['stripes', null] }, moss: Genes = { size: ['small', null], coat: [null, 'ochre'] }, egg: Genes = { size: [null, 'small'] }
    const was = daysLeft(herd(bramble, moss), heather)!
    expect(was).toBeLessThan(35)
    expect(daysLeft(herd(bramble, moss, egg), heather)!).toBeLessThanOrEqual(was + 2)
    expect(daysLeft(herd(bramble, moss, egg, bramble, { size: ['small', 'small'] }), heather)!).toBeLessThanOrEqual(was + 2)
    const rng = createRng(7), copy = (c: 'small' | 'ash' | 'slate', on: boolean): Genes => (!on ? {} : c === 'small' ? { size: ['small', rng.next() < 0.3 ? 'small' : null] } : { coat: [null, c] }), one = (): Genes => ({ ...copy('small', rng.next() < 0.6), ...copy(rng.next() < 0.5 ? 'ash' : 'slate', rng.next() < 0.5) })
    for (let i = 0; i < 40; i++) {
      const some = Array.from({ length: 2 + rng.int(3) }, one), more = one(), before = daysLeft(herd(...some), heather)!, after = daysLeft(herd(...some, more), heather)!
      // The middle one of a few ways it may go: a clutch or two either way is chance.
      expect(after, JSON.stringify([some, more])).toBeLessThanOrEqual(before + 2 * HATCHERY.seasonDays)
    }
  })

  // Played by hand: two gallimimus nobody had asked for filled lamps and yard, and the pair the plan named waited for days.
  it('has a lamp and places in the yard kept for its kind, whoever else lays', () => {
    let isle = pairOn('triceratops', { size: ['small', null] }, { marking: ['spots', null] })
    isle = { ...isle, crates: [1, 2].map((n) => ({ key: isle.nextCrate + n, species: 'gallimimus' as const, name: `Fast${n}` })) }
    for (const c of isle.crates) isle = outBeside(isle, c.key, true)
    expect(readIsle(isle).areas[0]!.brood!.pairs.map((p) => p.lays)).toEqual([true, true])
    /** The most of the other kind on the lamps, and in the yard, at any step of a fortnight in which the player sells whoever is grown. */
    const others = (i: Isle): readonly [number, number] => {
      let lamps = 0, yard = 0
      for (let n = 0; n < 14 * DAY; n++) {
        i = steps(i, 1)
        for (const y of landing(i).brood!.young) if (y.species === 'triceratops' && y.days >= HATCHERY.growDays) i = done(i, { do: 'young', area: 'landing', key: y.key, to: 'sell' })
        lamps = Math.max(lamps, clutches(i).filter((c) => c.species === 'gallimimus').length)
        yard = Math.max(yard, landing(i).brood!.young.filter((y) => y.species === 'gallimimus').length)
      }
      return [lamps, yard]
    }
    expect(Math.max(...others(settled(isle)))).toBeGreaterThan(1)
    expect(others(done(settled(isle), { do: 'want', want: { species: 'triceratops', name: 'Pip', genes: { size: ['small', 'small'], marking: ['spots', 'spots'] } } }))).toEqual([1, 1])
  })

  it('is marked on whatever has some of it, and is let go when it hatches', () => {
    expect(towards(want, 'triceratops', { marking: ['spots', null] })).toEqual({ has: 1, of: 4, it: false })
    expect(towards(want, 'gallimimus', { marking: ['spots', null] })).toBeNull()
    const seen: string[] = []
    let isle = done(settled(pairOn('triceratops', want.genes, want.genes)), { do: 'want', want })
    isle = steps(isle, (2 + EGGS.waits) * DAY + 2, seen)
    expect(seen).toContain('got')
    expect(isle.bred.want).toBeNull()
    expect(isle.bred.got[0]!.want.name).toBe('Domino')
  })
})

describe('the board', () => {
  it('fills by a letter a morning to three, one of them always for something somebody here shows', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      let isle = settled(pairOn('triceratops', { marking: ['spots', null], temper: ['gentle', null] }, { size: ['big', null] }, seed))
      for (let i = 0; i < 6; i++) isle = ordersCome(isle)
      expect(isle.bred.orders.length).toBe(BOARD.open)
      expect(new Set(isle.bred.orders.map((o) => o.id)).size).toBe(BOARD.open)
      expect(isle.bred.orders.some((o) => mayGo(isle, o).length > 0), `seed ${seed}`).toBe(true)
    }
    // Nobody writes before there is anything to see.
    expect(ordersCome(pairOn('triceratops', {}, {})).bred.orders).toEqual([])
  })

  // From 2026-12-27 to 28 neither of the two was ever written on an island of squares: they asked for the area `stables`, and his is `stables1@3,1`.
  it('has whoever wants one for the saddle write once there is a zone of stables, whichever it is', () => {
    const wrote = (at: Isle): Set<string> => {
      const ids = new Set<string>()
      // One that somebody here fills stays up, so that whoever writes next may ask for more; the last is sent off again.
      for (let i = 0, isle = at; i < 60; i++) { isle = ordersCome(isle); for (const o of isle.bred.orders) ids.add(o.id); isle = { ...isle, bred: { ...isle.bred, orders: isle.bred.orders.slice(0, 1) } } }
      return ids
    }
    const bare = settled(pairOn('triceratops', { temper: ['gentle', null] }, { size: ['big', null] })), his = done({ ...bare, cashM: 900 }, { do: 'zone', use: 'stables', squares: [squareAt(6, 1), squareAt(7, 1), squareAt(8, 1)] })
    expect(kindOf(his.areas.at(-1)!.id)).toBe('stables')
    expect([wrote(bare).has('saddle'), wrote(his).has('saddle')]).toEqual([false, true])
  })

  // breeds-2, steps 357 and 678: the harbour police's letter came twice, word for word, in two days.
  it('has nobody write the same again soon after', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      let isle = settled(pairOn('triceratops', { marking: ['spots', null], temper: ['gentle', null], size: ['small', null], voice: ['deep', null] }, { size: ['big', null], build: ['stout', null], brood: ['red', null], crown: ['frill', null], coat: [null, 'moss'] }, seed))
      const wrote: string[] = []
      for (let i = 0; i < 12; i++) {
        isle = ordersCome(isle)
        const o = isle.bred.orders.at(-1)!
        wrote.push(o.id)
        // Filled at once, so that there is room for another.
        isle = { ...isle, bred: { ...isle.bred, orders: isle.bred.orders.slice(0, -1) } }
      }
      wrote.forEach((id, i) => expect(wrote.slice(Math.max(0, i - 4), i), `seed ${seed}, letter ${i}`).not.toContain(id))
    }
  })

  it('pays by how fully the animal is what was asked, never for paint, and the animal is gone', () => {
    const order = { key: 1, id: 'jungle', whom: 'grazer', wants: [['marking', 'spots'], ['size', 'big']] } as const
    const isle = { ...pairOn('triceratops', { marking: ['spots', 'spots'], size: ['big', 'big'] }, { marking: ['spots', null], size: ['big', null] }) }
    const with_ = { ...isle, bred: { ...isle.bred, orders: [order] } }
    const [ada, bea] = mayGo(with_, order)
    expect([ada!.share, bea!.share]).toEqual([1, 0.5])
    expect(sentM(order, ada!.who, 1) - sentM(order, bea!.who, 0.5)).toBeCloseTo(orderPaysM(order) / 2, 9)
    const after = done(with_, { do: 'send', order: 1, from: ada!.who.at })
    expect(landing(after).site.pens.map((p) => p.name)).toEqual(['Bea'])
    expect(after.bred).toMatchObject({ orders: [], filled: 1 })
    const plain = { ...pairOn('triceratops', {}, {}), bred: { ...isle.bred, orders: [{ key: 1, id: 'rust', whom: 'any' as const, wants: [['coat', 'rust']] as const }] } }
    const painted = done(plain, { do: 'site', area: 'landing', action: { type: 'paint', id: landing(plain).site.pens[0]!.id, coat: 'rust' } })
    expect(mayGo(painted, painted.bred.orders[0]!)).toEqual([])
  })
})

describe('colours and kin', () => {
  it('takes paint off again: one with colours of its own has those, one without has none (D289: yellow could never come off)', () => {
    const born = pairOn('triceratops', { coat: ['slate', 'rust'] }, {}), [ada, bea] = landing(born).site.pens, own = ada!.coat, coatIn = (i: Isle, id: number) => landing(i).site.pens.find((p) => p.id === id)!.coat
    const paint = (i: Isle, id: number, coat: string): Isle => done(i, { do: 'site', area: 'landing', action: { type: 'paint', id, coat } })
    const yellow = paint(paint(born, ada!.id, 'gold'), bea!.id, 'gold')
    expect([coatIn(yellow, ada!.id), coatIn(yellow, bea!.id)]).toEqual(['gold', 'gold'])
    const again = paint(paint(yellow, ada!.id, ''), bea!.id, '')
    expect(coatIn(again, ada!.id)).toBe(bornCoat(ada!.genes))
    expect(coatIn(again, bea!.id)).toBe(bornCoat(bea!.genes))
    expect(own === undefined || own === coatIn(again, ada!.id)).toBe(true)
    expect(areaAct(again, { do: 'site', area: 'landing', action: { type: 'paint', id: ada!.id, coat: '' } }).ok).toBe(false)
  })
  it('knows a brother and a mother from a mate (D290: "Truffle and Elder are a pair", both of Sprout and Gravel)', () => {
    const kin = (who: number, of: readonly [number, number] | null) => ({ who, name: String(who), species: 'velociraptor' as const, genes: {} as Genes, of, born: 0 }), bred = { kin: [kin(1, null), kin(2, null), kin(3, [1, 2]), kin(4, [1, 2]), kin(5, [1, 9]), kin(6, null)] } as unknown as Isle['bred']
    expect([[3, 4], [3, 5], [1, 3], [4, 2]].map(([a, b]) => isFamily(bred, a, b))).toEqual([true, true, true, true])
    expect([[1, 2], [3, 6], [3, 3], [undefined, 3]].map(([a, b]) => isFamily(bred, a, b))).toEqual([false, false, false, false])
  })
})

describe('the laboratory', () => {
  /** A pair that gives spots all over, its first young one grown, and the hatchery ours. */
  const raised = (): Isle => {
    const isle = settled(pairOn('triceratops', { marking: ['spots', 'spots'] }, { marking: ['spots', 'spots'] }))
    return withLab(until(isle, (i) => i.bred.jars.length > 0))
  }
  it('has a sample of whatever was raised here and shows it fully, once', () => {
    const isle = raised()
    expect(isle.bred.jars).toMatchObject([{ trait: 'marking', copy: 'spots' }])
    expect(until(isle, (i) => i.bred.kin.filter((k) => k.of).length > 2).bred.jars.filter((j) => j.copy === 'spots').length).toBe(1)
  })

  it('writes one copy into an egg for money and a day, and never breaks one', () => {
    let isle = until(raised(), (i) => clutches(i).some((c) => c.days === 0 && !c.settled))
    isle = { ...isle, bred: { ...isle.bred, jars: [{ trait: 'crown', copy: 'plates', of: null }, { trait: 'crown', copy: 'frill', of: null }] } }
    const c = clutches(isle).find((x) => x.days === 0 && !x.settled)!
    const own = tryAct(isle, { do: 'write', area: 'landing', clutch: c.key, egg: 0, what: ['crown', 'frill'] }), other = tryAct(isle, { do: 'write', area: 'landing', clutch: c.key, egg: 0, what: ['crown', 'plates'] })
    expect([own.ok && own.priceM, other.ok && other.priceM]).toEqual([LAB.writeM, LAB.borrowM])
    if (!other.ok) return
    const now = clutches(other.isle).find((x) => x.key === c.key)!
    expect(now.needs).toBe(c.needs + LAB.writeDays)
    expect(shown(now.eggs[0]!.genes, 'crown').map((s) => s.copy)).toContain('plates')
    // The nurse never sends away what was paid for.
    const room: Isle = { ...other.isle, areas: other.isle.areas.map((a) => (a.brood ? { ...a, brood: { ...a.brood, young: [] } } : a)) }
    const born = until(room, (i) => !clutches(i).some((x) => x.key === c.key)).bred.kin.at(-1)!
    expect(shown(born.genes, 'crown').map((s) => s.copy)).toContain('plates')
    const none = areaAct(isle, { do: 'write', area: 'landing', clutch: c.key, egg: 0, what: ['glow', 'pale'] })
    expect(!none.ok && none.refusal.code).toBe('no-jar')
    const far = areaAct({ ...isle, areas: isle.areas.slice(0, 1) }, { do: 'write', area: 'landing', clutch: c.key, egg: 0, what: ['crown', 'frill'] })
    expect(!far.ok && far.refusal.code).toBe('no-lab')
  })

  it('now and then writes one more thing than was ordered, and it is there to be seen', () => {
    let more = 0, all = 0
    for (let seed = 1; seed <= 60; seed++) {
      let isle = settled(pairOn('gallimimus', {}, {}, seed))
      isle = until({ ...withLab(isle), bred: { ...isle.bred, jars: [{ trait: 'glow', copy: 'pale', of: null }] } }, (i) => clutches(i).length > 0)
      const c = clutches(isle)[0]!, e = clutches(done(isle, { do: 'write', area: 'landing', clutch: c.key, egg: 0, what: ['glow', 'pale'] }))[0]!.eggs[0]!
      all++
      if (!e.extra) continue
      more++
      expect(shown(e.genes, e.extra).length).toBeGreaterThan(0)
    }
    expect(more / all).toBeGreaterThan(LAB.extra / 3)
    expect(more / all).toBeLessThan(LAB.extra * 2)
  })

  it('nudges a pair: every egg of the next clutch takes the copy from each parent that has it', () => {
    let isle = settled(pairOn('triceratops', { marking: ['spots', null] }, { marking: ['spots', null] }))
    isle = withLab(isle)
    const [a, b] = landing(isle).site.pens.map((p) => p.id) as [number, number]
    isle = until(done(isle, { do: 'nudge', area: 'landing', a, b, what: ['marking', 'spots'] }), (i) => clutches(i).length > 0)
    expect(clutches(isle)[0]!.eggs.every((e) => shown(e.genes, 'marking')[0]!.n === 2)).toBe(true)
    // Once: the clutch after falls as it falls.
    expect(landing(isle).brood!.courting[0]!.nudge).toBeUndefined()
  })

  it('makes a twin, dear and slow', () => {
    const genes: Genes = { size: ['big', null], coat: ['rust', 'moss'] }
    let isle = settled(pairOn('triceratops', genes, {}))
    isle = withLab(isle)
    isle = done(isle, { do: 'twin', area: 'landing', pen: landing(isle).site.pens[0]!.id })
    const seen = steps(isle, LAB.twinDays * DAY - 1)
    expect(seen.bred.kin.some((k) => k.of?.[0] === 1 && k.of[1] === 1)).toBe(false)
    expect(steps(isle, LAB.twinDays * DAY + DAY).bred.kin.find((k) => k.of?.[0] === 1 && k.of[1] === 1)!.genes).toEqual(genes)
  })
})

describe('a breed', () => {
  it('may be named once enough of a kind share enough, and whoever shows it is one', () => {
    const genes: Genes = { size: ['big', null], marking: ['spots', null], temper: ['gentle', null] }
    let isle = settled(pairOn('triceratops', genes, genes))
    expect(breedToName(isle, HATCHERY.growDays)).toBeNull()
    isle = outBeside({ ...isle, crates: [{ key: 9, species: 'triceratops', name: 'Cas', genes: { ...genes, build: ['lean', null] }, who: 99 }] }, 9)
    const b = breedToName(isle, HATCHERY.growDays)!
    expect([b.who.length, b.shows.length]).toEqual([BREED.animals, BREED.traits])
    isle = done(isle, { do: 'breed', species: b.species, shows: b.shows, name: 'Titan' })
    expect(isle.bred.breeds[0]!.name).toBe('Titan')
    expect(breedToName(isle, HATCHERY.growDays)).toBeNull()
  })
  // R311: before it, whoever bred toward a goal ended the hour with fewer guests than one who never bred.
  it('is something people come for: named, the second of it draws as the first', () => {
    const genes: Genes = { size: ['big', null], marking: ['spots', null], temper: ['gentle', null] }
    const isle = settled(pairOn('triceratops', genes, genes)), guests = (i: Isle): number[] => readIsle(i).areas[0]!.pens.map((p) => p.guests)
    const [first, second] = guests(isle), named = done(isle, { do: 'breed', species: 'triceratops', shows: [['size', 'big'], ['marking', 'spots'], ['temper', 'gentle']], name: 'Titan' })
    // The two lay, and draw what two that lay do (R373).
    expect(second).toBeLessThan(first! * (HATCHERY.couple + 0.1))
    expect(guests(named)[0]).toBeCloseTo(first!)
    expect(guests(named)[1]! / second!).toBeCloseTo(1 / HATCHERY.couple)
  })
})

describe('a save', () => {
  it('holds eggs, orders, jars and what he wants, and plays on the same', () => {
    let isle = done(pairOn('triceratops', { marking: ['spots', null] }, { size: ['small', null] }), { do: 'want', want: { species: 'triceratops', name: 'Domino', genes: { marking: ['spots', 'spots'] } } })
    isle = ordersCome(steps(isle, 4 * DAY))
    const text = (i: Isle): string => encodeIsle({ run: startIsle(i) }, 0), back = openIsle(text(isle))!.run.isle
    expect(back).toEqual(isle)
    expect(text(steps(back, 2 * DAY))).toBe(text(steps(isle, 2 * DAY)))
    expect(ownedOf(isle, HATCHERY.growDays).every((o) => o.who !== undefined)).toBe(true)
  })
})

describe('a herd', () => {
  it('takes after the two of the island let loose in it, and draws more for it', () => {
    let isle = PLAIN.isle
    isle = done(isle, { do: 'range', area: PLAIN.id, range: null, from: cellOf(8, 6), to: cellOf(17, 13) })
    const range = (i: Isle) => areaOf(i, PLAIN.id)!.ranges[0]!
    isle = done(isle, { do: 'lot', area: PLAIN.id, range: range(isle).id, kind: 'gallimimus' })
    const wanted = (i: Isle) => readIsle(i).areas.find((a) => a.area.id === PLAIN.id)!.ranges[0]!.wanted
    const crate = (key: number, genes: Genes) => ({ key, species: 'gallimimus' as const, name: `N${key}`, genes, who: 90 + key })
    const two = { ...isle, crates: [crate(1, { coat: ['rust', 'rust'], marking: ['stripes', 'stripes'] }), crate(2, { coat: ['moss', 'moss'] })] }
    const one = done(two, { do: 'found', area: PLAIN.id, range: range(isle).id, crate: 1 }), both = done(one, { do: 'found', area: PLAIN.id, range: range(isle).id, crate: 2 })
    expect(herdLook(range(both).founders)).toEqual({ coat: ['rust', 'moss'], marking: ['stripes', null] })
    expect(range(both).prey!.n).toBe(range(isle).prey!.n + 2)
    expect(both.crates).toEqual([])
    expect(wanted(both)).toBeGreaterThan(wanted(isle) * 1.2)
    // One of another kind is somebody among them, and none of them takes after it (R425).
    const other = done({ ...both, crates: [{ ...crate(3, {}), species: 'triceratops' }] }, { do: 'found', area: PLAIN.id, range: range(isle).id, crate: 3 })
    expect(range(other).prey).toEqual(range(both).prey)
    expect(range(other).founders).toEqual(range(both).founders)
  })

  it('is to be had of a kind no dealer sells by the herd, once one of the island leads it', () => {
    let isle = PLAIN.isle
    isle = done(isle, { do: 'range', area: PLAIN.id, range: null, from: cellOf(8, 6), to: cellOf(17, 13) })
    const range = (i: Isle) => areaOf(i, PLAIN.id)!.ranges[0]!, lot = (i: Isle) => areaAct(i, { do: 'lot', area: PLAIN.id, range: range(i).id, kind: 'diplodocus' })
    expect(lot(isle).ok).toBe(false)
    const led = done({ ...isle, crates: [{ key: 1, species: 'diplodocus', name: 'Hazel', genes: { marking: ['back', 'back'] } }] }, { do: 'found', area: PLAIN.id, range: range(isle).id, crate: 1 })
    const more = lot(led)
    expect(more.ok && range(more.isle).prey!.n).toBeGreaterThan(1)
    expect(more.ok && range(more.isle).founders).toEqual([{ marking: ['back', 'back'] }])
  })
})

describe('a grown one and the dealer', () => {
  it('takes the pen and the mate of another of its kind, who goes into a crate that may be sold', () => {
    const isle = settled(pairOn('triceratops', { marking: ['spots', null] }, { marking: ['spots', null] }))
    const grown = until(isle, (i) => landing(i).brood!.young.some((y) => y.days >= HATCHERY.growDays)), y = landing(grown).brood!.young.find((x) => x.days >= HATCHERY.growDays)!
    const [ada, bea] = landing(grown).site.pens, from = { kind: 'young', area: 'landing', key: y.key, grown: true } as const
    const now = done(grown, { do: 'swap', area: 'landing', pen: bea!.id, from })
    expect(landing(now).site.pens.map((p) => p.name)).toEqual(['Ada', y.name])
    expect(landing(now).site.pens[1]).toMatchObject({ id: bea!.id, genes: y.genes, who: y.who })
    expect(readIsle(now).areas[0]!.brood!.parents.find((p) => p.pen === ada!.id)!.mate).toBe(bea!.id)
    expect(now.crates.map((c) => c.name)).toEqual(['Bea'])
    expect(landing(now).brood!.young.some((x) => x.key === y.key)).toBe(false)
    const sold = areaAct(now, { do: 'sellCrate', crate: now.crates[0]!.key })
    expect(sold.ok && sold.priceM).toBeLessThan(0)
    // One small all over wants a smaller pen than hers.
    const small = areaAct({ ...grown, crates: [{ key: 77, species: 'triceratops', name: 'Cas', genes: { size: ['small', 'small'] } }] }, { do: 'swap', area: 'landing', pen: bea!.id, from: { kind: 'crate', key: 77 } })
    expect(!small.ok && small.refusal.code).toBe('other-size')
  })

  it('finds for a fee what a kind has by nature, for sale the day after, until it is bought', () => {
    let isle = flat({ ...landIsle(3, { cashM: 0, crates: [] }), cashM: 900 })
    const other = areaAct(isle, { do: 'ask', species: 'gallimimus', what: ['crown', 'frill'] })
    expect(!other.ok && other.refusal.code).toBe('not-for-sale')
    isle = done(isle, { do: 'ask', species: 'gallimimus', what: ['marking', 'back'] })
    expect(nextStep(isle, { species: 'gallimimus', name: 'Dusk', genes: { marking: ['back', 'back'] } })).toMatchObject({ kind: 'missing', what: { from: 'sent' } })
    isle = { ...isle, day: isle.day + 1 }
    expect(shown(forSale(isle, 'gallimimus'), 'marking')[0]!.copy).toBe('back')
    isle = done({ ...isle, day: isle.day + 5 }, { do: 'site', area: 'landing', action: { type: 'pen', species: 'gallimimus', corner: cellOf(12, 8), turn: 'south', fence: 'wire' } })
    expect(shown(landing(isle).site.pens[0]!.genes, 'marking')[0]!.copy).toBe('back')
    expect(isle.bred.asked).toBeNull()
  })
})
