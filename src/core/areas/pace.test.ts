/** day-1, 2026-12-23: "On the island, new things came so fast that I hardly watched my animals." */
import { describe, expect, it } from 'vitest'
import { ISLE_MONTH, LETTERS, PACE } from '../data/areas.ts'
import { months } from '../running/clock.ts'
import { landIsle } from './acts.ts'
import { asksNow } from './ask.ts'
import { letterComes, lettersMet, letterDue } from './day.ts'
import { firstHatched, mayBring, thingsReady, type Brought } from './pace.ts'
import { playIsle } from './play.ts'
import { letterNow, type Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

describe('new things on the island come one at a time', () => {
  it('waits a while after he has been to look at the last, and longer where he has not', () => {
    const last = (looked: boolean): Brought => ({ thing: 'drawing', at: 1000, looked })
    expect(mayBring(null, 0)).toBe(true)
    expect(mayBring(last(true), 1000 + months(PACE.looked) - 1)).toBe(false)
    expect(mayBring(last(true), 1000 + months(PACE.looked))).toBe(true)
    expect(mayBring(last(false), 1000 + months(PACE.looked))).toBe(false)
    expect(mayBring(last(false), 1000 + months(PACE.stood))).toBe(true)
  })

  it('brings no second letter as one is met, however many guests there are, and the next a while after', () => {
    const full: Isle = { ...landIsle(3, { cashM: 0, crates: [] }), guests: LETTERS[1]!.ask + 5 }, met = 300, comes = met + months(ISLE_MONTH.post)
    const first = lettersMet(full, met)
    expect(first.happened).toHaveLength(1)
    expect(letterNow(first.isle)).toBeNull()
    // It is neither met nor missed again.
    expect(lettersMet(first.isle, met + 1).happened).toEqual([])
    expect(letterDue(first.isle, met + 1).happened).toEqual([])
    expect(letterNow(letterComes(first.isle, comes - 1))).toBeNull()
    const next = letterComes(first.isle, comes)
    expect(letterNow(next)!.id).toBe(LETTERS[1]!.id)
    // It asks for more than are here now, so it is not met in the same breath.
    expect(lettersMet(next, comes).happened).toEqual([])
    expect(lettersMet({ ...next, guests: letterNow(next)!.ask }, comes + 1).happened).toMatchObject([{ id: LETTERS[1]!.id, how: 'met' }])
  })

  // day-3, 2026-12-25: 40, 100, 140 and 165 guests, each asked for on a morning that had them: "they do not move me at all".
  it('asks for more than are here as a letter is opened, never less than its own number, and pays as much more', () => {
    const land = landIsle(3, { cashM: 0, crates: [] })
    for (const [open, l] of LETTERS.entries()) for (const [day, guests] of [[3, 60], [3, 136], [6, 260], [14, 420], [20, 700]] as const) {
      const isle = asksNow({ ...land, day, guests, letter: { open, by: 0, late: false, decided: [], from: day } }), now = letterNow(isle)!
      expect(now.ask).toBeGreaterThan(guests)
      expect(now.ask).toBeGreaterThanOrEqual(l.ask)
      expect(now.paysM).toBeGreaterThanOrEqual(l.paysM)
      expect(isle.letter.by).toBeGreaterThan(day + 1)
    }
  })

  it('speaks of the animal he would make, and of the laboratory, only once one of his own has hatched', () => {
    let before = 0, after = 0
    playIsle(6, landingZoo(6), 'sensible', 8, {
      breeds: 'random',
      onTick(r) {
        if (r.tick % months(1 / 5)) return
        const ready = [...thingsReady(r.isle, 'landing'), ...thingsReady(r.isle, 'hatchery')], eggs = ready.some((t) => t === 'want' || t === 'laboratory')
        if (firstHatched(r.isle)) { if (eggs) after++ } else { before++; expect(eggs).toBe(false) }
      },
    })
    expect(before).toBeGreaterThan(0)
    expect(after).toBeGreaterThan(0)
  }, 90_000)
})
