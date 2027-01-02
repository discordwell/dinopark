/** Two players of 2026-12-31: "arrive in 5 s" before the click, "reach Jack in 55 s" after it, and then a number that climbed while they drove. "It was the one number I relied on." */
import { describe, expect, it } from 'vitest'
import { ticks } from '../data/control.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { cardLine, isWaiting } from '../view/controlCard.ts'
import { aheadOf, copyOf, hasIn, ifSent, laterBy, moreAhead, stopIn } from './ahead.ts'
import { caseOf } from './cases.ts'
import { clearsFirst } from './clearing.ts'
import { LOOKS, giveOrder, startEscape, stepEscape } from './escape.ts'
import { loose, type Beast, type CaseKind, type Escape, type Unit } from './state.ts'

const KINDS: readonly CaseKind[] = ['first', 'hunter', 'rain', 'large']
/** Each of them a second in, some with the nearest guards a good way off by the road. */
const begun = (): { readonly e: Escape; readonly b: Beast; readonly what: string }[] => REFERENCE_PARK_NAMES.flatMap((name) => KINDS.flatMap((kind) => [undefined, 12].flatMap((road) => {
  const { park } = referencePark(name), c = caseOf(park, kind, 3)
  if (!c) return []
  const e = startEscape(road === undefined ? park : { ...park, buildings: park.buildings.filter((b) => b.kind !== 'station' && b.kind !== 'control') }, road === undefined ? c : { ...c, road })
  for (let i = 0; i < ticks(1); i++) stepEscape(e)
  return [{ e, b: e.beasts[0]!, what: `${name} ${kind}${road === undefined ? '' : ', by the road'}` }]
})))
const soonest = (e: Escape, b: Beast): Unit => e.units.filter((u) => u.kind === 'team').sort((p, q) => ifSent(e, p, b) - ifSent(e, q, b))[0]!
/** Its card, with what the screen has found out for one that waits. */
const card = (e: Escape, u: Unit, b: Beast): ReturnType<typeof cardLine> => cardLine(e, u, hasIn(e, u) || u.aim ? null : { beast: b, seconds: ifSent(e, u, b), runsOn: false })
const send = (e: Escape, u: Unit, b: Beast): void => { expect(giveOrder(e, { kind: 'send', unit: u.id, aim: { beast: b.id } })).toBe(true) }

describe('the number on a team\'s card', () => {
  it('is before the click what it is after it, falls by a second a second, and is over as they have the animal', () => {
    let reached = 0
    for (const { e, b, what } of begun()) {
      const u = soonest(e, b), before = card(e, u, b)!.seconds!, from = e.tick
      send(e, u, b)
      expect(card(e, u, b)!.seconds!, what).toBeCloseTo(before, 5)
      while (!e.over && loose(b) && u.had < 0) { expect(card(e, u, b)!.seconds!, what).toBeCloseTo(before - (e.tick - from) / 10, 5); stepEscape(e) }
      if (u.had < 0) continue
      reached++
      expect(u.had - from, what).toBe(Math.round(before * 10))
      // Beside it none starts again: it says what they are doing.
      for (let i = 0; i < ticks(20) && loose(b); i++) { if (u.aim) expect(card(e, u, b)!.seconds, what).toBeNull(); stepEscape(e) }
    }
    expect(reached).toBeGreaterThan(12)
  })

  it('grows by nothing but what he orders, and then why stands beside it', () => {
    let grew = 0
    for (const { e, b, what } of begun()) {
      const u = soonest(e, b)
      send(e, u, b)
      let due = aheadOf(e).has.get(u.id)!.tick
      while (!e.over && loose(b) && u.had < 0) {
        const to = clearsFirst(e)
        if (to && e.tick >= e.callsAt && giveOrder(e, { kind: 'clear', at: to.at })) {
          const now = aheadOf(e).has.get(u.id)!.tick
          if (now > due + ticks(2)) { grew++; expect(laterBy(e, u), what).toMatchObject({ by: 'clear', seconds: (now - due) / 10 }); expect(card(e, u, b)!.says).toBe(`${b.name} moves away: +${Math.round((now - due) / 10)} s`) }
          due = now
        }
        expect(aheadOf(e).has.get(u.id)!.tick, what).toBe(due)
        stepEscape(e)
      }
    }
    expect(grew).toBeGreaterThan(0)
  })

  it('asks a copy: the escape goes on as if nobody had asked', () => {
    for (const { e, b, what } of begun().slice(0, 4)) {
      const again = begun().find((x) => x.what === what)!.e, u = soonest(e, b)
      for (const x of [e, again]) giveOrder(x, { kind: 'send', unit: u.id, aim: { beast: b.id } })
      for (let i = 0; i < ticks(30); i++) { if (i % 20 === 0) { ifSent(e, u, b); stopIn(e, b) } stepEscape(e); stepEscape(again) }
      expect(e.beasts.map((x) => x.at)).toEqual(again.beasts.map((x) => x.at))
      expect(e.guests.map((g) => g.at)).toEqual(again.guests.map((g) => g.at))
    }
  })
})

// Felix of island 7, 2026-12-31: "28 s to Felix", a click half a second later, "reach Felix in 49 s": he dodges, and a moment sooner or later makes another chase of it.
it('of one that runs the number before the click is no less than what it takes, whenever in the next seconds he clicks', () => {
  let some = 0
  for (const name of REFERENCE_PARK_NAMES) for (const seed of [1, 2]) {
    const { park } = referencePark(name), c = caseOf(park, 'runner', seed)!, first = startEscape(park, c), id = first.units.find((u) => u.kind === 'team')!.id, said = ifSent(first, first.units[id]!, first.beasts[0]!)
    if (!Number.isFinite(said)) continue
    for (const waits of [0, 1, 2]) {
      const e = copyOf(first), u = e.units[id]!
      for (let i = 0; i < ticks(waits); i++) stepEscape(e)
      send(e, u, e.beasts[0]!)
      const now = hasIn(e, u)!.seconds
      // It may still get away for good from one click in two at the most: then the card says "too late".
      if (Number.isFinite(now)) { some++; expect(now, `${name} ${seed}, ${waits} s later`).toBeLessThanOrEqual(said + 0.01) }
    }
  }
  expect(some).toBeGreaterThan(5)
}, 60_000)

it('an animal sleeps when it is said to, from the click on', () => {
  let slept = 0
  for (const { e, b, what } of begun()) {
    const u = soonest(e, b)
    send(e, u, b)
    const said = stopIn(e, b)
    if (!said) continue
    const at = e.tick + Math.round(said.seconds * 10)
    while (!e.over && b.mood !== 'asleep' && b.fate !== 'dead') stepEscape(e)
    slept++
    expect(e.tick, what).toBe(at)
  }
  expect(slept).toBeGreaterThan(8)
}, 60_000)

it('of one that is drawn it is worked out a piece a frame after a CLEAR, and comes to the same', () => {
  for (const { e, b, what } of begun().slice(0, 6)) {
    const u = soonest(e, b)
    moreAhead(e, () => false)
    send(e, u, b)
    const before = aheadOf(e), to = clearsFirst(e) ?? { at: e.crowd }
    if (!giveOrder(e, { kind: 'clear', at: to.at })) continue
    const whole = copyOf(e)
    expect(aheadOf(e), what).toBe(before)
    for (let i = 0; i < 5000 && aheadOf(e) === before; i++) { if (i % 3 === 0) stepEscape(e); moreAhead(e, () => false) }
    expect([...aheadOf(e).has], what).toEqual([...aheadOf(whole).has])
    expect([...aheadOf(e).stops], what).toEqual([...aheadOf(whole).stops])
  }
})

// "if sent to Tilly, 35 s" stood on the card of the truck that comes by the road; it came, drove up and fired, and nobody had sent it (a player of 2027-01-02: guards do not go by themselves, and then they did).
it('the truck that comes by the road never says "if sent": it says when it has whom it goes for by itself, or when it is there', () => {
  let went = 0
  for (const { e, b, what } of begun().filter((x) => x.what.endsWith('by the road'))) {
    const teams = e.units.filter((u) => u.kind === 'team'), said = new Map(teams.map((u) => [u.id, hasIn(e, u)]))
    while (!e.over && loose(b) && e.tick < teams[0]!.comesAt + LOOKS) {
      for (const u of teams) {
        const line = cardLine(e, u, isWaiting(e, u) ? { beast: b, seconds: ifSent(e, u, b), runsOn: false } : null)
        expect(line?.says, what).toMatch(/^(reach .+ in|arrive in|no route)$/)
        expect(line?.waits, what).toBeUndefined()
      }
      stepEscape(e)
    }
    for (const u of teams) {
      const has = said.get(u.id)
      if (!has || !Number.isFinite(has.seconds)) continue
      const at = ticks(1) + Math.round(has.seconds * 10)
      while (!e.over && e.tick <= at) stepEscape(e)
      // It was home, or taken, before he had it.
      if (!loose(b)) continue
      went++
      expect([u.had, u.used], what).toEqual([at, true])
    }
  }
  expect(went).toBeGreaterThan(5)
})
