/** day-1, 2026-12-23: "On the island, new things came so fast that I hardly watched my animals." */
import { describe, expect, it } from 'vitest'
import { LETTERS, PACE } from '../data/areas.ts'
import { RUN_CLOCK } from '../data/running.ts'
import { landIsle } from './acts.ts'
import { asksNow } from './ask.ts'
import { lettersMet, letterDue } from './day.ts'
import { firstHatched, mayBring, thingsReady, type Brought } from './pace.ts'
import { playIsle } from './play.ts'
import { letterNow, type Isle } from './state.ts'
import { landingZoo } from './zoo.ts'

const hours = (n: number): number => n * RUN_CLOCK.hourTicks

describe('new things on the island come one at a time', () => {
  it('waits some hours after he has been to look at the last, and longer where he has not', () => {
    const last = (looked: boolean): Brought => ({ thing: 'drawing', at: 1000, looked })
    expect(mayBring(null, 0)).toBe(true)
    expect(mayBring(last(true), 1000 + hours(PACE.lookedHours) - 1)).toBe(false)
    expect(mayBring(last(true), 1000 + hours(PACE.lookedHours))).toBe(true)
    expect(mayBring(last(false), 1000 + hours(PACE.lookedHours))).toBe(false)
    expect(mayBring(last(false), 1000 + hours(PACE.stoodHours))).toBe(true)
  })

  it('brings no second letter on the day one is met, however many guests there are, and the next with the morning', () => {
    const full: Isle = { ...landIsle(3, { cashM: 0, crates: [] }), guests: LETTERS[1]!.ask + 5 }
    const first = lettersMet(full)
    expect(first.happened).toHaveLength(1)
    expect(letterNow(first.isle)).toBeNull()
    // Met by noon, it is neither met nor missed again that day.
    expect(lettersMet(first.isle).happened).toEqual([])
    expect(letterDue(first.isle).happened).toEqual([])
    const morning = { ...first.isle, day: first.isle.day + 1 }
    expect(letterNow(morning)!.id).toBe(LETTERS[1]!.id)
    expect(lettersMet(morning).happened).toMatchObject([{ id: LETTERS[1]!.id, how: 'met' }])
    // An island kept before letters had a morning of their own has its letter open.
    const { from: _, ...old } = morning.letter
    expect(letterNow({ ...morning, letter: old })!.id).toBe(LETTERS[1]!.id)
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
        if (r.tick % hours(3)) return
        const ready = [...thingsReady(r.isle, 'landing'), ...thingsReady(r.isle, 'hatchery')], eggs = ready.some((t) => t === 'want' || t === 'laboratory')
        if (firstHatched(r.isle)) { if (eggs) after++ } else { before++; expect(eggs).toBe(false) }
      },
    })
    expect(before).toBeGreaterThan(0)
    expect(after).toBeGreaterThan(0)
  }, 90_000)
})
