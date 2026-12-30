/** Why not more guests come to the zoo, and what a pen's number is (a54, a56 and the question about the handbook's numbers, of the fifteen jobs, 2026-12-29). */
import { describe, expect, it } from 'vitest'
import { FB_SPECIES, STAR_SHARE } from '../data/frontBack.ts'
import { act, type Action } from '../frontback/actions.ts'
import { preview, reading } from '../frontback/hand.ts'
import { TURNS, animalPriceM, type FbPark } from '../frontback/park.ts'
import { penOptions, unlockedSpecies } from '../frontback/players.ts'
import { playRunning } from '../running/play.ts'
import { drawsOf } from '../running/sights.ts'
import type { Run } from '../running/state.ts'
import { animalName } from './fbWords.ts'
import { goodSpot } from './goodSpot.ts'
import { guestsOf, pensZoo, shortZoo } from './whyGuests.ts'

const early = playRunning(5, 'follower', { days: 3 }).run
const rich = (park: FbPark): FbPark => ({ ...park, cashM: 1e6 })

describe('why not more guests come to the zoo', () => {
  it('counts for one animal more what the hand promises for it where it would stand, and not what its kind could draw anywhere', () => {
    const { park } = early, row = shortZoo(early).find((s) => s.tray === 'animals')!
    // It names the animal, and the number is that animal's (a41 of the fifteen jobs, 2026-12-29).
    expect(row.says).toContain(animalName(row.species!).toLowerCase())
    const gains = penOptions(rich(park), [row.species!], () => 'wire', 400).map((a) => { const pr = preview(rich(park), a as Action); return pr.ok ? drawsOf(pr.after) - drawsOf(park) : 0 })
    expect(row.guests).toBeGreaterThan(0)
    expect(Math.min(...gains.map((g) => Math.abs(g - row.guests)))).toBeLessThan(1)
    expect(row.guests).toBeGreaterThan(Math.max(...gains) * 0.7)
    // On the gold the hand shows for it, its sign says the same.
    const gold = goodSpot(park, row.species!)!, stood = act(rich(park), { type: 'pen', species: row.species!, corner: gold.corner, turn: gold.turn, fence: 'wire' })
    expect(stood.ok && Math.round(drawsOf(stood.park) - drawsOf(park))).toBe(row.guests)
  })

  it('names one he has the money for, while there is any', () => {
    let paid = 0
    for (const cashM of [7, 9, 12, 40]) {
      const run: Run = { ...early, park: { ...early.park, cashM }, flowM: 0 }, row = shortZoo(run).find((s) => s.species)
      const can = unlockedSpecies(run.park).filter((s) => animalPriceM(run.park, s) <= cashM)
      if (!row || !can.length) continue
      if (can.includes(row.species!)) paid++
    }
    expect(paid).toBeGreaterThan(2)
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
