/** 2027-01-02: CLEAR stood for an animal that was as good as caught, and was lit where a press did nothing. */
import { describe, expect, it } from 'vitest'
import { ticks } from '../data/control.ts'
import type { FbPark } from '../frontback/park.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { caseOf } from './cases.ts'
import { copyOf } from './ahead.ts'
import { asCaught, clearNow } from './clearing.ts'
import { ringOf } from './crowd.ts'
import { giveOrder, startEscape, stepEscape, takes } from './escape.ts'
import { loose } from './state.ts'

const PARKS: readonly FbPark[] = REFERENCE_PARK_NAMES.map((n) => referencePark(n).park)

describe('the button that clears', () => {
  // It was lit for the first two and a half seconds of any hunter's escape, in a zone with nobody in it, and answered a press with a dull "no" (2027-01-02).
  it('is lit where a press does something and nowhere else, from the first tick on', () => {
    const said = new Set<string>()
    for (const park of PARKS) for (const kind of ['hunter', 'runner', 'first', 'large'] as const) for (const empty of [false, true]) {
      const c = caseOf(park, kind, 3)
      if (!c) continue
      const e = startEscape(park, { ...c, ...(empty ? { empty: true as const } : {}) })
      for (let t = 0; t < ticks(4); t++) {
        const { to, grey } = clearNow(e)
        expect(to === null, `${kind} ${empty} ${t}`).toBe(grey !== null)
        if (to) expect(takes(e, { kind: 'clear', at: to.at })).toBe(true)
        else said.add(`${kind}${empty ? ', empty' : ''}: ${typeof grey === 'string' ? grey : 'harmless'}`)
        if (t === 0 && !empty && (kind === 'hunter' || kind === 'large')) expect(to, `${kind}, as the glass comes up`).not.toBeNull()
        stepEscape(e)
      }
    }
    expect([...said].filter((x) => /empty|runner/.test(x)).sort()).toEqual(['first, empty: nobody', 'hunter, empty: nobody', 'large, empty: nobody', 'runner, empty: harmless', 'runner: harmless'])
  })
  it('is never for one that is stopped before it can have anybody, also where that was clicked last; and nobody dies of it', () => {
    let caught = 0, left = 0
    for (const park of PARKS) for (const seed of [1, 2, 3, 4]) {
      const c = caseOf(park, 'pair', seed)
      if (!c) continue
      const e = startEscape(park, c)
      for (let i = 0; i < ticks(4); i++) stepEscape(e)
      for (const b of e.beasts) { const u = e.units.find((x) => x.kind === 'team' && x.aim === null); if (u) giveOrder(e, { kind: 'send', unit: u.id, aim: { beast: b.id } }) }
      while (!e.over) {
        for (const b of e.beasts.filter(loose)) {
          const now = clearNow(e, b.id)
          if (!asCaught(e, b)) { if (now.to && ringOf(e, b)?.told === false) left++; continue }
          caught++
          expect(now.to?.beast).not.toBe(b.id)
          // With nobody else to be afraid of it says so.
          if (!e.beasts.some((o) => o !== b && loose(o))) expect(now).toEqual({ to: null, grey: { harmless: b.name }, ring: null })
        }
        const before = e.beasts.map((b) => (loose(b) && asCaught(e, b) ? b.had : -1))
        stepEscape(e)
        e.beasts.forEach((b, i) => { if (before[i]! >= 0) expect(b.had).toBe(before[i]) })
      }
    }
    expect(caught).toBeGreaterThan(50)
    expect(left).toBeGreaterThan(50)
  }, 60_000)

  // One that had had somebody since his last order, and a second one the guards went for by themselves, were never as good as caught: what is said was worked out at the order, and it was held against then (2027-01-02).
  it('says so whenever it is asked, and not only as it was worked out at his last order', () => {
    let since = 0, second = 0
    for (const park of PARKS) for (const kind of ['hunter', 'pair'] as const) for (const seed of [1, 2, 3]) {
      const c = caseOf(park, kind, seed)
      if (!c) continue
      const e = startEscape(park, c)
      for (let i = 0; i < ticks(8); i++) stepEscape(e)
      const u = e.units.find((x) => x.kind === 'team')!
      giveOrder(e, { kind: 'send', unit: u.id, aim: { beast: 0 } })
      const had = e.beasts.map((b) => b.had)
      for (; !e.over; stepEscape(e)) {
        if (e.tick % 5 !== 0) continue
        const fresh = copyOf(e)
        for (const b of e.beasts.filter(loose)) {
          if (!e.units.some((x) => x.aim !== null && 'beast' in x.aim && x.aim.beast === b.id)) continue
          const is = asCaught(fresh, fresh.beasts[b.id]!)
          expect(asCaught(e, b), `${kind} ${seed}, ${b.name} at ${e.tick}`).toBe(is)
          if (is && b.had > had[b.id]!) since++
          if (is && b.id > 0) second++
        }
      }
    }
    expect(since).toBeGreaterThan(5)
    expect(second).toBeGreaterThan(5)
  }, 90_000)
})
