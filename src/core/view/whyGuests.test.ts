/** Why not more guests come to the zoo, and what a pen's number is (a54, a56 and the question about the handbook's numbers, of the fifteen jobs, 2026-12-29). */
import { describe, expect, it } from 'vitest'
import type { SpeciesId } from '../../contract/park.ts'
import { FB_SPECIES, STAR_SHARE } from '../data/frontBack.ts'
import { act, type Action } from '../frontback/actions.ts'
import { preview, reading } from '../frontback/hand.ts'
import { TURNS, W, sideOf, type FbPark } from '../frontback/park.ts'
import { penOptions } from '../frontback/players.ts'
import { playRunning } from '../running/play.ts'
import { ofMonth } from '../running/clock.ts'
import { dueM, settled } from '../running/rounds.ts'
import { drawsOf } from '../running/sights.ts'
import { cashOf, type Run } from '../running/state.ts'
import { firstWith } from '../testing/isleWith.ts'
import { bestTurn } from './bestTurn.ts'
import { FB_IDLE, fbFrame, heldCorner, heldThere, screenAdvice } from './fbView.ts'
import { animalName } from './fbWords.ts'
import type { Prefers } from '../frontback/serves.ts'
import { goodSpot } from './goodSpot.ts'
import { purseOf, soonM } from './noWords.ts'
import { guestsOf, largest, nextAnimal, pensZoo, shortZoo } from './whyGuests.ts'
import { WHY_FEW } from './whyWords.ts'

const early = playRunning(5, 'follower', { days: 3 }).run
const rich = (park: FbPark): FbPark => ({ ...park, cashM: 1e6 })
/** What the hand's sign says of an animal on its best place, with the ways it lays there; 0 where he cannot pay for it. */
function inHand(park: FbPark, species: SpeciesId, prefers: Prefers): number {
  const at = goodSpot(park, species), held = { kind: 'part', part: { type: 'pen', species, fence: 'wire' }, prefers } as const
  if (!at) return 0
  // The pointer on the middle of it, and the hand turns it by itself.
  const cell = at.corner + (sideOf(species) >> 1) * (W + 1), turn = bestTurn(park, held, cell, at.turn, (was, is) => drawsOf(is) - drawsOf(was)), corner = heldCorner(rich(park), held, cell, turn), there = heldThere(park, held, corner, turn).preview, pr = !there.ok && there.refusal.code === 'cash' && park.cashM < 20 ? heldThere(rich(park), held, corner, turn).preview : there
  return pr.ok ? Math.round(drawsOf(pr.after) - drawsOf(park)) : 0
}

describe('why not more guests come to the zoo', () => {
  it('counts for one animal more what the hand promises for it where it would stand, and not what its kind could draw anywhere', () => {
    const { park } = early, row = shortZoo(early).find((s) => s.tray === 'animals')!
    // It names the animal, and the number is that animal's (a41 of the fifteen jobs, 2026-12-29).
    expect(row.says).toContain(animalName(row.species!).toLowerCase())
    const gains = penOptions(rich(park), [row.species!], () => 'wire', 400).map((a) => { const pr = preview(rich(park), a as Action); return pr.ok ? drawsOf(pr.after) - drawsOf(park) : 0 })
    expect(row.guests).toBeGreaterThan(0)
    expect(Math.min(...gains.map((g) => Math.abs(g - row.guests)))).toBeLessThan(1)
    expect(row.guests).toBeGreaterThan(Math.max(...gains) * 0.7)
    // On its best place the hand's sign says the same, and as many come of the click, whichever way he had last: "No diplodocus yet +113" was the bare pen's, and in the hand it said +196 (player a, 2026-12-30).
    for (const run of [early, playRunning(2, 'careful', { days: 6 }).run]) for (const prefers of ['plain', 'first', 'back'] as const) { const row = shortZoo(run, prefers).find((s) => s.species); if (row) expect(row.guests, `${row.species}, ${prefers}`).toBe(inHand({ ...run.park, cashM: cashOf(run) }, row.species!, prefers)) }
  })

  it('names one he can pay for within a month, while there is any', () => {
    let paid = 0
    for (const cashM of [7, 9, 12, 40]) {
      const run: Run = { ...early, park: { ...early.park, cashM }, flowM: 0 }, next = nextAnimal(run)
      if (next && next.priceM <= soonM(purseOf(run), dueM(run))) paid++
    }
    expect(paid).toBeGreaterThan(2)
  })

  // Player a, 2026-12-30: a triceratops and a gallimimus, $8.4M, the goal met and its $28M half a month off, a party that would see a third kind, and the window said "One more gallimimus +46".
  it('names a new kind, and the best there is within the month, when a party would come to see more kinds', () => {
    const run = firstWith(2, (n) => {
      let at: Run | null = null
      playRunning(n, 'careful', { days: 3, onTick: (r) => { if (!at && r.further?.want.kind === 'kinds' && r.park.pens.some((p) => p.species === 'gallimimus') && cashOf(r) < 12) at = structuredClone(r) } })
      return at as Run | null
    }), { park } = run, row = shortZoo(run).find((s) => s.species)!
    expect(row.key).toBe('kinds')
    expect(park.pens.map((p) => p.species)).not.toContain(row.species)
    // Bought with the money that is on its way, no other brings more.
    const soon: FbPark = { ...park, cashM: cashOf(run) + dueM(run) }
    const gain = (species: SpeciesId): number => inHand(soon, species, 'plain')
    expect(gain(row.species!)).toBe(row.guests)
    expect(Math.max(...(Object.keys(FB_SPECIES) as SpeciesId[]).map(gain))).toBe(row.guests)
  })

  it('and the line of the bar names the same animal', () => {
    // Of its own accord the advisor names one he has fewest of, for the money of today.
    const { run, was } = firstWith(2, (n) => {
      let at: { readonly run: Run; readonly was: SpeciesId } | null = null
      playRunning(n, 'careful', { days: 6, onTick: (r) => {
        if (at || ofMonth(r.tick) % 270 || r.stage !== 'rounds' || !r.park.pens.length) return
        const { need } = screenAdvice(settled(r)), next = nextAnimal(r)
        if (next && need.kind === 'animal' && !need.scene && need.species !== next.species) at = { run: structuredClone(r), was: need.species }
      } })
      return at as { readonly run: Run; readonly was: SpeciesId } | null
    }), row = shortZoo(run).find((s) => s.species)!, { line } = fbFrame(settled(run), { ...FB_IDLE, next: () => nextAnimal(run)?.species })
    expect(line).toContain(animalName(row.species!).toLowerCase())
    expect(line).not.toContain(animalName(was).toLowerCase())
  })

  it('counts for a hungry animal what a keeper yard that feeds it brings', () => {
    let fed = 0
    for (let seed = 1; seed < 9 && fed < 2; seed++) {
      const { run } = playRunning(seed, 'careless', { days: 4 }), park = rich(run.park), hungry = reading(park).pens.filter((p) => p.lack === 'bowl' && !p.broken)
      if (park.round < 1 || hungry.length !== 1) continue
      const says = shortZoo(run).find((s) => s.key === 'hungry')
      for (let corner = 0; corner < 600 && says; corner++) {
        const out = TURNS.map((turn) => act(park, { type: 'building', kind: 'yard', corner, turn })).find((o) => o.ok && reading(o.park).pens.find((p) => p.pen.id === hungry[0]!.pen.id)!.kept)
        if (!out?.ok) continue
        const now = reading(out.park).pens.find((p) => p.pen.id === hungry[0]!.pen.id)!
        // Where the yard's own lane spoils no view.
        if (now.lack === 'eye' && !hungry[0]!.spoiledBy.length) continue
        expect(says.guests).toBeCloseTo(now.guests - hungry[0]!.guests, -1)
        fed++
        break
      }
    }
    expect(fed).toBeGreaterThan(0)
  }, 120_000)

  it('has nothing to say of an empty zoo but that it wants animals, and every row leads somewhere or is about all of it', () => {
    const none = shortZoo(playRunning(5, 'follower', { days: 0 }).run)
    expect(none.map((s) => s.key)).toEqual(['kinds'])
    for (const s of shortZoo(early)) expect(s.to !== undefined || s.tray !== undefined || s.key === 'leaving', s.key).toBe(true)
  })
})

describe('a pen’s number', () => {
  it('is the handbook’s: what its kind draws at three stars, by the share of the stars it has', () => {
    let first = 0
    for (const p of reading(early.park).pens) {
      if (p.nth !== 1 || p.stars === 0 || p.scenes.length || p.walk.worth.length || p.close.length) continue
      expect(guestsOf(early, p.pen.id)).toBeLessThanOrEqual(FB_SPECIES[p.pen.species].crowd * STAR_SHARE[p.stars] + 1)
      if (early.draw.get(p.pen.id)?.word === 1) { first++; expect(guestsOf(early, p.pen.id)).toBe(Math.round(FB_SPECIES[p.pen.species].crowd * STAR_SHARE[p.stars])) }
    }
    expect(pensZoo(early).map((p) => p.guests).every((n) => n >= 0)).toBe(true)
    expect(first + reading(early.park).pens.length).toBeGreaterThan(0)
  })
})

// "No diplodocus yet +197" put $20M into the hand of one who had $7.4M, and the walk round a pen, $2.2M and +23, was not in the list (a newcomer of 2026-12-31).
it('has first what he can pay for, with its price, and at least one of those where there is any', () => {
  const rows = largest([{ why: 'kinds', who: 'diplodocus', guests: 197, priceM: 20, species: 'diplodocus' }, { why: 'far', who: 'Rosie', guests: 60, to: '4' }, { why: 'hungry', who: 'Otto', guests: 50, to: '2', priceM: 12 }, { why: 'round', who: 'Bruno', guests: 23, to: '1', priceM: 2.2 }], WHY_FEW, 7.4)
  expect(rows.map((r) => [r.key, r.priceM, r.dear === true])).toEqual([['round', 2.2, false], ['far', undefined, false], ['kinds', 20, true], ['hungry', 12, true]])
  // Of several it is the price of the worst, which a press goes to: the least there is to pay.
  expect(largest([{ why: 'hungry', who: 'Otto', guests: 50, to: '2', priceM: 1.6 }, { why: 'hungry', who: 'Nell', guests: 20, to: '3', priceM: 6 }], WHY_FEW, 10)[0]).toMatchObject({ guests: 70, priceM: 1.6, from: true, to: ['2', '3'] })
})
